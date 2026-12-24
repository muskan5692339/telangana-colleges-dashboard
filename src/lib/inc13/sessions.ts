export const SESSION_COLUMNS = [
  "WK0_SUK0",
  "WK1_WS",
  "WK1_WS2",
  "WK1_WS3",
  "WK2_WS",
  "WK2_WS2",
  "WK3_WS",
  "WK3_WS2",
  "WK4_SUK",
  "WK4_WS",
  "WK5_MK",
  "WK5_WS",
  "WK5_WS2",
  "WK6_MK",
  "WK6_WS",
  "WK6_WS2",
  "WK7_WS",
  "WK7_WS2",
] as const;

export type SessionColumn = (typeof SESSION_COLUMNS)[number];

export const SESSION_COUNT = SESSION_COLUMNS.length;

/** Zero session: at least one recorded value, and every recorded value is 0. Blanks are ignored. */
export function isZeroSession(values: (number | null)[]) {
  const recorded = values.filter((value) => value != null);
  return recorded.length > 0 && recorded.every((value) => value === 0);
}

export const IGNORED_DATE_HEADER = "2026-09-14";

export const QUIZ_COLUMNS = [
  "Marks_01_Quiz_1_Kalpana_Readiness_Quiz",
  "Marks_02_Quiz_2_Career_Exploration",
] as const;

export const ASSIGNMENT_COLUMNS = [
  "Assignment_Exploring_Internet_AI",
  "Assignment_Career_Exploration",
] as const;

export const WEEKS = ["WK0", "WK1", "WK2", "WK3", "WK4", "WK5", "WK6", "WK7"] as const;

/** Programme week prefix. Later workbooks can add WK8, WK9, and so on. */
export const SESSION_COLUMN_PATTERN = /^WK(\d+)_/i;

export type WeekId = string;

export function isSessionColumnHeader(header: string) {
  return SESSION_COLUMN_PATTERN.test(header.trim());
}

export function weekNumber(column: string): number | null {
  const match = SESSION_COLUMN_PATTERN.exec(column.trim());
  return match ? Number(match[1]) : null;
}

export function weekOf(column: string): WeekId {
  const week = weekNumber(column);
  if (week == null) throw new Error(`Session column ${column} has no week prefix.`);
  return `WK${week}`;
}

export function isAssignmentColumnHeader(header: string) {
  return /^Assignment_/i.test(header.trim());
}

export function sessionsInWeek(week: WeekId): SessionColumn[] {
  return SESSION_COLUMNS.filter((column) => weekOf(column) === week);
}
