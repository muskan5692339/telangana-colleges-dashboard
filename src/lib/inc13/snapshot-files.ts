import "server-only";

import { readFile } from "node:fs/promises";
import path from "node:path";
import {
  emptySnapshotIndex,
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
