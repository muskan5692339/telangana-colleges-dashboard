import * as XLSX from "xlsx";
import {
  ASSIGNMENT_COLUMNS,
  IGNORED_DATE_HEADER,
  QUIZ_COLUMNS,
  SESSION_COLUMNS,
  SESSION_COUNT,
  isAssignmentColumnHeader,
  isSessionColumnHeader,
  isZeroSession,
  weekOf,
} from "@/lib/inc13/sessions";
import type {
  CollegeRef,
  PerformanceStudent,
  QualityReport,
} from "@/lib/inc13/types";

export type ParsedMastersheet = {
  students: PerformanceStudent[];
  quality: QualityReport;
  sheetName: string;
  sessionColumns: string[];
  assignmentColumns: string[];
};

function normHeader(value: unknown) {
  return String(value ?? "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "");
}

function collegeKey(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[_]+/g, " ")
    .replace(/\s+/g, " ");
}

function slugify(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** Excel serial for 2026-09-14, using the 1899-12-30 epoch that matches dates after Feb 1900. */
const IGNORED_DATE_SERIAL = Math.round(
  (Date.UTC(2026, 8, 14) - Date.UTC(1899, 11, 30)) / 86_400_000,
);

function headerText(value: unknown) {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    const year = value.getUTCFullYear();
    const month = String(value.getUTCMonth() + 1).padStart(2, "0");
    const day = String(value.getUTCDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }
  if (typeof value === "number" && Number.isFinite(value)) {
    if (Math.round(value) === IGNORED_DATE_SERIAL) return IGNORED_DATE_HEADER;
    return String(value);
  }
  return String(value ?? "").trim();
}

export function isIgnoredDateHeader(value: unknown) {
  const text = headerText(value);
  if (text === IGNORED_DATE_HEADER) return true;
  const compact = text.replace(/[^0-9]/g, "");
  return compact === "20260914" || compact === "14092026" || compact === "9142026";
}

function asNumber(value: unknown): number | null {
  if (value == null || value === "") return null;
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (typeof value === "boolean") return value ? 1 : 0;
  if (value instanceof Date) return null;
  const raw = String(value).trim();
  if (!raw) return null;
  const n = Number(raw.replace(/,/g, ""));
  return Number.isFinite(n) ? n : null;
}

function asText(value: unknown) {
  if (value == null) return "";
  return String(value).trim();
}

function findColumn(headers: unknown[], aliases: string[]) {
  const wanted = aliases.map(normHeader);
  return headers.findIndex((header) => wanted.includes(normHeader(headerText(header))));
}

function sessionIndex(headers: unknown[]) {
  const indexes = new Map<string, number>();
  headers.forEach((header, index) => {
    const key = normHeader(headerText(header));
    for (const column of SESSION_COLUMNS) {
      if (normHeader(column) === key) indexes.set(column, index);
    }
  });
  return indexes;
}

/** Workbook order. Known session names stay canonical; later WK8/WK9 headers are kept as written. */
export function detectSessionColumns(headers: unknown[]) {
  const columns: { name: string; index: number }[] = [];
  headers.forEach((header, index) => {
    const text = headerText(header).trim();
    const key = normHeader(text);
    const known = SESSION_COLUMNS.find((column) => normHeader(column) === key);
    if (known) {
      columns.push({ name: known, index });
      return;
    }
    if (isSessionColumnHeader(text)) columns.push({ name: text, index });
  });
  return columns;
}

/** Workbook order. Every Assignment_ header counts as one released assignment. */
export function detectAssignmentColumns(headers: unknown[]) {
  const columns: { name: string; index: number }[] = [];
  headers.forEach((header, index) => {
    const text = headerText(header).trim();
    const key = normHeader(text);
    const known = ASSIGNMENT_COLUMNS.find((column) => normHeader(column) === key);
    if (known) {
      columns.push({ name: known, index });
      return;
    }
    if (isAssignmentColumnHeader(text)) columns.push({ name: text, index });
  });
  return columns;
}

function pickSheet(workbook: XLSX.WorkBook) {
  if (workbook.Sheets.Sheet1) return { name: "Sheet1", sheet: workbook.Sheets.Sheet1 };
  for (const name of workbook.SheetNames) {
    const sheet = workbook.Sheets[name];
    if (!sheet) continue;
    const rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, raw: true, defval: null });
    const headers = rows[0] ?? [];
    if (detectSessionColumns(headers).length >= 8) return { name, sheet };
  }
  return null;
}

export function looksLikeMastersheet(buffer: Buffer) {
  try {
    const workbook = XLSX.read(buffer, { type: "buffer", cellDates: true });
    const picked = pickSheet(workbook);
    if (!picked) return false;
    const rows = XLSX.utils.sheet_to_json<unknown[]>(picked.sheet, {
      header: 1,
      raw: true,
      defval: null,
    });
    return detectSessionColumns(rows[0] ?? []).length >= 8;
  } catch {
    return false;
  }
}

function matchCollege(name: string, colleges: CollegeRef[]) {
  const key = collegeKey(name);
  const slug = slugify(name);
  return (
    colleges.find((college) => collegeKey(college.name) === key) ??
    colleges.find((college) => college.slug === slug) ??
    colleges.find((college) => slugify(college.name) === slug) ??
    null
  );
}

