/** Where a problem sits. The 3D map and the flat chart share these, so they can never disagree. */
export const AID = { most: 500, least: 0.5, ticks: [100, 10, 1] };
export const CHANGE = { fast: -9, slow: 1, ticks: [-8, -6, -4, -2, 0] };
export const FLOOR = { w: 12, d: 9, h: 5 };
export const MAX_PEOPLE = 3.2e9;
const LOG_FLOOR = 6.5; // about 3 million people

/** 0 = most aid per person (left), 1 = least (right). Log scale. */
export const aidPos = (usd: number) => (Math.log10(AID.most) - Math.log10(usd)) / (Math.log10(AID.most) - Math.log10(AID.least));
/** 0 = improving fastest (front), 1 = slowest or rising (back). */
export const changePos = (pct: number) => (pct - CHANGE.fast) / (CHANGE.slow - CHANGE.fast);
export const heightPos = (n: number, log: boolean) =>
  log ? Math.max(0, (Math.log10(n) - LOG_FLOOR) / (Math.log10(MAX_PEOPLE) - LOG_FLOOR)) : n / MAX_PEOPLE;

export const floorX = (usd: number) => (aidPos(usd) - 0.5) * FLOOR.w;
export const floorZ = (pct: number) => (0.5 - changePos(pct)) * FLOOR.d;
export const HEIGHT_TICKS = { linear: [1e9, 2e9, 3e9], log: [1e7, 1e8, 1e9] };
