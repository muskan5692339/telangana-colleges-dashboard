import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import * as XLSX from "xlsx";
import { inc13CollegeDirectory } from "./colleges";
import { LEADERBOARD_CHECKS, LEADERBOARD_TOLERANCE } from "./leaderboard-fixture";
import {
  countZeroSessions,
  loadAnonymisedStudents,
  loadExpectedLeaderboard,
} from "./load-fixture";
import { parseMastersheet } from "./parse-sheet";
import { scoreColleges } from "./scoring";
import type { CollegeScore, PerformanceStudent } from "./types";

const mastersheetPath = path.join(process.cwd(), "data", "Inc13_Monitoring_Mastersheet.xlsx");
const leaderboardPath = path.join(process.cwd(), "data", "Inc13_College-wise Leaderboard+Summary.xlsx");
const workbooksPresent = existsSync(mastersheetPath) && existsSync(leaderboardPath);

function norm(value: string) {
  return value.trim().toLowerCase().replace(/[_]+/g, " ").replace(/\s+/g, " ");
}

function expectedFromWorkbook() {
  const workbook = XLSX.read(readFileSync(leaderboardPath), { type: "buffer" });
  const sheet = workbook.Sheets["College Leaderboard"];
  assert.ok(sheet, "College Leaderboard sheet is missing.");
  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: null });
  return rows
    .map((row) => {
      const name = String(row["Name of College"] ?? row.College ?? row["College Name"] ?? "").trim();
      return {
        rank: Number(row.Rank),
        name,
        attendancePoints: Number(row["Attendance Points"]),
        quizPoints: Number(row["Quiz Points"]),
        assignmentPoints: Number(row["Assignment Points"]),
        finalScore: Number(row["Final Score"] ?? row.FinalScore ?? row["Final score"]),
      };
    })
    .filter((row) => row.name && Number.isFinite(row.finalScore));
}

function assertCollegeScores(
  scored: CollegeScore[],
  expected: {
    rank: number;
    name: string;
    attendancePoints: number;
    quizPoints: number;
    assignmentPoints: number;
    finalScore: number;
  }[],
) {
  assert.equal(expected.length, 56);
  assert.equal(scored.length, 56);
  const byRank = [...expected].sort((a, b) => a.rank - b.rank);
  const scoredByRank = [...scored].sort((a, b) => a.rank - b.rank);
  assert.deepEqual(
    scoredByRank.map((college) => norm(college.name)),
    byRank.map((college) => norm(college.name)),
  );
  for (const row of expected) {
    const college = scored.find((item) => norm(item.name) === norm(row.name));
    assert.ok(college, `No scored college for ${row.name}`);
    assert.equal(college.rank, row.rank, `${row.name} rank ${college.rank} vs ${row.rank}`);
    for (const [label, actual, want] of [
      ["Attendance Points", college.attendancePoints, row.attendancePoints],
      ["Quiz Points", college.quizPoints, row.quizPoints],
      ["Assignment Points", college.assignmentPoints, row.assignmentPoints],
      ["Final Score", college.finalScore, row.finalScore],
    ] as const) {
      assert.ok(
        Math.abs(actual - want) <= LEADERBOARD_TOLERANCE,
        `${row.name} ${label}: ${actual} vs ${want}`,
      );
    }
  }
  for (const check of LEADERBOARD_CHECKS) {
    const college = scored.find((item) => norm(item.name) === norm(check.name));
    assert.ok(college, check.name);
    assert.ok(Math.abs(college.finalScore - check.finalScore) <= LEADERBOARD_TOLERANCE);
  }
}

function scoreStudents(students: PerformanceStudent[]) {
  return scoreColleges(inc13CollegeDirectory(), students).colleges;
}

test("all 56 colleges match the College Leaderboard within 0.01", () => {
  if (workbooksPresent) {
    const parsed = parseMastersheet(readFileSync(mastersheetPath), inc13CollegeDirectory());
    assertCollegeScores(scoreStudents(parsed.students), expectedFromWorkbook());
    return;
  }
  const loaded = loadAnonymisedStudents(inc13CollegeDirectory());
  assert.equal(loaded.students.length, 2350);
  assert.deepEqual(loaded.unmatchedColleges, []);
  assertCollegeScores(scoreStudents(loaded.students), loadExpectedLeaderboard());
});

test("anonymised fixture counts stay available for the quality report", () => {
  const loaded = loadAnonymisedStudents(inc13CollegeDirectory());
  assert.equal(loaded.dateOnes, 113);
  assert.equal(loaded.blankAttendanceRows, 25);
  assert.equal(countZeroSessions(loaded.students), 295);
});

test("leaderboard fixture records the two reference final scores", () => {
  assert.equal(LEADERBOARD_CHECKS.find((row) => row.name === "MJPTBC Adilabad")?.finalScore, 94.67);
  assert.equal(LEADERBOARD_CHECKS.find((row) => row.name === "TSWRDCW Bhupalpally")?.finalScore, 11.4);
});
