import assert from "node:assert/strict";
import test from "node:test";
import {
  parseReportingWeek,
  performancePublishBranch,
  prependSnapshot,
  ranksFromSnapshot,
  snapshotPath,
  type Inc13SnapshotFile,
} from "./snapshot";

test("reporting week ending must be a real calendar date", () => {
  assert.equal(parseReportingWeek("2026-08-29"), "2026-08-29");
  assert.equal(parseReportingWeek("2026-09-14"), null);
  assert.equal(parseReportingWeek("2026-02-30"), null);
  assert.equal(parseReportingWeek("14-09-2026"), null);
  assert.equal(snapshotPath("2026-08-29"), "src/data/inc13/snapshots/2026-08-29.json");
});

test("a new snapshot is listed first and older snapshots stay", () => {
  const first = prependSnapshot(
    { snapshots: [] },
    {
      reportingWeekEnding: "2026-08-29",
      uploadId: "one",
      fileName: "week1.xlsx",
      uploadedAt: "2026-09-07T00:00:00.000Z",
      path: snapshotPath("2026-08-29"),
    },
  );
  const second = prependSnapshot(first, {
    reportingWeekEnding: "2026-09-05",
    uploadId: "two",
    fileName: "week2.xlsx",
    uploadedAt: "2026-09-14T00:00:00.000Z",
    path: snapshotPath("2026-09-05"),
  });
  assert.deepEqual(
    second.snapshots.map((item) => item.reportingWeekEnding),
    ["2026-09-05", "2026-08-29"],
  );
  assert.throws(() => prependSnapshot(second, second.snapshots[1]), /already saved/);
});

test("production commits to main and preview commits stay off main", () => {
  assert.equal(performancePublishBranch({ VERCEL_ENV: "production" }), "main");
  assert.equal(
    performancePublishBranch({
      VERCEL_ENV: "preview",
      VERCEL_GIT_COMMIT_REF: "feature/college-dashboard",
    }),
    "feature/college-dashboard",
  );
  assert.throws(
    () => performancePublishBranch({ VERCEL_ENV: "preview", VERCEL_GIT_COMMIT_REF: "main" }),
    /cannot be committed to main/,
  );
});

test("previous rank comes from the snapshot before the newest one", () => {
  const previous = {
    colleges: [{ slug: "mjptbc-adilabad", rank: 2 }],
  } as Inc13SnapshotFile;
  assert.deepEqual(ranksFromSnapshot(previous), { "mjptbc-adilabad": 2 });
  assert.deepEqual(ranksFromSnapshot(null), {});
});
