import "server-only";

import { programFromInc13, programFromMonitoringBatch, type ProgramPerformance } from "@/lib/performance-view";
import { readInc13PerformanceView } from "@/lib/inc13/read-performance";
import type { Batch } from "@/lib/types";

export async function loadProgramPerformance(cohort: Batch): Promise<ProgramPerformance | null> {
  if (cohort.id === "inc13") {
    const view = await readInc13PerformanceView();
    if (!view) return null;
    return programFromInc13(cohort, view);
  }
  return programFromMonitoringBatch(cohort);
}
