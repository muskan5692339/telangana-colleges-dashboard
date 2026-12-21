import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import * as XLSX from "xlsx";
import { inc13CollegeDirectory } from "./colleges";
import { LEADERBOARD_CHECKS, LEADERBOARD_TOLERANCE } from "./leaderboard-fixture";
import { parseMastersheet } from "./parse-sheet";
import { scoreColleges } from "./scoring";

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
      const name = String(row.College ?? row["College Name"] ?? row.college ?? "").trim();
      const score = Number(row["Final Score"] ?? row.FinalScore ?? row["Final score"]);
      return { name, finalScore: score };
    })
    .filter((row) => row.name && Number.isFinite(row.finalScore));
}

test(
  "all 56 colleges match the College Leaderboard sheet within 0.01",
  { skip: workbooksPresent ? false : "Inc13 workbooks are not in data/." },
  () => {
    const parsed = parseMastersheet(readFileSync(mastersheetPath), inc13CollegeDirectory());
    const scored = scoreColleges(inc13CollegeDirectory(), parsed.students, parsed.quality);
    const expected = expectedFromWorkbook();
    assert.equal(expected.length, 56);
    assert.equal(scored.colleges.length, 56);
    for (const row of expected) {
      const college = scored.colleges.find((item) => norm(item.name) === norm(row.name));
      assert.ok(college, `No scored college for ${row.name}`);
      assert.ok(
        Math.abs(college.finalScore - row.finalScore) <= LEADERBOARD_TOLERANCE,
        `${row.name}: ${college.finalScore} vs ${row.finalScore}`,
      );
    }
    for (const check of LEADERBOARD_CHECKS) {
      const college = scored.colleges.find((item) => norm(item.name) === norm(check.name));
      assert.ok(college, check.name);
      assert.ok(Math.abs(college.finalScore - check.finalScore) <= LEADERBOARD_TOLERANCE);
    }
  },
);

test("leaderboard fixture records the two reference final scores", () => {
  assert.equal(LEADERBOARD_CHECKS.find((row) => row.name === "MJPTBC Adilabad")?.finalScore, 94.67);
  assert.equal(LEADERBOARD_CHECKS.find((row) => row.name === "TSWRDCW Bhupalpally")?.finalScore, 11.4);
});
