import "server-only";

import { inc13CollegeDirectory } from "@/lib/inc13/colleges";
import { mergePerformance } from "@/lib/inc13/merge-store";
import { BAKED_INC13_PERFORMANCE } from "@/lib/inc13/performance-source";
import { previousRankMap, scoreColleges } from "@/lib/inc13/scoring";
import type { Inc13PerformanceStore, Inc13PerformanceView } from "@/lib/inc13/types";
import { readLiveStore } from "@/lib/live-store";

export async function readInc13Performance(): Promise<Inc13PerformanceStore> {
  const store = await readLiveStore();
  return mergePerformance(BAKED_INC13_PERFORMANCE, store.inc13Performance);
}

export async function readInc13PerformanceView(): Promise<Inc13PerformanceView | null> {
  const performance = await readInc13Performance();
  if (!performance.current) return null;
  const scored = scoreColleges(inc13CollegeDirectory(), performance.current.students, performance.current.quality);
  return {
    current: performance.current,
    colleges: scored.colleges,
    students: scored.students,
    previousRanks: previousRankMap(performance.snapshots),
    snapshots: performance.snapshots,
  };
}
