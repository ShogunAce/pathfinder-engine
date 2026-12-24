import { people } from "../lib/format";
import { Footer } from "../panels/Chrome";
import { PLACE_SOURCES } from "../lib/places";
import type { Dataset } from "../lib/schema";

export function SourcesPage({ data }: { data: Dataset }) {
  const card = (l: Dataset["licenses"][number]) => (
    <li key={l.id}><a href={l.dataUrl} target="_blank" rel="noreferrer">{l.name}</a>
      <span>{l.publisher}. From {l.originalProducer}.</span>
      <span><a href={l.licenseUrl} target="_blank" rel="noreferrer">{l.license}</a>. Checked {l.dateChecked}.</span>{l.note && <span>{l.note}</span>}</li>);
  const aid = data.problems.find((p) => p.aid)!.aid!, years = [...new Set(data.problems.map((p) => p.peopleYear))].sort();
  const used = new Set([...data.problems.flatMap((p) => p.sources), ...PLACE_SOURCES]);
  return (
    <main tabIndex={-1} className="page">
      <h1>Sources and formulas</h1>
      <p>Data downloaded {data.retrieved}. World Bank release {data.worldBankUpdated}. OECD aid release: {data.oecdRelease}. Every number on this site comes from two files: <a href="/explore/data/problems.json" download>the ten problems</a> and <a href="/explore/data/places.json" download>the country figures</a>.</p>
      <h2>How we calculate</h2>
      <dl className="defs">
        <dt>People affected</dt><dd>The published rate times the matching population, or a published count when a complete one exists. For water, toilets, power, vaccines and internet, the source counts people who have it. We subtract from 100 to get people who do not.</dd>
        <dt>Aid per affected person</dt><dd>Average yearly aid paid out over the latest 3 years, in {aid.priceYear} US dollars, divided by people affected. It covers aid from all official donors to developing countries.</dd>
        <dt>Speed of change</dt><dd>Average yearly percent change in the share affected over 10 years. If 20% becomes 10% in ten years, the share fell about 6.7% a year.</dd>
        <dt>Country figures</dt><dd>The newest year each country has published since 2019, with the year beside it. Comparisons count only countries with a figure. When we say a country stands out, we mean its place in that line, not that the problem matters most there.</dd>
        <dt>No combined score</dt><dd>We never blend the three numbers into one. Where a problem stands on the map is the comparison.</dd>
      </dl>
      <h2>Where the groups do not match</h2>
      <ul>
        <li>People figures cover the World Bank's low and middle income countries. Aid figures cover the OECD's list of developing countries. The two lists are close but not the same.</li>
        <li>HIV is a world total. The World Bank publishes no complete total for low and middle income countries.</li>
        <li>For hunger, the World Bank also has a count, but it stops at 2023 and leaves out countries with no published count. We used the newer rate times population.</li>
        <li>Water and sanitation have no single low and middle income figure, so we add up three income groups. Check: {data.crossChecks.map((c, i) => `${i ? "sanitation" : "water"} is ${Math.abs(c.diffPct).toFixed(1)}% apart from world minus high income (${people(c.other)})`).join(", and ")}.</li>
        <li>School: the rows named "middle income" and "lower middle income" look swapped in the World Bank file. The row named lower middle income matches the number of children in all middle income countries, and equals the other two rows added up. We use it that way, and the build stops if the check ever fails.</li>
        <li>Aid years are {aid.from} to {aid.to}. People figures are from {years.join(" or ")}.</li>
      </ul>
      <h2>No country figures yet</h2>
      <p>Hunger, electricity, HIV and vaccines have no country map. The open country files we found were too old, measured something different, or had unclear terms.</p>
      <h2>Left off the map</h2>
      <ul>{data.rejected.map((r) => <li key={r.id}><b>{r.name}.</b> {r.reason}</li>)}</ul>
      <h2>Datasets we use</h2>
      <ul className="src">{data.licenses.filter((l) => used.has(l.id)).map(card)}</ul>
      <h2>Checked and not used</h2>
      <ul className="src">{data.licenses.filter((l) => !used.has(l.id)).map(card)}</ul>
      <p className="note">Changes made: we combined, inverted and divided published values as described above. The World Bank, OECD, Gapminder and other producers do not endorse this site.</p>
      <Footer />
    </main>
  );
}
