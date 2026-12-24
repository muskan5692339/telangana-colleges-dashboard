/** Student-wise scores stay off the public college page unless this is turned on. */
export const SHOW_STUDENT_SCORES_PUBLICLY = false;

/** Assignment scores that count as accepted. Change this list to retune acceptance. */
export const ACCEPTED_SCORES = [30];

/** Inclusive lower bounds for weekly metric cell colours. */
export const METRIC_THRESHOLDS = {
  green: 85,
  yellow: 70,
  orange: 50,
} as const;

export type MetricTone = "green" | "yellow" | "orange" | "red" | "missing";

export function metricTone(pct: number | null): MetricTone {
  if (pct == null || !Number.isFinite(pct)) return "missing";
  if (pct >= METRIC_THRESHOLDS.green) return "green";
  if (pct >= METRIC_THRESHOLDS.yellow) return "yellow";
  if (pct >= METRIC_THRESHOLDS.orange) return "orange";
  return "red";
}
