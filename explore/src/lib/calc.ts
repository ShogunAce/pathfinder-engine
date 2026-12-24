/** Pure formulas. Each one has a unit test in tests/calc.test.ts. */
export type Series = Record<number, number>;

/** Share of people who LACK something, in percent. `invert` flips "has access" indicators. */
export function affectedShare(value: number, per: number, invert: boolean): number {
  const pct = (value / per) * 100;
  return invert ? 100 - pct : pct;
}

export function peopleAffected(sharePct: number, basePopulation: number): number {
  return (sharePct / 100) * basePopulation;
}

/** Surviving infants: births minus infant deaths. Same base WHO and UNICEF use for DTP coverage. */
export function survivingInfants(population: number, birthsPer1000: number, infantDeathsPer1000: number): number {
  const births = (population * birthsPer1000) / 1000;
  return births * (1 - infantDeathsPer1000 / 1000);
}

/** Mean of the latest `n` consecutive years. Throws on a gap: missing data stays missing. */
export function latestAverage(series: Series, n = 3): { value: number; from: number; to: number } {
  const to = Math.max(...Object.keys(series).map(Number));
  let sum = 0;
  for (let y = to - n + 1; y <= to; y++) {
    if (series[y] === undefined) throw new Error(`Missing year ${y} in the latest ${n} years`);
    sum += series[y];
  }
  return { value: sum / n, from: to - n + 1, to };
}

export function aidPerPerson(yearlyAidUsd: number, people: number): number {
  if (!(people > 0)) throw new Error("People affected must be above zero");
  return yearlyAidUsd / people;
}

/**
 * Average yearly percent change in the affected share over 10 years (compound rate).
 * Below zero means the share is falling, which means improving.
 */
export function yearlyChange(share: Series, span = 10): { value: number; from: number; to: number } {
  const to = Math.max(...Object.keys(share).map(Number));
  const from = to - span;
  if (share[from] === undefined) throw new Error(`No value for ${from}, needed for a ${span}-year change`);
  return { value: ((share[to] / share[from]) ** (1 / span) - 1) * 100, from, to };
}

export function yearsMismatch(scaleYear: number, aidTo: number, limit = 3): boolean {
  return Math.abs(scaleYear - aidTo) > limit;
}

/** Longest run of missing years inside a series. Above 2 fails the build. */
export function longestGap(series: Series): number {
  const ys = Object.keys(series).map(Number).sort((a, b) => a - b);
  let gap = 0;
  for (let i = 1; i < ys.length; i++) gap = Math.max(gap, ys[i] - ys[i - 1] - 1);
  return gap;
}
