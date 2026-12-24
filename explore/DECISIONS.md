# Decisions

Newest first. All made on 2026-12-23 during the v1 build.

## Data

1. **Smoky cooking failed the license gate.** World Bank record for `EG.CFT.ACCS.ZS` says CC BY 4.0, but its own source note says CC BY-NC 3.0 IGO. Unclear means no. To bring it back, get written confirmation from the World Bank or WHO.
2. **Malaria failed the data gate.** `SH.MLR.INCD.P3` is per 1,000 people *at risk*, and no openly licensed at-risk population was found. WHO's published case count is listed as CC BY-NC-SA. To bring it back, find an openly licensed count.
3. **Electricity passed.** The spec asked to check it first. The World Bank record says CC BY 4.0 with no conflicting note, and the World Bank produces the data. ESMAP's download page names no license of its own.
4. **School labels look swapped at the publisher.** In `SE.PRM.UNER`, the row coded XN (lower middle income) holds middle income values and XP (middle income) holds lower middle income values. Proof: count divided by rate gives 562 million children for XN in 2019, against a published 544 million for middle income and 313 million for lower middle income. Also XP + XT = XN within 1%. `middleIncomeSchoolCode()` tests this on every build, uses the right row, and keeps working if the publisher fixes it. Worth reporting to data@worldbank.org.
5. **HIV uses `SH.HIV.TOTL`, not `SH.DYN.AIDS.ZS`.** The spec's code has one year for low and middle income countries. The published count of people living with HIV exists for the world only, so HIV is marked "whole world". 21 low and middle income countries, China among them, have no published figure, so adding up countries would undercount.
6. **HIV never says "getting worse".** The share rises partly because treatment keeps people alive. It says "share rising" and the panel explains why.
7. **Hunger uses rate times population.** The published count `SN.ITK.DEFC` stops at 2023 and leaves out countries with no published count.
8. **Water and sanitation add up three income groups.** No low and middle income total is published. Checked against world minus high income: 0.7% and 1.9% apart. The build stops above 5%.
9. **Water dips in 2023.** The upper middle income figure drops from 79.8% to 74.4%, then goes to 78.1%. Left as published and noted on the panel.
10. **Vaccines use surviving infants** (births minus infant deaths), the base WHO and UNICEF use.
11. **Poverty line is $3.00 a day (2021 PPP)**, the World Bank's current definition of `SI.POV.DDAY`. It stands on the shelf.

## Aid mapping (OECD CRS, DSD_CRS@DF_CRS 1.8)

CRS now lives at `sdmx.oecd.org/dcd-public/`, not `/public/`. Query: donor ALLD (official donors), recipient DPGC (developing countries), measure 100 (ODA), flow D (gross disbursements), constant 2024 US dollars.

| Problem | Codes | Why |
|---|---|---|
| Hunger | 311, 43071, 43072, 52010, 72040, 12240 | Spec says food assistance and agriculture. Food security and basic nutrition added because they target hunger directly |
| Water | 14020, 14021, 14030, 14031 | 14020 and 14030 are shared with sanitation |
| Sanitation | 14020, 14022, 14030, 14032 | Same |
| Electricity | 232, 233, 234, 235, 23630, 23631 | Narrower than all of Energy (230). Leaves out policy, gas and heating |
| Tuberculosis | 12263 | Exact match |
| HIV | 13040 | Also covers other sexually transmitted infections |
| Vaccines | 12250 | No vaccine-only code exists. Panel says the real figure is lower |
| School | 112 | Basic education |
| Offline | 220 | Communications |

## Build

12. **Spec gates.** Ace said one shot was fine, so Phases 0 to 3 were built in one run. The Phase 0 gate still had to pass before any 3D code: 10 of 12 passed, 8 needed.
13. **Raw data was read through a browser**, because the build machine could not reach either publisher. Extracts were checked by SHA-256 on both sides, and a test pins those hashes. Values are kept to 8 significant digits. `npm run data:live` does the same download from Node and has not been run yet.
14. **"Look here first" is a glow, not a cutoff.** A hard line would be an invented threshold.
15. **Labels are HTML buttons over the canvas**, so all pillars work by keyboard and text stays sharp.
16. **Income is a seventh theme**, needed for extreme poverty. Theme colors pass a color blindness check for every pair.
17. **Typeface: Archivo**, one family, self-hosted. Easy to swap in `src/main.tsx` and `src/styles.css`.
18. **Analytics are wired but off.** Three events, no cookies. Set `VITE_ANALYTICS_URL` to turn them on. Choosing a service is Ace's call.
19. **Own Firebase project**, `problem-solver-map`, so it shares nothing with the other apps. `site` is named in `firebase.json` because the Firebase MCP deploy tool does not look up the default site and hides the error.
20. **GitHub Actions deploys and refreshes.** Sign-in is keyless (Workload Identity Federation), limited to `main` in this repo, with the Firebase Hosting Admin role only.
21. **A refresh re-reads every World Bank license** and stops on any change, any non-commercial note, or any figure that moves more than 35%. OECD terms are a web page, so a person checks those by hand once a year.

