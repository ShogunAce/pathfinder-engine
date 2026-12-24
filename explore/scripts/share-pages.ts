/** After the build: one small page per problem, so a shared link shows its own title and picture, then opens the app. */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { Dataset } from "../src/lib/schema";
import { HOST, SITE } from "../src/lib/site";

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
const { problems } = Dataset.parse(JSON.parse(readFileSync("../public/explore/data/problems.json", "utf8")));
for (const p of problems) {
  const title = `${p.name} | Pathfinder Engine`, url = `${SITE}/p/${p.id}/`;
  mkdirSync(`../dist/explore/p/${p.id}`, { recursive: true });
  writeFileSync(`../dist/explore/p/${p.id}/index.html`, `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>${esc(title)}</title>
<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="description" content="${esc(p.definition)}">
<meta property="og:type" content="website"><meta property="og:title" content="${esc(p.name)}"><meta property="og:description" content="${esc(p.definition)} See how many people, how much aid and how fast it is changing.">
<meta property="og:url" content="${url}"><meta property="og:image" content="${SITE}/og/${p.id}.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">
<meta http-equiv="refresh" content="0;url=/explore/#${p.id}"><style>body{background:#05070A;color:#edf3f7;font:18px sans-serif;padding:15vh 8vw}a{color:#93cbe8}</style></head>
<body><h1>${esc(p.name)}</h1><p>${esc(p.definition)}</p><p><a href="/explore/#${p.id}">Open it in Pathfinder Engine</a></p></body></html>
`);
}
writeFileSync("../dist/sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${[`${HOST}/`, `${HOST}/app`, `${SITE}/`, ...problems.map((p) => `${SITE}/p/${p.id}/`)].map((u) => `<url><loc>${u}</loc></url>`).join("\n")}\n</urlset>\n`);
writeFileSync("../dist/robots.txt", `User-agent: *\nDisallow: /brief/\nDisallow: /dashboard\nDisallow: /api/\nSitemap: ${HOST}/sitemap.xml\n`);
console.log(`Wrote ${problems.length} share pages`);
