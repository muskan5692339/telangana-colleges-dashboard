import "server-only";

import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  emptySnapshotIndex,
  prependSnapshot,
  snapshotPath,
  type Inc13SnapshotFile,
  type SnapshotIndex,
} from "@/lib/inc13/snapshot";

function dataRoot() {
  return path.join(process.cwd(), "src", "data", "inc13");
}

export async function readCommittedIndex(): Promise<SnapshotIndex> {
  try {
    const raw = await readFile(path.join(dataRoot(), "index.json"), "utf8");
    const parsed = JSON.parse(raw) as SnapshotIndex;
    const snapshots = [...(parsed.snapshots ?? [])].sort((a, b) =>
      b.reportingWeekEnding.localeCompare(a.reportingWeekEnding),
    );
    return { snapshots };
  } catch {
    return emptySnapshotIndex();
  }
}

/**
 * Adds one snapshot file and one index entry. An existing week file is left untouched.
 * A missing index is created. A read error on an existing index is not treated as empty.
 */
export async function appendLocalSnapshot(snapshot: Inc13SnapshotFile) {
  const indexPath = path.join(dataRoot(), "index.json");
  let index: SnapshotIndex;
  try {
    const raw = await readFile(indexPath, "utf8");
    index = JSON.parse(raw) as SnapshotIndex;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    index = emptySnapshotIndex();
  }
  if ((index.snapshots ?? []).some((item) => item.reportingWeekEnding === snapshot.reportingWeekEnding)) {
    throw new Error(
      `A snapshot for ${snapshot.reportingWeekEnding} is already saved and was not overwritten.`,
    );
  }

  const filePath = path.join(dataRoot(), "snapshots", `${snapshot.reportingWeekEnding}.json`);
  await mkdir(path.dirname(filePath), { recursive: true });
  try {
    await writeFile(filePath, JSON.stringify(snapshot), { flag: "wx" });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "EEXIST") {
      throw new Error(
        `A snapshot for ${snapshot.reportingWeekEnding} is already saved and was not overwritten.`,
      );
    }
    throw error;
  }

  const next = prependSnapshot(
    { snapshots: index.snapshots ?? [] },
    {
      reportingWeekEnding: snapshot.reportingWeekEnding,
      uploadId: snapshot.uploadId,
      fileName: snapshot.fileName,
      uploadedAt: snapshot.uploadedAt,
      path: snapshotPath(snapshot.reportingWeekEnding),
    },
  );
  await writeFile(indexPath, `${JSON.stringify(next, null, 2)}\n`);
}

export async function readCommittedSnapshot(
  reportingWeekEnding: string,
): Promise<Inc13SnapshotFile | null> {
  try {
    const raw = await readFile(
      path.join(dataRoot(), "snapshots", `${reportingWeekEnding}.json`),
      "utf8",
    );
    return JSON.parse(raw) as Inc13SnapshotFile;
  } catch {
    return null;
  }
}
