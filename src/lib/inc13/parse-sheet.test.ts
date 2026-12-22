import assert from "node:assert/strict";
import test from "node:test";
import * as XLSX from "xlsx";
import { parseMastersheet } from "./parse-sheet";
import { SESSION_COLUMNS } from "./sessions";

const colleges = [
  { slug: "mjptbc-adilabad", name: "MJPTBC Adilabad" },
  { slug: "tswrdcw-bhupalpally", name: "TSWRDCW Bhupalpally" },
];

function workbook(rows: unknown[][]) {
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(rows), "Sheet1");
  return XLSX.write(wb, { type: "buffer", bookType: "xlsx" }) as Buffer;
}

function header() {
  return [
    "Name",
    "Email",
    "College",
    ...SESSION_COLUMNS,
    "2026-09-14",
    "Marks_01_Quiz_1_Kalpana_Readiness_Quiz",
    "Marks_02_Quiz_2_Career_Exploration",
    "Assignment_Exploring_Internet_AI",
    "Assignment_Career_Exploration",
  ];
}

function row(values: {
  name: string;
  email: string;
  college: string;
  sessions: (number | null)[];
  date?: number | null;
  quiz1?: number | null;
  quiz2?: number | null;
  a1?: number | null;
  a2?: number | null;
}) {
  return [
    values.name,
    values.email,
    values.college,
    ...values.sessions,
    values.date ?? null,
    values.quiz1 ?? null,
    values.quiz2 ?? null,
    values.a1 ?? null,
    values.a2 ?? null,
  ];
}

test("keys students by lowercase email and leaves blank attendance null", () => {
  const blanks = SESSION_COLUMNS.map(() => null);
  const parsed = parseMastersheet(
    workbook([
      header(),
      row({
        name: "Asha",
        email: "  Asha@Example.COM ",
        college: "  MJPTBC Adilabad  ",
        sessions: blanks,
        date: 1,
        quiz1: 8,
        quiz2: 6,
        a1: 10,
        a2: 12,
      }),
    ]),
    colleges,
  );
  assert.equal(parsed.students[0]?.email, "asha@example.com");
  assert.equal(parsed.students[0]?.collegeSlug, "mjptbc-adilabad");
  assert.deepEqual(parsed.students[0]?.sessions, blanks);
  assert.equal(parsed.quality.ignoredDateColumn.ones, 1);
  assert.equal(parsed.quality.blankAttendanceStudents.length, 1);
});

test("reports duplicates, unmatched colleges, and zero sessions", () => {
  const zeros = SESSION_COLUMNS.map(() => 0);
  const present = SESSION_COLUMNS.map(() => 1);
  const parsed = parseMastersheet(
    workbook([
      header(),
      row({
        name: "One",
        email: "one@example.com",
        college: "MJPTBC Adilabad",
        sessions: zeros,
      }),
      row({
        name: "Two",
        email: "two@example.com",
        college: "MJPTBC Adilabad",
        sessions: zeros,
      }),
      row({
        name: "Dup",
        email: "ONE@example.com",
        college: "MJPTBC Adilabad",
        sessions: present,
      }),
      row({
        name: "Lost",
        email: "lost@example.com",
        college: "Unknown College",
        sessions: present,
      }),
    ]),
    colleges,
  );
  assert.equal(parsed.students.length, 3);
  assert.deepEqual(parsed.quality.duplicateEmails, [{ email: "one@example.com", count: 2 }]);
  assert.equal(parsed.quality.unmatchedColleges[0]?.collegeName, "Unknown College");
  assert.equal(parsed.quality.zeroSessions.length, SESSION_COLUMNS.length);
  assert.equal(parsed.quality.zeroSessions[0]?.collegeSlug, "mjptbc-adilabad");
});

test("a blank attendance cell does not block a zero session", () => {
  const zeros = SESSION_COLUMNS.map(() => 0);
  const blanks = SESSION_COLUMNS.map(() => null);
  const parsed = parseMastersheet(
    workbook([
      header(),
      row({
        name: "Recorded",
        email: "recorded@example.com",
        college: "MJPTBC Adilabad",
        sessions: zeros,
      }),
      row({
        name: "Blank",
        email: "blank@example.com",
        college: "MJPTBC Adilabad",
        sessions: blanks,
      }),
    ]),
    colleges,
  );
  assert.equal(parsed.quality.zeroSessions.length, SESSION_COLUMNS.length);

  const allBlank = parseMastersheet(
    workbook([
      header(),
      row({
        name: "Only blank",
        email: "only@example.com",
        college: "TSWRDCW Bhupalpally",
        sessions: blanks,
      }),
    ]),
    colleges,
  );
  assert.equal(allBlank.quality.zeroSessions.length, 0);
});
