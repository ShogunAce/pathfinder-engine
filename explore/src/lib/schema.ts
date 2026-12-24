import { z } from "zod";

export const Theme = z.enum(["health", "water", "energy", "food", "learning", "connection", "income"]);
export type Theme = z.infer<typeof Theme>;

export const License = z.object({
  id: z.string(),
  name: z.string(),
  publisher: z.string(),
  originalProducer: z.string(),
  license: z.string(),
  licenseUrl: z.url(),
  dataUrl: z.url(),
  commercialUse: z.enum(["yes", "no", "unclear"]),
  dateChecked: z.iso.date(),
  status: z.enum(["pass", "fail"]),
  note: z.string().optional(),
});
export type License = z.infer<typeof License>;

const Text = z.object({
  id: z.string(),
  name: z.string(),
  short: z.string(),
  theme: Theme,
  unit: z.string(),
  unitShort: z.string(),
  definition: z.string(),
  misses: z.array(z.string()).min(1),
  readMore: z.url(),
  scope: z.enum(["lmic", "world"]),
  aidLabel: z.string().nullable(),
  aidNote: z.string().nullable(),
  sharedAid: z.array(z.object({ code: z.string(), with: z.string() })),
});

export const Mapping = Text.extend({
  scale: z.discriminatedUnion("kind", [
    z.object({ kind: z.literal("rate"), indicator: z.string(), geo: z.string(), per: z.number(), invert: z.boolean(), base: z.enum(["population", "infants"]) }),
    z.object({ kind: z.literal("groupRate"), indicator: z.string(), geos: z.array(z.string()), per: z.number(), invert: z.boolean() }),
    z.object({ kind: z.literal("count"), indicator: z.string(), geo: z.string() }),
    z.object({ kind: z.literal("groupCount"), indicator: z.string(), rateIndicator: z.string(), geos: z.array(z.string()) }),
  ]),
  aidCodes: z.array(z.string()),
  sources: z.array(z.string()).min(1),
});
export type Mapping = z.infer<typeof Mapping>;

export const Rejected = z.object({ id: z.string(), name: z.string(), theme: Theme, reason: z.string(), sources: z.array(z.string()) });

export const Problem = Text.extend({
  people: z.number().positive(),
  peopleYear: z.number().int(),
  sharePct: z.number().positive(),
  aid: z.object({
    perPerson: z.number().positive(),
    yearlyUsd: z.number().positive(),
    from: z.number().int(),
    to: z.number().int(),
    priceYear: z.number().int(),
    codes: z.array(z.object({ code: z.string(), name: z.string(), yearlyUsd: z.number() })),
    byYear: z.array(z.object({ year: z.number(), usd: z.number() })),
  }).nullable(),
  change: z.object({ perYear: z.number(), from: z.number().int(), to: z.number().int() }),
  trend: z.array(z.object({ year: z.number().int(), share: z.number(), people: z.number() })).min(8),
  yearsMismatch: z.boolean(),
  formula: z.string(),
  sources: z.array(z.string()).min(1),
});
export type Problem = z.infer<typeof Problem>;

export const Dataset = z.object({
  retrieved: z.iso.date(),
  worldBankUpdated: z.string(),
  oecdRelease: z.string(),
  problems: z.array(Problem),
  rejected: z.array(Rejected),
  licenses: z.array(License),
  crossChecks: z.array(z.object({ what: z.string(), ours: z.number(), other: z.number(), diffPct: z.number() })),
});
export type Dataset = z.infer<typeof Dataset>;
