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
- `test/outbox.test.js` — background saving: instant next screen, "Saving…" pill, leave warning, resend after a reload or lost signal
- `apps-script/Dashboard.gs`, `DashboardPage.html`, `DashLogic.html` — completion dashboard (Stage 8); `test/dashboard.test.js`
- `scripts/secret-scan.js`, `scripts/install-hooks.sh`

## Apps Script setup (one time)
1. In the spreadsheet: Extensions → Apps Script. Copy in `Roster.gs`, `Api.gs`, and `appsscript.json` (Project Settings → show manifest).
2. Project Settings → Script Properties: `SITE_BASE` = `https://superpickle83.github.io/bus-training/` (switch to `https://training.deerkilldaycamp.com/` only once DNS works, then run **Training → Rebuild all links for the current address**).
3. Deploy → New deployment → Web app → Execute as **me**, access **Anyone**. Paste the `/exec` URL into `config.js` (`TRAIN_API`).
4. **Updating later:** Deploy → Manage deployments → edit THAT deployment → Version: New version. Never "New deployment" (it creates a different URL and orphans the site).
5. Reload the spreadsheet; use the **Training** menu.

## Who takes each section (Sections tab)
The spreadsheet's **Sections** tab has one row per training section with a dropdown: **All bus counselors** or **New staff only**.
A "New staff only" section is left out of a returning counselor's list, required count, certificate and dashboard numbers.
New staff (StaffYears 1 or blank) always get everything. Changes apply the next time someone opens the training; saved progress is
never deleted. A blank choice, a missing row or a missing tab means everyone takes it.
- First time: paste the new `Roster.gs`, `Api.gs`, `Dashboard.gs` and `DashLogic.html`, then edit BOTH deployments → New version.
- When a section is added to `modules.js`, add it to `TRAIN_SECTIONS` in `Roster.gs` too (`test/sections.test.js` checks), then run
  **Training → Set up or update the Sections tab**. Existing choices are kept.
- Preview: `?preview=0&path=returning&newonly=p2-login,p1-travel`.

## Custom domain (not yet)
Do not add a `CNAME` file or set the custom domain in Pages settings until `training.deerkilldaycamp.com` resolves to GitHub.

## Preview links (sample data, nothing saved)
- New counselor, just starting: `?preview=0&path=new` · halfway: `?preview=mid&path=new` · finished (survey prompt): `?preview=full&path=new`
- Returning counselor: add `&path=returning`
- Two-week check-in: `checkin.html?preview`

## Apps Script update needed after the Dec 2026 survey change
`Api.gs` gained `survey` and `checkin` actions. Paste the new `Api.gs` into the Apps Script project, then
Deploy → Manage deployments → edit the existing deployment → Version: New version. (Not a new deployment.)

## Completion dashboard (Stage 8)
A private page for directors, served by the same Apps Script project but from a SECOND deployment.
No staff data is in this repo or on the public site; the page reads it from the spreadsheet when a director opens it.
1. Copy `Dashboard.gs`, `DashboardPage.html`, `DashLogic.html` and the updated `Api.gs` into the Apps Script project. Name them `Dashboard`, `DashboardPage`, `DashLogic` (no extensions; the two `.html` files via + → HTML). Apps Script refuses two files with the same name, even a script and a page.
2. Script Properties: `DASHBOARD_EMAILS` = the camp Google accounts allowed in, comma-separated. Anyone else, including other camp accounts, is refused.
3. Update the API deployment as usual (edit it → New version) so `Api.gs` stays in step.
4. Deploy → **New deployment** → Web app → Execute as **me**, access **Anyone within deerkilldaycamp.com**. This one IS a new deployment: it gets its own URL.
5. Open `<that /exec URL>?view=dashboard` and bookmark it. Opening `?view=dashboard` on the public API URL is refused (nobody is signed in there).
6. **Updating later:** edit BOTH deployments → New version.

What it shows: finished / in progress / not started / inactive 7+ days, new vs returning, a sortable table (oldest activity first),
by-bus view, a person panel (each module's steps, missed questions, visit history), the names to nudge, and a Feedback tab with CSV exports.
Feedback stays anonymous: ratings and survey answers are shown without dates or times, and a survey carries a name only when the person said yes to a follow-up.

## Saving progress (Dec 2026)
Progress shows on the phone immediately; saves go into an outbox in the phone's storage and are sent to the API in order in the
background. A small pill says "Saving…" / "✓ Progress saved", or "Not saved yet" when there's no signal (it keeps retrying).
Leaving the page with something unsent triggers the browser's own "Leave site?" warning, and anything unsent is sent the next
time the training opens on that phone (iPhones often close tabs without asking, so that resend is the real safety net).

## Practice stats, fresh versions (Dec 11, 2026)
- **Practice stats:** every finished practice task saves wrong tries, hint opened, restarts and time (`practice` action in `Api.gs`,
  one `T_Events` row each). The dashboard's **Practice** tab lists tasks hardest first; each person's panel lists practice that took
  extra tries. Paste the new `Api.gs`, `Dashboard.gs`, `DashLogic.html` and `DashboardPage.html` into Apps Script, then edit BOTH
  deployments → New version. Until then the site still works; practice stats are simply dropped (the API answers `unknown_action`).
- **Fresh versions on phones:** GitHub Pages lets phones keep files ~10 minutes. `index.html` checks `version.json` on every open and
  refreshes once if a newer version is live. Run `bash scripts/install-hooks.sh` once: the pre-commit hook then runs
  `scripts/bump-version.js` on every commit that changes the site, so you never bump by hand.
- **Practice app:** `practice/app/` loads unedited copies of the Bus Comms counselor app (`bus/`) and Share My Location (`gps/`); see
  each `SOURCE.md`. When either real app changes (freeze: April 1), copy the new files in and update the hashes there.
- **Preview straight to practice:** `?preview=0&path=new&jump=do#/m/p2-games`.
- **Tests:** `node test/<name>.test.js` with `PLAYWRIGHT_PATH` set — content, practice-app, player (picks a browser that plays MP4),
  logic, home.layout, outbox, dashboard, version.
