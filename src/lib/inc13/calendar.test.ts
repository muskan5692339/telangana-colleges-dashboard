import assert from "node:assert/strict";
import test from "node:test";
import { CALENDAR_SESSIONS, CALENDAR_WEEKS, isReportingWeekEnding } from "./calendar";
import { SESSION_COLUMNS } from "./sessions";

test("every scored session belongs to a Monday, Thursday, or Saturday week", () => {
  assert.deepEqual(
    CALENDAR_SESSIONS.map((session) => session.column),
    [...SESSION_COLUMNS],
  );
  for (const session of CALENDAR_SESSIONS) {
    if (session.column === "WK0_SUK0") {
      assert.equal(session.day, "Fri");
      continue;
    }
    assert.ok(session.day === "Mon" || session.day === "Thu" || session.day === "Sat");
  }
});

test("a reporting week ends on Saturday, except the Friday opening", () => {
  assert.equal(isReportingWeekEnding("2026-08-21"), true);
  assert.equal(isReportingWeekEnding("2026-08-29"), true);
  assert.equal(isReportingWeekEnding("2026-10-10"), true);
  assert.equal(isReportingWeekEnding("2026-10-08"), false);
  assert.equal(isReportingWeekEnding("2026-09-14"), false);
  assert.equal(CALENDAR_WEEKS[1]?.sessions.length, 3);
  assert.equal(CALENDAR_WEEKS.at(-1)?.weekEnding, "2026-10-10");
});
