import "server-only";

import { mergePerformance } from "@/lib/inc13/merge-store";
import type { Inc13PerformanceStore } from "@/lib/inc13/types";
import type { PublishResult } from "@/lib/github-publish";

const DEFAULT_REPO = "muskan5692339/telangana-colleges-dashboard";
const FILE_PATH = "src/lib/inc13-performance.json";

export function serializePerformance(store: Inc13PerformanceStore) {
  return JSON.stringify(store);
}

/**
 * Commits the scored upload and every leaderboard snapshot to the repo,
 * the same way roster uploads are baked in for Vercel.
 */
export async function publishInc13Performance(
  store: Inc13PerformanceStore,
  fileName: string,
): Promise<PublishResult> {
  const token = process.env.GITHUB_TOKEN;
  if (!token) {
    return { status: "skipped", reason: "GITHUB_TOKEN is not set, so the upload was not saved to GitHub." };
  }
  const repo = process.env.GITHUB_REPO || DEFAULT_REPO;
  const branch = process.env.GITHUB_BRANCH || "main";
  const url = `https://api.github.com/repos/${repo}/contents/${FILE_PATH}`;
  const headers = {
    Authorization: `Bearer ${token}`,
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
  };

  try {
    const current = await fetch(`${url}?ref=${encodeURIComponent(branch)}`, {
      headers: { ...headers, Accept: "application/vnd.github.raw+json" },
      cache: "no-store",
    });
    let sha: string | undefined;
    let remote: Inc13PerformanceStore = { current: null, snapshots: [] };
    if (current.ok) {
      const text = await current.text();
      remote = JSON.parse(text) as Inc13PerformanceStore;
      const meta = await fetch(`${url}?ref=${encodeURIComponent(branch)}`, {
        headers: { ...headers, Accept: "application/vnd.github.object+json" },
        cache: "no-store",
      });
      if (!meta.ok) throw new Error(`GitHub lookup failed (${meta.status}).`);
      sha = ((await meta.json()) as { sha?: string }).sha;
    } else if (current.status !== 404) {
      throw new Error(`GitHub lookup failed (${current.status}).`);
    }

    const merged = mergePerformance(remote, store);
    const content = serializePerformance(merged);
    if (current.ok && serializePerformance(remote) === content) return { status: "unchanged" };

    const response = await fetch(url, {
      method: "PUT",
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify({
        message: `Data: inc13 performance from ${fileName} (${merged.snapshots.length} snapshots)`,
        content: Buffer.from(content, "utf8").toString("base64"),
        branch,
        sha,
      }),
    });
    if (!response.ok) {
      const detail = await response.text().catch(() => "");
      throw new Error(`GitHub commit failed (${response.status}). ${detail.slice(0, 200)}`);
    }
    const body = (await response.json()) as { commit?: { html_url?: string } };
    return { status: "published", commitUrl: body.commit?.html_url ?? "" };
  } catch (error) {
    return { status: "failed", error: error instanceof Error ? error.message : String(error) };
  }
}
