import { readFileSync } from "node:fs";
import path from "node:path";
import {
  ASSIGNMENT_COLUMNS,
  QUIZ_COLUMNS,
  SESSION_COLUMNS,
  isZeroSession,
} from "@/lib/inc13/sessions";
import type { CollegeRef, PerformanceStudent } from "@/lib/inc13/types";

export const STUDENT_FIXTURE = path.join(
  process.cwd(),
  "tests",
  "fixtures",
  "inc13-anonymised-students.csv",
);
export const LEADERBOARD_FIXTURE = path.join(
  process.cwd(),
  "tests",
  "fixtures",
  "inc13-expected-leaderboard.csv",
);

export type ExpectedLeaderboardRow = {
  rank: number;
  name: string;
  attendancePoints: number;
  quizPoints: number;
  assignmentPoints: number;
  finalScore: number;
};

function parseCsv(text: string): Record<string, string>[] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (quoted) {
      if (char === '"') {
        if (text[i + 1] === '"') {
          cell += '"';
          i += 1;
        } else {
          quoted = false;
        }
      } else {
        cell += char;
      }
      continue;
    }
    if (char === '"') quoted = true;
    else if (char === ",") {
      row.push(cell);
      cell = "";
    } else if (char === "\n") {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else if (char !== "\r") {
      cell += char;
    }
  }
  if (cell.length || row.length) {
    row.push(cell);
    rows.push(row);
  }
  const header = rows[0] ?? [];
  return rows.slice(1).filter((item) => item.some((value) => value.trim())).map((item) => {
    const record: Record<string, string> = {};
    header.forEach((key, index) => {
      record[key] = item[index] ?? "";
    });
    return record;
  });
}

function blankToNull(value: string): number | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const n = Number(trimmed);
  return Number.isFinite(n) ? n : null;
}

function collegeKey(value: string) {
  return value.trim().toLowerCase().replace(/[_]+/g, " ").replace(/\s+/g, " ");
}

function matchCollege(name: string, colleges: CollegeRef[]) {
  const key = collegeKey(name);
  return colleges.find((college) => collegeKey(college.name) === key) ?? null;
}

export function loadAnonymisedStudents(colleges: CollegeRef[]): {
  students: PerformanceStudent[];
  dateOnes: number;
  blankAttendanceRows: number;
  unmatchedColleges: string[];
} {
  const rows = parseCsv(readFileSync(STUDENT_FIXTURE, "utf8"));
  const unmatched = new Set<string>();
  let dateOnes = 0;
  let blankAttendanceRows = 0;
  const students = rows.map((row) => {
    const collegeName = (row.college ?? "").trim();
    const matched = matchCollege(collegeName, colleges);
    if (!matched) unmatched.add(collegeName || "(blank college)");
    const sessions = SESSION_COLUMNS.map((column) => blankToNull(row[column] ?? ""));
    if (sessions.some((value) => value == null)) blankAttendanceRows += 1;
    const date = blankToNull(row.date_2026_09_14 ?? "");
    if (date === 1) dateOnes += 1;
    return {
      email: `row-${row.row}`,
      name: `row-${row.row}`,
      collegeName,
      collegeSlug: matched?.slug ?? null,
      sessions,
      quiz1: blankToNull(row[QUIZ_COLUMNS[0]] ?? ""),
      quiz2: blankToNull(row[QUIZ_COLUMNS[1]] ?? ""),
      assignmentInternet: blankToNull(row[ASSIGNMENT_COLUMNS[0]] ?? ""),
      assignmentCareer: blankToNull(row[ASSIGNMENT_COLUMNS[1]] ?? ""),
    };
  });
  return {
    students,
    dateOnes,
    blankAttendanceRows,
    unmatchedColleges: [...unmatched].sort(),
  };
}

export function loadExpectedLeaderboard(): ExpectedLeaderboardRow[] {
  return parseCsv(readFileSync(LEADERBOARD_FIXTURE, "utf8")).map((row) => ({
    rank: Number(row.Rank),
    name: row["Name of College"].trim(),
    attendancePoints: Number(row["Attendance Points"]),
    quizPoints: Number(row["Quiz Points"]),
    assignmentPoints: Number(row["Assignment Points"]),
    finalScore: Number(row["Final Score"]),
  }));
}

export function countZeroSessions(students: PerformanceStudent[]) {
  const byCollege = new Map<string, PerformanceStudent[]>();
  for (const student of students) {
    if (!student.collegeSlug) continue;
    const list = byCollege.get(student.collegeSlug) ?? [];
    list.push(student);
    byCollege.set(student.collegeSlug, list);
  }
  let count = 0;
  for (const members of byCollege.values()) {
    SESSION_COLUMNS.forEach((_, index) => {
      if (isZeroSession(members.map((student) => student.sessions[index]))) {
        count += 1;
      }
    });
  }
  return count;
}
