/** Checks that run on every live refresh, before anything can reach the site. */
export const wbMetaUrl = (id: string) => `https://api.worldbank.org/v2/sources/2/series/${id}/metadata?format=json&per_page=100`;

interface Meta { source: { concept: { variable: { metatype: { id: string; value: string }[] }[] }[] }[] }
/** Throws unless the record says CC BY 4.0 and nothing in it says non-commercial. */
export function checkLicense(id: string, meta: Meta): void {
  const fields = meta.source?.[0]?.concept?.[0]?.variable?.[0]?.metatype;
  const license = fields?.find((f) => f.id.toLowerCase() === "license_type")?.value;
  if (!fields || !license) throw new Error(`License check: ${id} has no license in the World Bank record`);
  if (!/^CC BY[- ]4\.0$/i.test(license.trim())) throw new Error(`License check: ${id} now says "${license}"`);
  const conflict = fields.find((f) => /non-?\s?commercial|\bBY-NC\b/i.test(f.value));
  if (conflict) throw new Error(`License check: ${id} has a non-commercial note in "${conflict.id}"`);
}

interface Row { name: string; people: number; aid: { perPerson: number } | null }
/** Lists figures that moved more than a normal yearly update would. */
export function bigJumps(before: Row[], after: Row[], limit = 0.35): string[] {
  const out: string[] = [];
  for (const b of before) {
    const a = after.find((x) => x.name === b.name);
    if (!a) { out.push(`${b.name} is gone`); continue; }
    const test = (what: string, x: number, y: number) => { if (Math.abs(y / x - 1) > limit) out.push(`${b.name}, ${what}: ${x.toPrecision(4)} to ${y.toPrecision(4)}`); };
    test("people", b.people, a.people);
    if (b.aid && a.aid) test("aid per person", b.aid.perPerson, a.aid.perPerson);
  }
  return out;
}
