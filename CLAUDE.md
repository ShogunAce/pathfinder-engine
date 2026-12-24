# Rules for this repo

One site, two pages from one build: the app (`src/`, served by `server.ts`) and the Explore section (`explore/`, at `/explore/`). The landing page shares its 3D scene with Explore.

- Run `npm run lint && npm test && npm run build` before every push.
- Do not push from Google AI Studio. It has overwritten this repo's history before and could erase Explore. Work on a branch.
- Use plain language a 14-year-old can read. No em dashes.
- Ask Ace before adding a paid service, a login or a database.
- Keep checked numbers and AI-written text apart. AI never writes a value into `explore/data`.
- Projects people can join live in `explore/data/projects.json`. Open and read the real page before adding one, set `checked` to that day, and leave `time` empty unless the project states it. AI never adds one.
- Everything that claims to be a brief goes through `shapeBrief` in `src/lib/brief.ts`. A brief stays private until the person presses Share.
- New outside address the browser must reach? Add it to the list in `server-security.ts`, or the live site will block it.
- Two Firebase projects: root `firestore.rules` is for `pathfinder-engine`, `explore/firestore.rules` is for `problem-solver-map`. Never deploy one to the other.

In `explore/`:
- Never invent, estimate or hand-type a data value, code or license. Never add a source without a record in `explore/data/sources.json`.
- Say "international aid". Never call it all the money spent on a problem, and never blend the numbers into one score.
- Show units and years everywhere. Do not split a shared aid code by guessing.
- After a data change run `npm run explore:data && npm test`, then read the printed table.
- Nothing goes on the wall without review. Never loosen its rules without adding an attack test.
- Color squares mean theme. The mint-to-blue gradient means action. Nothing moves unless it tells the reader something.
