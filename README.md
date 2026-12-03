# Aquilae 2026

**The campus's biggest intra-college sport fest.** Sacred Heart College · 23–30 November & 16–17 December 2026 · eleven groups, ten entry routes, one campus.

[Live site](https://unnnii.github.io/aqw/) · [Competitions](https://unnnii.github.io/aqw/aquilae-redesign/competitions.html) · [Schedule](https://unnnii.github.io/aqw/aquilae-redesign/schedule.html) · [Scoreboard](https://unnnii.github.io/aqw/aquilae-redesign/scoreboard.html) · [Register](https://unnnii.github.io/aqw/aquilae-redesign/register.html)

![Site](https://img.shields.io/badge/site-live-9ccb3b?style=flat-square) ![Stack](https://img.shields.io/badge/stack-HTML%20%C2%B7%20CSS%20%C2%B7%20JS-080d29?style=flat-square) ![Build](https://img.shields.io/badge/build-none-fff4da?style=flat-square)

## The short version

Aquilae is the annual intra-college sports fest at Sacred Heart College. This repo is the public face of the 2026 edition: a static, no-build, mobile-first site, plus an operator console the organising team uses to manage events, entries, squads, users and scores.

The root `index.html` is a redirect into `aquilae-redesign/`, which holds the actual site. Everything is plain HTML, CSS and vanilla JavaScript — no framework, no bundler, no package install.

## Quick facts

| | |
|---|---|
| **Edition** | Aquilae 2026 |
| **Dates** | 23–30 November and 16–17 December 2026 |
| **Venue** | Sacred Heart College, East Campus |
| **Groups** | 11 |
| **Events** | 10 across individual, doubles, team and spot-entry routes |
| **Stack** | HTML, CSS, vanilla JS |
| **Build step** | None — open and serve |
| **Backend** | Supabase (`batch_entries`, `team_entries`) via a public insert-only key |
| **Hosting** | GitHub Pages, `main` branch, repo root |

## Pages

| Path | Page | What it does |
|---|---|---|
| `index.html` | Redirect | Sends visitors to `aquilae-redesign/index.html` |
| `aquilae-redesign/index.html` | Home | Hero aftermovie, top of the table, dates, event cards, register CTA |
| `aquilae-redesign/competitions.html` | Competitions | The 23-event cultural board: formats, entry routes and open/spot status |
| `aquilae-redesign/schedule.html` | Schedule | Day-by-day fixtures for the seven listed dates, plus reporting rules |
| `aquilae-redesign/rules.html` | Rules | General instructions and per-event rules |
| `aquilae-redesign/scoreboard.html` | Scoreboard | Group standings and the points-per-placing table |
| `aquilae-redesign/gallery.html` | Gallery (hidden) | 2025–26 aftermovie poster and eight reserved frames. Unlinked and `noindex` for now |
| `aquilae-redesign/register.html` | Register | The one entry form: event, captain details and one row per participant |
| `aquilae-redesign/register-team.html` | Redirect | Sends old team-entry links to `register.html` |
| `aquilae-redesign/admin.html` | Console | Operator console: overview, events, entries, scores, teams, users, system. `noindex`, not linked from the public nav |
| `aquilae-redesign/404.html` | 404 | Not-found page in the same visual language |

## Upcoming changes

This is the next pass on the site, ordered by what blocks launch. Each item is drawn from a placeholder or gap that is currently shipped in the code.

### 1. Harden registration

The one form now posts to Supabase with the public insert-only key, and shows a confirmation or an error inline. Solo events go to `batch_entries`; group events go to `team_entries`.

- Add an entry reference or receipt to the confirmation panel, not just a summary line.
- Confirm server-side constraints cover duplicate roll numbers, event capacity and open/closed status.
- Keep the no-JS fallback and the two forms in step as events change.

**Touches:** `aquilae-redesign/register.html`, `aquilae-redesign/register-team.html`, `aquilae-redesign/js/register.js`.

### 2. Replace the console's browser gate with real auth

The current sign-in is stored in `localStorage`, so it keeps casual visitors out but is not security. The console says as much.

- Move operators to server sessions with hashed passwords and a sign-out that invalidates the session.
- Enforce the existing roles (Admin, Coordinator, Scorer, Desk) and permissions on the server, not just by hiding UI.
- Keep a `?demo=1` local mode so the console can still be previewed without a backend.
- Remove the plaintext credentials from browser storage.

**Touches:** `aquilae-redesign/admin.html`, `aquilae-redesign/js/admin.js`, new API routes.

### 3. Make the scoreboard live

The public standings and the home-page top four are hand-written tables stamped "27 Nov, 05:31 am". The console already models results, but the two are not connected.

- Make the console the single writer: results in, standings out.
- Compute group totals and shared ranks from placements using the published points table (Chess 50/30/20, Carroms 75/50/30, Badminton and Football 150/100/75, Basketball 100/75/50, and the participation/no-show adjustments).
- Publish a snapshot the public pages can read, with a real "updated" timestamp and a last-known-good fallback if the API is down.
- Replace the duplicated standings markup on the home page and scoreboard page.

**Touches:** `aquilae-redesign/scoreboard.html`, `aquilae-redesign/index.html`, `aquilae-redesign/js/admin.js`, new API route.

### 4. Fill the gallery

The album ships with one poster and eight empty 4:3 frames.

- Drop in the 2026 stills, compressed and correctly sized.
- Add captions and meaningful alt text to every frame.
- Add lazy loading and a lightweight lightbox; keep the grid usable without JavaScript.

**Touches:** `aquilae-redesign/gallery.html`, `aquilae-redesign/img/`, `aquilae-redesign/css/style.css`.

### 5. Publish the December fixtures

16 and 17 December are currently "TBA" on the home page and the schedule.

- Add the December fixtures, venues and start times.
- Keep the home-page date strip and the schedule page in sync.
- Add a countdown or "next up" state if the dates are fixed.

**Touches:** `aquilae-redesign/schedule.html`, `aquilae-redesign/index.html`.

### 6. Add the real organiser contact

The schedule page carries a deliberate placeholder: "Add the organiser contact details here before publishing."

- Replace it with a name, desk location and phone/email that someone will actually answer.
- Add the same contact to the footer or rules page so it is never more than one click away.

**Touches:** `aquilae-redesign/schedule.html`, shared footer markup.

### 7. Unify the event list

The event catalogue lives twice: `js/config.js` (`window.AQUIL_EVENTS`) and `seedDB()` in `js/admin.js`. Names, routes and statuses can drift.

- Move the catalogue to one JSON file or an API endpoint.
- Let the console edit that source, and have the public board and registration form read from it.
- Remove the seed duplication and keep status changes (live/open/closed) authoritative.

**Touches:** `aquilae-redesign/js/config.js`, `aquilae-redesign/js/admin.js`, `aquilae-redesign/js/register.js`.

### 8. Polish and deployment pass

- Add Open Graph and Twitter meta plus a share image for every page.
- Add `robots.txt` and a sitemap; confirm the console stays out of search.
- Bump the `?v=` cache-busting strings per release.
- Run a Lighthouse and keyboard/screen-reader pass; verify reduced-motion and no-JS behaviour.
- Decide on a custom domain and enforce HTTPS.

**Touches:** every page head, repo root, GitHub Pages settings.

## Recently shipped

- **3 Dec 2026** — Console accounts: each user signs in with their own password and sees only the tabs their permissions allow; the Scorer role is scores-only.
- **3 Dec 2026** — Overlay menu eased up: the hero reel and the blurred header hold still while it is open, and the fade rides the compositor.
- **3 Dec 2026** — Competitions board moves to the 23-event cultural programme; registration is now one adaptive form for solo and group entries.
- **3 Dec 2026** — Registration goes live: batch and team forms post to Supabase; gallery unlinked and `noindex` for now.

- **30 Nov 2026** — Content pass: new dates, scoreboard moved up top, competition board in registration, gallery page, footer credit.
- **30 Nov 2026** — Full-bleed hero film with the AQUILAE 2026 veil and a persistent Register bar.
- **30 Nov 2026** — Compact phone header buttons and a phone wordmark on the header bar.
- **29 Nov 2026** — 2025–26 aftermovie added to the home hero stage.
- **29 Nov 2026** — Signup rebuilt as one short form; console scores, entries and standings share one source of truth.
- **29 Nov 2026** — Sign-in gate and scores board added to the console.

## Project structure

```
.
├── index.html                  # redirect into the site
├── README.md
└── aquilae-redesign/
    ├── index.html              # home
    ├── competitions.html
    ├── schedule.html
    ├── rules.html
    ├── scoreboard.html
    ├── gallery.html
    ├── register.html
    ├── register-team.html
    ├── admin.html              # operator console (noindex)
    ├── 404.html
    ├── css/
    │   ├── style.css           # shared design system and public pages
    │   └── admin.css           # console / HUD skin
    ├── js/
    │   ├── config.js           # Supabase config, events, groups, courses
    │   ├── site.js             # menu, boot intro, ticker, reveals
    │   ├── register.js         # batch and team forms, Supabase POST
    │   └── admin.js            # console data model and editors
    ├── img/
    │   └── menu-contour.svg
    └── video/
        ├── aftermovie-2025-26.mp4
        └── aftermovie-2025-26.jpg
```

## Run it locally

Serve the folder over HTTP so the module script and video behave like production:

```powershell
cd aquilae-redesign
python -m http.server 8080
```

Then open <http://localhost:8080>. The root redirect also works if you serve the repo root instead.

There is no install, build or test step. Edit the file, refresh the browser.

## How the site works

- **No framework, no dependencies.** Fonts are the only third-party request (Albert Sans and JetBrains Mono via Google Fonts). All behaviour is hand-written ES5-style JavaScript.
- **`js/site.js`** handles the full-screen menu (focus trap, Escape, inert), the one-per-session boot intro, the sticky header state, the marquee strips and the additive scroll reveals. It exits cleanly if elements are missing.
- **`js/config.js`** holds the Supabase connection, the 23-event catalogue, groups, courses and years read by the entry form. Closed and spot-entry events are filtered out of its menu.
- **`js/register.js`** builds the participant rows, adapts the one form for solo or group events, validates it and posts entries to `batch_entries` or `team_entries` with the public insert-only key. It never reads from the database.
- **`js/admin.js`** seeds and persists the console database, renders every tab, computes standings, and exports entries as CSV. It signs operators in against the owner account or a Users-tab record, and hides the tabs a limited account cannot use. It is intentionally local-only for now.
- **`css/style.css`** and `css/admin.css` carry the design system. Motion respects `prefers-reduced-motion`, the intro can be skipped, and content stays readable if JavaScript fails.

## Data and storage (current model)

| Key | Storage | Holds |
|---|---|---|
| `aquilae.console.db.v1` | `localStorage` | Events, entries, teams, users (with sign-in passwords) and scores |
| `aquilae.console.auth.v1` | `localStorage` | Owner console username and password |
| `aquilae.console.session` | `sessionStorage` | Signed-in operator and the permissions it carries |
| `aquilae.boot` | `sessionStorage` | Skips the intro once per session |

> **Important:** everything in the console is per-browser and unencrypted. Clearing site data resets it to the seed data. This is a working model, not production auth or storage — the console items above are what change that.

Registration is the exception: entries go straight to the shared Supabase project. Row level security allows `INSERT` for the `anon` role only, so the browser can submit an entry but cannot read, edit or list anything.

## Editing content

| What | Where |
|---|---|
| Events, routes, statuses | `js/config.js` for the forms; `seedDB()` in `js/admin.js` for the console (until unified) |
| Dates and venues | `competitions.html`, `schedule.html`, `index.html` |
| Standings and points | `scoreboard.html` and the home top-four table |
| Rules | `rules.html` |
| Gallery frames | `gallery.html` and `img/` |
| Console defaults | `seedDB()` in `js/admin.js` |

After editing CSS or JS, bump the `?v=` query string on the affected pages so Pages serves the new file.

## Design notes

- **Palette:** midnight `#080d29`, cream `#fff4da`, volt `#9ccb3b`.
- **Type:** Albert Sans for display and body, JetBrains Mono for labels, metadata and console readouts.
- **Feel:** full-bleed film, oversized display type, marquee separator strips, HUD-style console, generous mobile layouts.
- **Accessibility:** skip link, focus-trapped menu, visible focus states, reduced-motion fallback, no-JS navigation and readable content.

## Credits

Built and maintained by **unni**. Footer credit: *made with immaculate swag by unni for SHC.*

## License

No license file is included yet. The code and content are © 2026 Aquilae / Sacred Heart College. Add a license before reusing or redistributing.
