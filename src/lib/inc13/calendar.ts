import { SESSION_COLUMNS, type SessionColumn } from "@/lib/inc13/sessions";

export type SessionDay = "Mon" | "Thu" | "Sat" | "Fri";

export type CalendarSession = {
  column: SessionColumn;
  date: string;
  day: SessionDay;
  weekEnding: string;
  label: string;
};

export type CalendarWeek = {
  weekEnding: string;
  label: string;
  sessions: CalendarSession[];
};

/**
 * Incubator 13.0 sessions fall on Monday, Thursday, and Saturday.
 * A reporting week ends on that Saturday. Friday 21 Aug is the opening SUK.
 * Saturday 5 Sep and 12 Sep, and Monday 14 Sep, are not scored attendance columns.
 */
const SESSION_SCHEDULE: { column: SessionColumn; date: string; day: SessionDay; weekEnding: string; title: string }[] = [
  { column: "WK0_SUK0", date: "2026-08-21", day: "Fri", weekEnding: "2026-08-21", title: "Inauguration SUK" },
  { column: "WK1_WS", date: "2026-08-24", day: "Mon", weekEnding: "2026-08-29", title: "Engage session" },
  { column: "WK1_WS2", date: "2026-08-27", day: "Thu", weekEnding: "2026-08-29", title: "Exploring Internet and email" },
  { column: "WK1_WS3", date: "2026-08-29", day: "Sat", weekEnding: "2026-08-29", title: "Reflection hour" },
  { column: "WK2_WS", date: "2026-08-31", day: "Mon", weekEnding: "2026-09-05", title: "Introduction to LinkedIn" },
  { column: "WK2_WS2", date: "2026-09-03", day: "Thu", weekEnding: "2026-09-05", title: "Building networks online" },
  { column: "WK3_WS", date: "2026-09-07", day: "Mon", weekEnding: "2026-09-12", title: "Leveraging AI for careers" },
  { column: "WK3_WS2", date: "2026-09-10", day: "Thu", weekEnding: "2026-09-12", title: "AI tools for smart search" },
  { column: "WK4_SUK", date: "2026-09-17", day: "Thu", weekEnding: "2026-09-19", title: "Introduction to She for STEM" },
  { column: "WK4_WS", date: "2026-09-19", day: "Sat", weekEnding: "2026-09-19", title: "SUK / Masterclass" },
  { column: "WK5_MK", date: "2026-09-21", day: "Mon", weekEnding: "2026-09-26", title: "Career exploration" },
  { column: "WK5_WS", date: "2026-09-24", day: "Thu", weekEnding: "2026-09-26", title: "Exploring STEM careers" },
  { column: "WK5_WS2", date: "2026-09-26", day: "Sat", weekEnding: "2026-09-26", title: "SUK / Masterclass" },
  { column: "WK6_MK", date: "2026-09-28", day: "Mon", weekEnding: "2026-10-03", title: "Personal SWOT" },
  { column: "WK6_WS", date: "2026-10-01", day: "Thu", weekEnding: "2026-10-03", title: "SWOT for our goals" },
  { column: "WK6_WS2", date: "2026-10-03", day: "Sat", weekEnding: "2026-10-03", title: "SUK / Masterclass" },
  { column: "WK7_WS", date: "2026-10-05", day: "Mon", weekEnding: "2026-10-10", title: "Making SWOT action plans" },
  { column: "WK7_WS2", date: "2026-10-08", day: "Thu", weekEnding: "2026-10-10", title: "Implementing SWOT" },
];

function formatDay(date: string) {
  const [year, month, day] = date.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day)).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

export const CALENDAR_SESSIONS: CalendarSession[] = SESSION_SCHEDULE.map((session) => ({
  column: session.column,
  date: session.date,
  day: session.day,
  weekEnding: session.weekEnding,
  label: `${session.day} ${formatDay(session.date)} · ${session.title}`,
}));

export const CALENDAR_WEEKS: CalendarWeek[] = [...new Set(CALENDAR_SESSIONS.map((session) => session.weekEnding))].map(
  (weekEnding) => {
    const sessions = CALENDAR_SESSIONS.filter((session) => session.weekEnding === weekEnding);
    const opening = weekEnding === "2026-08-21";
    return {
      weekEnding,
      label: opening ? `Opening · ${formatDay(weekEnding)}` : `Week ending ${formatDay(weekEnding)}`,
      sessions,
    };
  },
);

export function isReportingWeekEnding(value: string) {
  return CALENDAR_WEEKS.some((week) => week.weekEnding === value);
}

export function calendarWeek(weekEnding: string) {
  return CALENDAR_WEEKS.find((week) => week.weekEnding === weekEnding) ?? null;
}

export function sessionIndex(column: SessionColumn) {
  return SESSION_COLUMNS.indexOf(column);
}

export function formatWeekEnding(weekEnding: string) {
  return calendarWeek(weekEnding)?.label ?? weekEnding;
}
