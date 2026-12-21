import type {
  CollegeScore,
  LeaderboardRow,
  PerformanceStudent,
  QualityReport,
  StudentScore,
} from "@/lib/inc13/types";

export const SNAPSHOT_DIR = "src/data/inc13/snapshots";
export const SNAPSHOT_INDEX_PATH = "src/data/inc13/index.json";

export type SnapshotIndexEntry = {
  reportingWeekEnding: string;
  uploadId: string;
  fileName: string;
  uploadedAt: string;
  path: string;
};

export type SnapshotIndex = {
  snapshots: SnapshotIndexEntry[];
};

export type SnapshotStudent = PerformanceStudent & {
  score: StudentScore | null;
};

export type Inc13SnapshotFile = {
  reportingWeekEnding: string;
  uploadId: string;
  fileName: string;
  uploadedAt: string;
  students: SnapshotStudent[];
  colleges: CollegeScore[];
  quality: QualityReport;
};

const DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

export function parseReportingWeek(value: string): string | null {
  const match = DATE.exec(value.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }
  return `${match[1]}-${match[2]}-${match[3]}`;
}

export function snapshotPath(reportingWeekEnding: string) {
  return `${SNAPSHOT_DIR}/${reportingWeekEnding}.json`;
}

export function emptySnapshotIndex(): SnapshotIndex {
  return { snapshots: [] };
}

/** Newest reporting week first. Older entries stay in the list. */
export function prependSnapshot(
  index: SnapshotIndex,
  entry: SnapshotIndexEntry,
): SnapshotIndex {
  if (index.snapshots.some((item) => item.reportingWeekEnding === entry.reportingWeekEnding)) {
    throw new Error(`A snapshot for ${entry.reportingWeekEnding} is already saved.`);
  }
  const snapshots = [entry, ...index.snapshots].sort((a, b) =>
    b.reportingWeekEnding.localeCompare(a.reportingWeekEnding),
  );
  return { snapshots };
}

export function ranksFromSnapshot(snapshot: Inc13SnapshotFile | null): Record<string, number> {
  const map: Record<string, number> = {};
  if (!snapshot) return map;
  for (const college of snapshot.colleges) map[college.slug] = college.rank;
  return map;
}

export function leaderboardRows(colleges: CollegeScore[]): LeaderboardRow[] {
  return colleges.map((college) => ({
    slug: college.slug,
    name: college.name,
    rank: college.rank,
    finalScore: college.finalScore,
    attendancePoints: college.attendancePoints,
    assignmentPoints: college.assignmentPoints,
    quizPoints: college.quizPoints,
    students: college.students,
    zeroSessionCount: college.zeroSessionCount,
  }));
}
