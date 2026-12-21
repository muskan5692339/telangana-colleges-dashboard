import "server-only";

import {
  SNAPSHOT_INDEX_PATH,
  prependSnapshot,
  performancePublishBranch,
  snapshotPath,
  type Inc13SnapshotFile,
  type SnapshotIndex,
  type SnapshotIndexEntry,
} from "@/lib/inc13/snapshot";
import type { PublishResult } from "@/lib/github-publish";

const DEFAULT_REPO = "muskan5692339/telangana-colleges-dashboard";

function githubConfig() {
  const token = process.env.GITHUB_TOKEN;
  const repo = process.env.GITHUB_REPO || DEFAULT_REPO;
  return { token, repo };
}

function headers(token: string) {
  return {
    Authorization: `Bearer ${token}`,
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
  };
}

async function readRepoFile(repo: string, branch: string, token: string, filePath: string) {
  const url = `https://api.github.com/repos/${repo}/contents/${filePath}?ref=${encodeURIComponent(branch)}`;
  const response = await fetch(url, {
    headers: { ...headers(token), Accept: "application/vnd.github.raw+json" },
    cache: "no-store",
  });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`GitHub lookup failed (${response.status}).`);
  return response.text();
}

/**
 * Commits one new snapshot file and updates the snapshot index.
 * An existing snapshot file is never overwritten or deleted.
 */
export async function publishInc13Snapshot(snapshot: Inc13SnapshotFile): Promise<PublishResult> {
  const { token: maybeToken, repo } = githubConfig();
  if (!maybeToken) {
    return { status: "skipped", reason: "Uploads are temporary – not saved" };
  }
  const token = maybeToken;

  const filePath = snapshotPath(snapshot.reportingWeekEnding);
  try {
    const branch = performancePublishBranch();
    const existing = await readRepoFile(repo, branch, token, filePath);
    if (existing != null) {
      return {
        status: "failed",
        error: `A snapshot for ${snapshot.reportingWeekEnding} is already saved and was not overwritten.`,
      };
    }

    const indexText = await readRepoFile(repo, branch, token, SNAPSHOT_INDEX_PATH);
    const index: SnapshotIndex = indexText ? (JSON.parse(indexText) as SnapshotIndex) : { snapshots: [] };
    const entry: SnapshotIndexEntry = {
      reportingWeekEnding: snapshot.reportingWeekEnding,
      uploadId: snapshot.uploadId,
      fileName: snapshot.fileName,
      uploadedAt: snapshot.uploadedAt,
      path: filePath,
    };
    const nextIndex = prependSnapshot({ snapshots: index.snapshots ?? [] }, entry);

    const refResponse = await fetch(
      `https://api.github.com/repos/${repo}/git/ref/heads/${encodeURIComponent(branch)}`,
      { headers: headers(token), cache: "no-store" },
    );
    if (!refResponse.ok) throw new Error(`GitHub branch lookup failed (${refResponse.status}).`);
    const ref = (await refResponse.json()) as { object?: { sha?: string } };
    const parent = ref.object?.sha;
    if (!parent) throw new Error("GitHub branch lookup returned no commit.");

    const commitResponse = await fetch(`https://api.github.com/repos/${repo}/git/commits/${parent}`, {
      headers: headers(token),
      cache: "no-store",
    });
    if (!commitResponse.ok) throw new Error(`GitHub commit lookup failed (${commitResponse.status}).`);
    const parentCommit = (await commitResponse.json()) as { tree?: { sha?: string } };
    const baseTree = parentCommit.tree?.sha;
    if (!baseTree) throw new Error("GitHub commit lookup returned no tree.");

    async function blob(content: string) {
      const response = await fetch(`https://api.github.com/repos/${repo}/git/blobs`, {
        method: "POST",
        headers: { ...headers(token), "Content-Type": "application/json" },
        body: JSON.stringify({ content, encoding: "utf-8" }),
      });
      if (!response.ok) throw new Error(`GitHub blob failed (${response.status}).`);
      const body = (await response.json()) as { sha?: string };
      if (!body.sha) throw new Error("GitHub blob returned no sha.");
      return body.sha;
    }

    const snapshotSha = await blob(JSON.stringify(snapshot));
    const indexSha = await blob(`${JSON.stringify(nextIndex, null, 2)}\n`);
    const treeResponse = await fetch(`https://api.github.com/repos/${repo}/git/trees`, {
      method: "POST",
      headers: { ...headers(token), "Content-Type": "application/json" },
      body: JSON.stringify({
        base_tree: baseTree,
        tree: [
          { path: filePath, mode: "100644", type: "blob", sha: snapshotSha },
          { path: SNAPSHOT_INDEX_PATH, mode: "100644", type: "blob", sha: indexSha },
        ],
      }),
    });
    if (!treeResponse.ok) throw new Error(`GitHub tree failed (${treeResponse.status}).`);
    const tree = (await treeResponse.json()) as { sha?: string };
    if (!tree.sha) throw new Error("GitHub tree returned no sha.");

    const created = await fetch(`https://api.github.com/repos/${repo}/git/commits`, {
      method: "POST",
      headers: { ...headers(token), "Content-Type": "application/json" },
      body: JSON.stringify({
        message: `Data: inc13 snapshot ${snapshot.reportingWeekEnding} from ${snapshot.fileName}`,
        tree: tree.sha,
        parents: [parent],
      }),
    });
    if (!created.ok) throw new Error(`GitHub commit failed (${created.status}).`);
    const commit = (await created.json()) as { sha?: string; html_url?: string };
    if (!commit.sha) throw new Error("GitHub commit returned no sha.");

    const updated = await fetch(
      `https://api.github.com/repos/${repo}/git/refs/heads/${encodeURIComponent(branch)}`,
      {
        method: "PATCH",
        headers: { ...headers(token), "Content-Type": "application/json" },
        body: JSON.stringify({ sha: commit.sha }),
      },
    );
    if (!updated.ok) {
      const detail = await updated.text().catch(() => "");
      throw new Error(`GitHub branch update failed (${updated.status}). ${detail.slice(0, 200)}`);
    }
    return {
      status: "published",
      commitUrl: commit.html_url || `https://github.com/${repo}/commit/${commit.sha}`,
    };
  } catch (error) {
    return { status: "failed", error: error instanceof Error ? error.message : String(error) };
  }
}

export function uploadsAreTemporary() {
  return !process.env.GITHUB_TOKEN;
}
