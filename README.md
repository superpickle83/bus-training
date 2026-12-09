# Bus Counselor Training (Deerkill Day Camp)

Static site (GitHub Pages) + Google Apps Script API bound to the `BusCounselorTraining` spreadsheet.
Separate from Bus Comms: never calls `buses.deerkilldaycamp.com`, Twilio, or any live endpoint.
**This repo is public — no staff emails, phone numbers, keys or tokens, ever.** `scripts/secret-scan.js` runs as a pre-push hook.

## Layout
- `index.html`, `config.js` — site shell (all URLs relative: works at `/bus-training/` and at a subdomain root)
- `apps-script/` — `Roster.gs` (Stage 1: links + "Training" menu), `Api.gs` (Stage 2: sign-in), `appsscript.json`
- `content.js` (pilot module) + `content2.js` (every other module) — check questions, Part 1 reading cards built from the four slide decks (a `note` = 2027 correction), and the Arrivals practice drills
- `videos/<module>.script.json` — draft narration scripts; the player shows them in place of a video that isn't rendered yet (preview mode can mark it watched to try the rest of the module)
- `checkin.html` — two-week check-in (no sign-in, anonymous); text its link around week 2 of camp
- `test/logic.test.js` — offline tests for the Apps Script logic (`node test/logic.test.js`)
- `test/content.test.js` — content checks + browser flows: cards, checks, drills, script placeholder, survey, check-in
- `scripts/secret-scan.js`, `scripts/install-hooks.sh`

## Apps Script setup (one time)
1. In the spreadsheet: Extensions → Apps Script. Copy in `Roster.gs`, `Api.gs`, and `appsscript.json` (Project Settings → show manifest).
2. Project Settings → Script Properties: `SITE_BASE` = `https://superpickle83.github.io/bus-training/` (switch to `https://training.deerkilldaycamp.com/` only once DNS works, then run **Training → Rebuild all links for the current address**).
3. Deploy → New deployment → Web app → Execute as **me**, access **Anyone**. Paste the `/exec` URL into `config.js` (`TRAIN_API`).
4. **Updating later:** Deploy → Manage deployments → edit THAT deployment → Version: New version. Never "New deployment" (it creates a different URL and orphans the site).
5. Reload the spreadsheet; use the **Training** menu.

## Custom domain (not yet)
Do not add a `CNAME` file or set the custom domain in Pages settings until `training.deerkilldaycamp.com` resolves to GitHub.

## Preview links (sample data, nothing saved)
- New counselor, just starting: `?preview=0&path=new` · halfway: `?preview=mid&path=new` · finished (survey prompt): `?preview=full&path=new`
- Returning counselor: add `&path=returning`
- Two-week check-in: `checkin.html?preview`

## Apps Script update needed after the Dec 2026 survey change
`Api.gs` gained `survey` and `checkin` actions. Paste the new `Api.gs` into the Apps Script project, then
Deploy → Manage deployments → edit the existing deployment → Version: New version. (Not a new deployment.)
