import { ACCEPTED_SCORES } from "@/lib/inc13/config";
import {
  ASSIGNMENT_COLUMNS,
  SESSION_COLUMNS,
  weekNumber,
} from "@/lib/inc13/sessions";
import type { Inc13SnapshotFile } from "@/lib/inc13/snapshot";
import type { CollegeRef, PerformanceStudent } from "@/lib/inc13/types";

export type MetricStudent = {
  collegeSlug: string | null;
  collegeName: string;
  sessions: Record<string, number | null>;
  assignments: Record<string, number | null>;
};

export type MetricSnapshot = {
  reportingWeekEnding: string;
  sessionColumns: string[];
  assignmentColumns: string[];
  students: MetricStudent[];
};

export type MetricCell = {
  pct: number | null;
  missingStudents: number;
};

export type MetricRow = {
  slug: string;
  name: string;
  cells: MetricCell[];
  changePp: number | null;
};

export type WeeklyMetricTable = {
  id: "attendance" | "submission" | "acceptance";
  title: string;
  definition: string;
  columns: { id: string; label: string }[];
  rows: MetricRow[];
};

export type ProgrammeWeek = {
  week: number;
  columns: string[];
};

export function groupSessionColumns(columns: string[]): ProgrammeWeek[] {
  const grouped = new Map<number, string[]>();
  for (const column of columns) {
    const week = weekNumber(column);
    if (week == null) continue;
    const list = grouped.get(week) ?? [];
    list.push(column);
    grouped.set(week, list);
  }
  return [...grouped.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([week, weekColumns]) => ({ week, columns: weekColumns }));
}

export function formatReportingWeek(reportingWeekEnding: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(reportingWeekEnding);
  if (!match) return reportingWeekEnding;
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
  const day = String(date.getUTCDate()).padStart(2, "0");
  const month = date.toLocaleDateString("en-GB", { month: "short", timeZone: "UTC" });
  return `w/e ${day} ${month}`;
}

export function latestChangePp(values: (number | null)[]) {
  const present = values.filter((value): value is number => value != null && Number.isFinite(value));
  if (present.length < 2) return null;
  return present[present.length - 1] - present[present.length - 2];
}

function membersOf(snapshot: MetricSnapshot, collegeSlug?: string) {
  if (!collegeSlug) return snapshot.students;
  return snapshot.students.filter((student) => student.collegeSlug === collegeSlug);
}

export function attendanceCell(
  snapshot: MetricSnapshot,
  weekColumns: string[],
  collegeSlug: string,
): MetricCell {
  const members = membersOf(snapshot, collegeSlug);
  let attended = 0;
  let withValue = 0;
  let missingStudents = 0;
  for (const student of members) {
    const values = weekColumns.map((column) => {
      const value = student.sessions[column];
      return value == null || !Number.isFinite(value) ? null : value;
    });
    if (!values.some((value) => value != null)) {
      missingStudents += 1;
      continue;
    }
    withValue += 1;
    for (const value of values) {
      if (value != null && value > 0) attended += 1;
    }
  }
  const denominator = withValue * weekColumns.length;
  if (denominator === 0) return { pct: null, missingStudents };
  return { pct: (attended / denominator) * 100, missingStudents };
}

export function submissionPct(snapshot: MetricSnapshot, collegeSlug?: string) {
  const members = membersOf(snapshot, collegeSlug);
  const released = snapshot.assignmentColumns.length;
  const denominator = members.length * released;
  if (denominator === 0) return null;
  let submitted = 0;
  for (const student of members) {
    for (const column of snapshot.assignmentColumns) {
      const value = student.assignments[column];
      if (value != null && Number.isFinite(value) && value > 0) submitted += 1;
    }
  }
  return (submitted / denominator) * 100;
}

export function acceptancePct(
  snapshot: MetricSnapshot,
  acceptedScores: readonly number[] = ACCEPTED_SCORES,
  collegeSlug?: string,
) {
  const members = membersOf(snapshot, collegeSlug);
  let submitted = 0;
  let accepted = 0;
  for (const student of members) {
    for (const column of snapshot.assignmentColumns) {
      const value = student.assignments[column];
      if (value == null || !Number.isFinite(value) || value <= 0) continue;
      submitted += 1;
      if (acceptedScores.includes(value)) accepted += 1;
    }
  }
  if (submitted === 0) return null;
  return (accepted / submitted) * 100;
}

function row(college: CollegeRef, cells: MetricCell[]): MetricRow {
  return {
    slug: college.slug,
    name: college.name,
    cells,
    changePp: latestChangePp(cells.map((cell) => cell.pct)),
  };
}

