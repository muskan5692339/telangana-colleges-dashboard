import "server-only";

import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { inc13CollegeDirectory } from "@/lib/inc13/colleges";
import { appendSnapshot, mergePerformance } from "@/lib/inc13/merge-store";
import { looksLikeMastersheet, parseMastersheet } from "@/lib/inc13/parse-sheet";
import { BAKED_INC13_PERFORMANCE } from "@/lib/inc13/performance-source";
import { publishInc13Performance } from "@/lib/inc13/publish-performance";
import { scoreColleges, toLeaderboardRows } from "@/lib/inc13/scoring";
import type { Inc13PerformanceStore } from "@/lib/inc13/types";
import { readLiveStore, writeLiveStore } from "@/lib/live-store";

export { looksLikeMastersheet };

export async function importInc13Mastersheet(buffer: Buffer, fileName: string) {
  const parsed = parseMastersheet(buffer, inc13CollegeDirectory());
  const scored = scoreColleges(inc13CollegeDirectory(), parsed.students, parsed.quality);
  const uploadedAt = new Date().toISOString();
  const uploadId = randomUUID();
  const store = await readLiveStore();
  const existing = mergePerformance(BAKED_INC13_PERFORMANCE, store.inc13Performance);
  const snapshot = {
    uploadId,
    uploadedAt,
    fileName,
    colleges: toLeaderboardRows(scored.colleges),
  };
  const next: Inc13PerformanceStore = {
    current: {
      uploadId,
      fileName,
      uploadedAt,
      students: parsed.students,
      quality: parsed.quality,
    },
    snapshots: appendSnapshot(existing, snapshot),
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

  const publish = await publishInc13Performance(next, fileName);
  return {
    uploadId,
    uploadedAt,
    fileName,
    students: parsed.students.length,
    colleges: scored.colleges.filter((college) => college.students > 0).length,
    quality: parsed.quality,
    publish,
  };
}
