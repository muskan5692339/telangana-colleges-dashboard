import "server-only";

import { inc13CollegeDirectory } from "@/lib/inc13/colleges";
import { scoreColleges } from "@/lib/inc13/scoring";
import { ranksFromSnapshot, type Inc13SnapshotFile } from "@/lib/inc13/snapshot";
import { readCommittedIndex, readCommittedSnapshot } from "@/lib/inc13/snapshot-files";
import type { Inc13PerformanceView } from "@/lib/inc13/types";
import { readLiveStore } from "@/lib/live-store";

function viewFromSnapshot(
  snapshot: Inc13SnapshotFile,
  previous: Inc13SnapshotFile | null,
): Inc13PerformanceView {
  const students = snapshot.students
    .map((student) => student.score)
    .filter((student): student is NonNullable<typeof student> => student != null);
  return {
    current: {
      uploadId: snapshot.uploadId,
      fileName: snapshot.fileName,
      uploadedAt: snapshot.uploadedAt,
      reportingWeekEnding: snapshot.reportingWeekEnding,
      students: snapshot.students.map(({ score: _score, ...student }) => student),
      quality: snapshot.quality,
    },
    colleges: snapshot.colleges,
    students,
    previousRanks: ranksFromSnapshot(previous),
    snapshots: [],
  };
}

export async function readInc13PerformanceView(): Promise<Inc13PerformanceView | null> {
  const index = await readCommittedIndex();
  const newestEntry = index.snapshots[0] ?? null;
  const previousEntry = index.snapshots[1] ?? null;
  const newest = newestEntry ? await readCommittedSnapshot(newestEntry.reportingWeekEnding) : null;
  const previous = previousEntry ? await readCommittedSnapshot(previousEntry.reportingWeekEnding) : null;

  const store = await readLiveStore();
  const live = store.inc13Performance?.current ?? null;
  const liveWeek = live?.reportingWeekEnding ?? "";
  const liveIsNewer =
    live != null &&
    live.uploadId !== newest?.uploadId &&
    (!newestEntry || liveWeek > newestEntry.reportingWeekEnding);

  if (liveIsNewer && live) {
    const scored = scoreColleges(inc13CollegeDirectory(), live.students, live.quality);
    return {
      current: live,
      colleges: scored.colleges,
      students: scored.students,
      previousRanks: ranksFromSnapshot(newest),
      snapshots: [],
    };
  }

  if (!newest) return null;
  return viewFromSnapshot(newest, previous);
}
