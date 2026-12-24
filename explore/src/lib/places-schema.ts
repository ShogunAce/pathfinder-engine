import { z } from "zod";
export const Measure = z.object({
  id: z.string(), problem: z.string(), source: z.string(), name: z.string(), says: z.string(),
  unit: z.enum(["percent", "per100k", "count", "tonnes"]), invert: z.boolean(), breaks: z.array(z.number()).length(4), note: z.string(),
});
const Value = z.tuple([z.number().min(0), z.number().int().min(2019)]);
export const Places = z.object({
  retrieved: z.iso.date(), tbDiffPct: z.number(),
  measures: z.array(Measure.extend({ values: z.record(z.string(), Value) })),
  world: z.object({ co2_per_capita: z.array(z.tuple([z.number(), z.number()])).min(20) }),
  names: z.record(z.string(), z.string()),
  shapes: z.array(z.tuple([z.string(), z.string()])).min(150),
});
export type Places = z.infer<typeof Places>;
export type PlaceMeasure = Places["measures"][number];
