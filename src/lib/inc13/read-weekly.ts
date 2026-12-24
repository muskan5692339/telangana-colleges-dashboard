import "server-only";

import { inc13CollegeDirectory } from "@/lib/inc13/colleges";
import { readLiveStore } from "@/lib/live-store";
import { readCommittedIndex, readCommittedSnapshot } from "@/lib/inc13/snapshot-files";
import type { Inc13SnapshotFile } from "@/lib/inc13/snapshot";
import {
  buildWeeklyMetricTables,
  metricSnapshotFromStored,
  type WeeklyMetricTable,
} from "@/lib/inc13/weekly-metrics";

export async function readInc13WeeklyTables(): Promise<WeeklyMetricTable[]> {
  const index = await readCommittedIndex();
  const files: Inc13SnapshotFile[] = [];
  for (const entry of index.snapshots) {
    const file = await readCommittedSnapshot(entry.reportingWeekEnding);
    if (file) files.push(file);
  }

  const store = await readLiveStore();
  const live = store.inc13Performance?.current ?? null;
  if (
    live?.reportingWeekEnding &&
    !files.some(
      (file) =>
        file.uploadId === live.uploadId || file.reportingWeekEnding === live.reportingWeekEnding,
    )
  ) {
    files.push({
      reportingWeekEnding: live.reportingWeekEnding,
      uploadId: live.uploadId,
      fileName: live.fileName,
      uploadedAt: live.uploadedAt,
      students: live.students.map((student) => ({ ...student, score: null })),
      colleges: [],
      quality: live.quality,
    });
  }

  return buildWeeklyMetricTables(
    files.map(metricSnapshotFromStored),
    inc13CollegeDirectory(),
  );
}
