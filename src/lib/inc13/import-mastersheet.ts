import "server-only";

import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { inc13CollegeDirectory } from "@/lib/inc13/colleges";
import { looksLikeMastersheet, parseMastersheet } from "@/lib/inc13/parse-sheet";
import { publishInc13Snapshot } from "@/lib/inc13/publish-performance";
import { scoreColleges } from "@/lib/inc13/scoring";
import { parseReportingWeek, type Inc13SnapshotFile } from "@/lib/inc13/snapshot";
import { appendLocalSnapshot, readCommittedIndex } from "@/lib/inc13/snapshot-files";
import type { Inc13PerformanceStore } from "@/lib/inc13/types";
import { readLiveStore, writeLiveStore } from "@/lib/live-store";

export { looksLikeMastersheet };

export async function importInc13Mastersheet(
  buffer: Buffer,
  fileName: string,
  reportingWeekEnding: string,
) {
  const week = parseReportingWeek(reportingWeekEnding);
  if (!week) {
    throw new Error("Choose a reporting week. A week is Monday, Thursday, and Saturday, and it ends on Saturday.");
  }
  const committed = await readCommittedIndex();
  if (committed.snapshots.some((item) => item.reportingWeekEnding === week)) {
    throw new Error(`A snapshot for ${week} is already saved and was not overwritten.`);
  }

  const parsed = parseMastersheet(buffer, inc13CollegeDirectory());
  const scored = scoreColleges(inc13CollegeDirectory(), parsed.students, parsed.quality);
  const scoreByEmail = new Map(scored.students.map((student) => [student.email, student]));
  const uploadedAt = new Date().toISOString();
  const uploadId = randomUUID();
  const snapshot: Inc13SnapshotFile = {
    reportingWeekEnding: week,
    uploadId,
    fileName,
    uploadedAt,
    sessionColumns: parsed.sessionColumns,
    assignmentColumns: parsed.assignmentColumns,
    students: parsed.students.map((student) => ({
      ...student,
      score: scoreByEmail.get(student.email) ?? null,
    })),
    colleges: scored.colleges,
    quality: parsed.quality,
  };

  if (!process.env.VERCEL) {
    await appendLocalSnapshot(snapshot);
  }
  const publish = await publishInc13Snapshot(snapshot);
  if (publish.status === "failed" && publish.error.includes("already saved")) {
    throw new Error(publish.error);
  }

  const store = await readLiveStore();
  const next: Inc13PerformanceStore = {
    current: {
      uploadId,
      fileName,
      uploadedAt,
      reportingWeekEnding: week,
      students: parsed.students,
      quality: parsed.quality,
    },
    snapshots: [
      ...(store.inc13Performance?.snapshots ?? []),
      {
        uploadId,
        uploadedAt,
        fileName,
        reportingWeekEnding: week,
        colleges: scored.colleges.map((college) => ({
          slug: college.slug,
          name: college.name,
          rank: college.rank,
          finalScore: college.finalScore,
          attendancePoints: college.attendancePoints,
          assignmentPoints: college.assignmentPoints,
          quizPoints: college.quizPoints,
          students: college.students,
          zeroSessionCount: college.zeroSessionCount,
        })),
      },
    ],
  };
  store.inc13Performance = next;
  store.updatedAt = uploadedAt;
  await writeLiveStore(store);

  const uploadDir = process.env.VERCEL
    ? path.join("/tmp", "uploads")
    : path.join(process.cwd(), "data", "uploads");
  await mkdir(uploadDir, { recursive: true });
  await writeFile(path.join(uploadDir, `inc13-performance-${uploadId}.xlsx`), buffer);
  await writeFile(path.join(uploadDir, "inc13-performance.xlsx"), buffer);

  return {
    uploadId,
    uploadedAt,
    fileName,
    reportingWeekEnding: week,
    students: parsed.students.length,
    colleges: scored.colleges.filter((college) => college.students > 0).length,
    quality: parsed.quality,
    publish,
  };
}