## Version 2 (2026-12-23)

22. **Ace approved** a Firebase database for the shared wall, the mission control look, a guided story, a page per problem and Think Tank missions. v1 stays live until he says to replace it.
23. **No visitor accounts.** Each device gets an anonymous Firebase id. One pick per device per problem.
24. **Every pick waits for review.** The wall is public and the audience includes teens, so nothing shows until the reviewer approves it. An edited pick goes back to review. Contact details are blocked on the page, posting asks for age 13 or older, and authors can delete their picks.
25. **The reviewer page is at `#review`** and needs Google sign-in for one account, named in `firestore.rules`. That sign-in is not switched on yet: Ace decides. Until then, picks can be approved in the Firebase console by changing `status` from `pending` to `shown`.
26. **Security rules were attacked on the real database**: 21 checks, all as expected. The same attacks run in GitHub on every push.
27. **Story text reads its numbers from the data file**, so a refresh cannot leave old numbers in the words. HIV is never used as the example of slow progress (see 6).
28. **Share links are small pages at `/p/<problem>/`** so Skool and social apps show the right title and picture. The pictures carry no numbers, so they never go out of date.
29. **Database location is nam5 (United States).** This cannot be changed later.
30. **Design:** kept Archivo, one blue for actions, and theme colors only for data. The Earth is drawn in code. No looping motion, and motion stops for people who ask for less.

## Joining Pathfinder Engine (24 December 2026)

- The map moved here from its own repo. Pathfinder is the product, and the map is its Explore section.
- One build makes two pages, so each keeps its own styles and the landing page loads the 3D scene only after its words.
- The link from a problem to a brief carries only an id. The text comes from the checked data file, so a link cannot put words in the box.
- The visitor still presses the button. Opening a link never spends an AI request.
- The wall stays in its own Firebase project, because its rules are tested and Pathfinder's accounts are separate.
- Without 3D support the landing page shows Pathfinder's original globe.

## Landing refresh (24 December 2026)

- Page size grows with the screen, by width and height together. The owner's ultrawide monitor showed the old fixed sizes shrinking into the middle.
- Earth uses real coastlines from Natural Earth 1:50m (public domain). Land color, relief and clouds are painted scenery, not data.
- The landing page shows one axis label at a time, so a label cannot cross a pillar.
- Removed sample results such as "3 openings found near you", because no real search produced them.
- "Open source" became "Open-source investigation", which is what the brief builder actually searches.

## Launch upgrade (24 December 2026)

- **Datasets picked from awesome-public-datasets:** Gapminder (country figures for six problems), Our World in Data (CO2) and Natural Earth (country shapes). All allow commercial use with credit or are public domain.
- **Looked at and left out:** HIV by country from Gapminder stops at 2011. Electricity for each person has a producer whose commercial terms we could not confirm. Food supply in calories is not a measure of hunger. No vaccine series was there. Country maps for those four problems need the World Bank's country files.
- **Country figures are the newest since 2019**, with the year shown. "Stands out" means a place in line. It never says what matters most.
- **Independent check:** every country's TB cases added up match the World Bank total used on the 3D map within 1%. The build stops past 5%.
- **Water and sanitation use a different measure by country** ("at least basic") than the 3D map ("safely managed"). Both pages say so.
- **Climate has a page but no pillar**, because we found no honest count of people affected.
- **Briefs are private until shared.** Before, every brief was saved to a database anyone with the link could read, without saying so.
- **AI features are for adults.** Google's Gemini API terms say the service may not be used in apps aimed at, or likely to be used by, people under 18. A tick box is not legal advice. Ace should decide if that is enough.