export function buildWeeklyMetricTables(
  snapshots: MetricSnapshot[],
  colleges: CollegeRef[],
  acceptedScores: readonly number[] = ACCEPTED_SCORES,
): WeeklyMetricTable[] {
  const ordered = [...snapshots].sort((a, b) => a.reportingWeekEnding.localeCompare(b.reportingWeekEnding));
  const latest = ordered[ordered.length - 1] ?? null;
  const programmeWeeks = latest ? groupSessionColumns(latest.sessionColumns) : [];

  const attendance: WeeklyMetricTable = {
    id: "attendance",
    title: "Attendance %",
    definition:
      "Attendance % is sessions attended in that programme week divided by students with a recorded value times the sessions in the week. Students with no recorded value that week are excluded.",
    columns: programmeWeeks.map((week) => ({ id: `WK${week.week}`, label: `Week ${week.week}` })),
    rows: colleges.map((college) =>
      row(
        college,
        programmeWeeks.map((week) =>
          latest ? attendanceCell(latest, week.columns, college.slug) : { pct: null, missingStudents: 0 },
        ),
      ),
    ),
  };

  const reportingColumns = ordered.map((snapshot) => ({
    id: snapshot.reportingWeekEnding,
    label: formatReportingWeek(snapshot.reportingWeekEnding),
  }));

  const submission: WeeklyMetricTable = {
    id: "submission",
    title: "Assignment submission %",
    definition:
      "Assignment submission % is assignments scored above 0 divided by students times the assignments released in that reporting week.",
    columns: reportingColumns,
    rows: colleges.map((college) =>
      row(
        college,
        ordered.map((snapshot) => ({
          pct: submissionPct(snapshot, college.slug),
          missingStudents: 0,
        })),
      ),
    ),
  };

  const acceptance: WeeklyMetricTable = {
    id: "acceptance",
    title: "Assignment acceptance %",
    definition: `Assignment acceptance % is accepted assignments divided by submitted assignments in that reporting week. Accepted scores are ${acceptedScores.join(", ")}.`,
    columns: reportingColumns,
    rows: colleges.map((college) =>
      row(
        college,
        ordered.map((snapshot) => ({
          pct: acceptancePct(snapshot, acceptedScores, college.slug),
          missingStudents: 0,
        })),
      ),
    ),
  };

  return [attendance, submission, acceptance];
}

export function metricSnapshotFromStudents(input: {
  reportingWeekEnding: string;
  students: PerformanceStudent[];
  sessionColumns?: string[];
  assignmentColumns?: string[];
}): MetricSnapshot {
  const sessionColumns = input.sessionColumns?.length ? input.sessionColumns : [...SESSION_COLUMNS];
  const assignmentColumns = input.assignmentColumns?.length ? input.assignmentColumns : [...ASSIGNMENT_COLUMNS];
  return {
    reportingWeekEnding: input.reportingWeekEnding,
    sessionColumns,
    assignmentColumns,
    students: input.students.map((student) => ({
      collegeSlug: student.collegeSlug,
      collegeName: student.collegeName,
      sessions: sessionsFromStudent(student, sessionColumns),
      assignments: assignmentsFromStudent(student, assignmentColumns),
    })),
  };
}

export function metricSnapshotFromStored(file: Inc13SnapshotFile): MetricSnapshot {
  return metricSnapshotFromStudents({
    reportingWeekEnding: file.reportingWeekEnding,
    students: file.students,
    sessionColumns: file.sessionColumns,
    assignmentColumns: file.assignmentColumns,
  });
}

function sessionsFromStudent(student: PerformanceStudent, sessionColumns: string[]) {
  const sessions: Record<string, number | null> = {};
  const dynamic =
    student.sessionValues != null && student.sessionValues.length === sessionColumns.length;
  if (dynamic) {
    sessionColumns.forEach((column, index) => {
      sessions[column] = student.sessionValues?.[index] ?? null;
    });
    return sessions;
  }
  SESSION_COLUMNS.forEach((column, index) => {
    sessions[column] = student.sessions[index] ?? null;
  });
  return sessions;
}

function assignmentsFromStudent(student: PerformanceStudent, assignmentColumns: string[]) {
  const assignments: Record<string, number | null> = {};
  const dynamic =
    student.assignmentScores != null && student.assignmentScores.length === assignmentColumns.length;
  if (dynamic) {
    assignmentColumns.forEach((column, index) => {
      assignments[column] = student.assignmentScores?.[index] ?? null;
    });
    return assignments;
  }
  for (const column of assignmentColumns) {
    if (column === ASSIGNMENT_COLUMNS[0]) assignments[column] = student.assignmentInternet;
    else if (column === ASSIGNMENT_COLUMNS[1]) assignments[column] = student.assignmentCareer;
    else assignments[column] = null;
  }
  return assignments;
}
