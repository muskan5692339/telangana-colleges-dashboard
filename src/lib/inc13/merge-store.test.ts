import assert from "node:assert/strict";
import test from "node:test";
import { appendSnapshot, mergePerformance } from "./merge-store";
import type { LeaderboardSnapshot } from "./types";

function snapshot(uploadId: string, uploadedAt: string): LeaderboardSnapshot {
  return { uploadId, uploadedAt, fileName: "sheet.xlsx", colleges: [] };
}

test("a later upload keeps earlier leaderboard snapshots", () => {
  const first = snapshot("one", "2026-09-01T00:00:00.000Z");
  const second = snapshot("two", "2026-09-08T00:00:00.000Z");
  const merged = mergePerformance(
    { current: null, snapshots: [first] },
    { current: null, snapshots: [second] },
  );
  assert.deepEqual(
    merged.snapshots.map((item) => item.uploadId),
    ["one", "two"],
  );
  const again = appendSnapshot(merged, first);
  assert.equal(again.length, 2);
});