export function parseMastersheet(buffer: Buffer, colleges: CollegeRef[]): ParsedMastersheet {
  const workbook = XLSX.read(buffer, { type: "buffer", cellDates: true });
  const picked = pickSheet(workbook);
  if (!picked) {
    throw new Error("Sheet1 with the Inc 13 session columns was not found.");
  }
  const rows = XLSX.utils.sheet_to_json<unknown[]>(picked.sheet, {
    header: 1,
    raw: true,
    defval: null,
  });
  const headers = rows[0] ?? [];
  const sessions = sessionIndex(headers);
  const sessionColumns = detectSessionColumns(headers);
  const assignmentColumns = detectAssignmentColumns(headers);
  const missing = SESSION_COLUMNS.filter((column) => !sessions.has(column));
  if (missing.length) {
    throw new Error(`Sheet1 is missing session columns: ${missing.join(", ")}.`);
  }

  const emailCol = findColumn(headers, ["Email", "E-mail", "Email ID", "Email Id"]);
  const nameCol = findColumn(headers, ["Name", "Student Name", "Name of the Student"]);
  const collegeCol = findColumn(headers, ["College", "College Name", "Name of college", "Name of the college"]);
  const quiz1Col = findColumn(headers, [QUIZ_COLUMNS[0]]);
  const quiz2Col = findColumn(headers, [QUIZ_COLUMNS[1]]);
  const assignment1Col = findColumn(headers, [ASSIGNMENT_COLUMNS[0]]);
  const assignment2Col = findColumn(headers, [ASSIGNMENT_COLUMNS[1]]);
  if (emailCol < 0) throw new Error("Sheet1 has no Email column.");
  if (collegeCol < 0) throw new Error("Sheet1 has no college column.");
  if (quiz1Col < 0 || quiz2Col < 0) throw new Error("Sheet1 is missing the quiz mark columns.");
  if (assignment1Col < 0 || assignment2Col < 0) {
    throw new Error("Sheet1 is missing the assignment columns.");
  }

  const dateCol = headers.findIndex((header) => isIgnoredDateHeader(header));
  let dateOnes = 0;
  if (dateCol >= 0) {
    for (const row of rows.slice(1)) {
      const value = asNumber(row?.[dateCol]);
      if (value === 1) dateOnes += 1;
    }
  }

  const seen = new Map<string, number>();
  const students: PerformanceStudent[] = [];
  const blankAttendanceStudents: QualityReport["blankAttendanceStudents"] = [];

  for (const row of rows.slice(1)) {
    if (!row || row.every((cell) => cell == null || cell === "")) continue;
    const email = asText(row[emailCol]).toLowerCase();
    const name = nameCol >= 0 ? asText(row[nameCol]) : "";
    const collegeName = asText(row[collegeCol]);
    if (!email && !name && !collegeName) continue;
    if (!email) continue;

    seen.set(email, (seen.get(email) ?? 0) + 1);
    if ((seen.get(email) ?? 0) > 1) continue;

    const sessionValues = SESSION_COLUMNS.map((column) => {
      const index = sessions.get(column);
      return index == null ? null : asNumber(row[index]);
    });
    if (sessionValues.length !== SESSION_COUNT) {
      throw new Error("Session columns did not line up.");
    }
    const allSessionValues = sessionColumns.map((column) => asNumber(row[column.index]));
    const assignmentScores = assignmentColumns.map((column) => asNumber(row[column.index]));
    const blankSessions = sessionColumns.flatMap((column, index) =>
      allSessionValues[index] == null ? [column.name] : [],
    );
    if (blankSessions.length) {
      blankAttendanceStudents.push({
        email,
        name: name || email,
        collegeName,
        blankSessions: [...blankSessions],
      });
    }

    const matched = collegeName ? matchCollege(collegeName, colleges) : null;
    students.push({
      email,
      name: name || email,
      collegeName,
      collegeSlug: matched?.slug ?? null,
      sessions: sessionValues,
      sessionValues: allSessionValues,
      quiz1: asNumber(row[quiz1Col]),
      quiz2: asNumber(row[quiz2Col]),
      assignmentInternet: asNumber(row[assignment1Col]),
      assignmentCareer: asNumber(row[assignment2Col]),
      assignmentScores,
    });
  }

  const duplicateEmails = [...seen.entries()]
    .filter(([, count]) => count > 1)
    .map(([email, count]) => ({ email, count }));

  const unmatchedMap = new Map<string, string[]>();
  for (const student of students) {
    if (student.collegeSlug) continue;
    const key = student.collegeName || "(blank college)";
    const emails = unmatchedMap.get(key) ?? [];
    emails.push(student.email);
    unmatchedMap.set(key, emails);
  }
  const unmatchedColleges = [...unmatchedMap.entries()].map(([collegeName, emails]) => ({
    collegeName,
    studentCount: emails.length,
    emails,
  }));

  const zeroSessions = colleges.flatMap((college) => {
    const members = students.filter((student) => student.collegeSlug === college.slug);
    if (members.length === 0) return [];
    return sessionColumns.flatMap((column, index) => {
      if (!isZeroSession(members.map((student) => student.sessionValues?.[index] ?? null))) {
        return [];
      }
      return [
        {
          collegeSlug: college.slug,
          collegeName: college.name,
          session: column.name,
          week: weekOf(column.name),
        },
      ];
    });
  });

  return {
    sheetName: picked.name,
    sessionColumns: sessionColumns.map((column) => column.name),
    assignmentColumns: assignmentColumns.map((column) => column.name),
    students,
    quality: {
      blankAttendanceStudents,
      duplicateEmails,
      unmatchedColleges,
      zeroSessions,
      ignoredDateColumn: {
        header: IGNORED_DATE_HEADER,
        present: dateCol >= 0,
        ones: dateOnes,
      },
    },
  };
}
