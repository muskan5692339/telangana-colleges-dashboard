import type { Inc13PerformanceStore, LeaderboardSnapshot } from "@/lib/inc13/types";

export const EMPTY_PERFORMANCE: Inc13PerformanceStore = {
  current: null,
  snapshots: [],
};

function snapshotTime(snapshot: LeaderboardSnapshot) {
  return Date.parse(snapshot.uploadedAt) || 0;
}

/** Keep every snapshot. A later upload adds a row and never replaces an older upload id. */
export function mergePerformance(
  baked: Inc13PerformanceStore,
  live: Inc13PerformanceStore | null | undefined,
): Inc13PerformanceStore {
  const byId = new Map<string, LeaderboardSnapshot>();
  for (const snapshot of baked.snapshots ?? []) byId.set(snapshot.uploadId, snapshot);
  for (const snapshot of live?.snapshots ?? []) {
    if (!byId.has(snapshot.uploadId)) byId.set(snapshot.uploadId, snapshot);
  }
  const snapshots = [...byId.values()].sort((a, b) => snapshotTime(a) - snapshotTime(b));
  const liveTime = live?.current ? Date.parse(live.current.uploadedAt) || 0 : 0;
  const bakedTime = baked.current ? Date.parse(baked.current.uploadedAt) || 0 : 0;
  const current =
    liveTime >= bakedTime && live?.current ? live.current : (baked.current ?? live?.current ?? null);
  return { current, snapshots };
}

export function appendSnapshot(
  store: Inc13PerformanceStore,
  snapshot: LeaderboardSnapshot,
): LeaderboardSnapshot[] {
  if (store.snapshots.some((item) => item.uploadId === snapshot.uploadId)) {
    return store.snapshots;
  }
  return [...store.snapshots, snapshot];
}
