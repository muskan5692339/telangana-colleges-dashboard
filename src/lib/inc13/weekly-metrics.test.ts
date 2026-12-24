import assert from "node:assert/strict";
import test from "node:test";
import { ACCEPTED_SCORES } from "./config";
import { inc13CollegeDirectory } from "./colleges";
import { loadAnonymisedStudents } from "./load-fixture";
import { ASSIGNMENT_COLUMNS, SESSION_COLUMNS, weekNumber } from "./sessions";
import {
  acceptancePct,
  buildWeeklyMetricTables,
  groupSessionColumns,
  latestChangePp,
  submissionPct,
  type MetricSnapshot,
} from "./weekly-metrics";

function fixtureSnapshot(): MetricSnapshot {
  const loaded = loadAnonymisedStudents(inc13CollegeDirectory());
  return {
    reportingWeekEnding: "2026-10-10",
    sessionColumns: [...SESSION_COLUMNS],
    assignmentColumns: [...ASSIGNMENT_COLUMNS],
    students: loaded.students.map((student) => ({
      collegeSlug: student.collegeSlug,
      collegeName: student.collegeName,
      sessions: Object.fromEntries(
        SESSION_COLUMNS.map((column, index) => [column, student.sessions[index] ?? null]),
      ),
      assignments: {
        [ASSIGNMENT_COLUMNS[0]]: student.assignmentInternet,
        [ASSIGNMENT_COLUMNS[1]]: student.assignmentCareer,
      },
    })),
  };
}

test("session weeks come from the WK number, including weeks after WK7", () => {
  assert.equal(weekNumber("WK8_WS"), 8);
  assert.equal(weekNumber("WK9_MK"), 9);
  assert.equal(SESSION_COLUMNS.length, 18);
  assert.deepEqual(
    groupSessionColumns(["WK0_SUK0", "WK8_WS", "WK9_MK", "WK8_WS2", "not-a-session"]),
    [
      { week: 0, columns: ["WK0_SUK0"] },
      { week: 8, columns: ["WK8_WS", "WK8_WS2"] },
      { week: 9, columns: ["WK9_MK"] },
    ],
  );
});

test("anonymised snapshot matches programme and college assignment rates", () => {
  const snapshot = fixtureSnapshot();
  assert.equal(ACCEPTED_SCORES.length, 1);
  assert.equal(ACCEPTED_SCORES[0], 30);
  const submission = submissionPct(snapshot);
  const accepted = acceptancePct(snapshot, [30]);
  const acceptedEither = acceptancePct(snapshot, [15, 30]);
  assert.ok(submission != null && Math.abs(submission - 58.9) < 0.1);
  assert.ok(accepted != null && Math.abs(accepted - 19.6) < 0.1);
  assert.ok(acceptedEither != null && Math.abs(acceptedEither - 91.0) < 0.1);

  const slug = "mjptbc-adilabad";
  const collegeSubmission = submissionPct(snapshot, slug);
  const collegeAccepted = acceptancePct(snapshot, [30], slug);
  assert.ok(collegeSubmission != null && Math.abs(collegeSubmission - 100) < 0.1);
  assert.ok(collegeAccepted != null && Math.abs(collegeAccepted - 67.8) < 0.1);
});

test("latest change is the difference in percentage points between two snapshots", () => {
  const college = { slug: "alpha", name: "Alpha College" };
  function snapshot(reportingWeekEnding: string, scores: (number | null)[]): MetricSnapshot {
    return {
      reportingWeekEnding,
      sessionColumns: ["WK0_SUK0", "WK1_WS"],
      assignmentColumns: ["Assignment_One", "Assignment_Two"],
      students: [
        {
          collegeSlug: college.slug,
          collegeName: college.name,
          sessions: { WK0_SUK0: 1, WK1_WS: 1 },
          assignments: {
            Assignment_One: scores[0] ?? null,
            Assignment_Two: scores[1] ?? null,
          },
        },
      ],
    };
  }

  const tables = buildWeeklyMetricTables(
    [snapshot("2026-11-01", [30, 0]), snapshot("2026-11-08", [30, 30])],
    [college],
  );
  const submission = tables.find((table) => table.id === "submission");
  const acceptance = tables.find((table) => table.id === "acceptance");
  assert.equal(submission?.rows[0]?.changePp, 50);
  assert.equal(acceptance?.rows[0]?.changePp, 0);
  assert.equal(latestChangePp([40, null, 55]), 15);
  assert.equal(latestChangePp([40]), null);
});
