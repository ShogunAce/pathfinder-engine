# Launch checklist

Work through this in order. Steps marked **you** need the owner's accounts.

## Before
1. **You:** use a Gemini key from a project with billing on. On free keys, Google may use what visitors type to improve its products and people may read it. https://ai.google.dev/gemini-api/terms
2. **You:** read the Gemini age rule in the same terms (18 and over). The site asks for age before the AI. If you want teens to use the AI part, choose a different AI provider first.
3. **You:** set a budget alert in Google Cloud Billing. The built-in limits (8 briefs an hour each, 300 a day in total) are counted per running copy of the server and restart with it.
4. **You:** Cloud Run, set maximum instances to 2 or 3. That caps both cost and point 3.
5. **You:** in Google Cloud, APIs and Services, Credentials: limit each Firebase browser key to this site's address and to the Firebase APIs only. The keys are public by design, so this stops others using them. Check that the browser key cannot call the Gemini API.
6. **You:** Firebase console, Authentication, Settings, Authorized domains: add the live address in both projects.
7. Deploy the new `firestore.rules` to the `pathfinder-engine` project, into its named database (see `firebase-applet-config.json`), not `(default)`. They work with the old site and the new one, so do this first. Never deploy them to `problem-solver-map`.

## Go live
8. Merge the branch into `main`. If Cloud Build does not start: `gcloud run deploy pathfinder-engine --source . --region us-west1 --allow-unauthenticated`

## In the first ten minutes
9. Open `/api/health`. It should say `"ai": true`.
10. Open `/server.cjs`. It should say Not found.
11. On a phone: join a project, choose a country, write one brief, share it, open the link in a private window.
12. Sign in, check the brief is in My Journey, then delete it.
13. Post one pick on the wall and approve it.
14. In Cloud Run logs, look for lines with `"event":"brief"`. `ok:false` lines give the reason.

## If something is wrong
Cloud Run, Revisions, send all traffic to the previous one. It takes seconds and loses no data.

## Every month
- `npm run explore:data:live` and `npm run explore:places:live`, then `npm test` and read the tables.
- Open the links in `explore/data/projects.json` that have no live progress, and update `checked`.
- Check https://ai.google.dev/gemini-api/docs/deprecations. Models can be changed with `GEMINI_MODELS`, without a code change.
- `npm audit --omit=dev`
