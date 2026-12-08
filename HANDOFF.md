# Aquilae 2026–27 — Handoff & Migration Plan

_Written 8 Dec 2026. Keep this file: it is the recovery point if tokens, sessions or chat history are lost._

---

## 0. Five things to know first

1. The live site is **GitHub Pages**, built from `unnnii/aqw`, folder `aquilae-redesign/`.
2. The admin console is **frontend-only**. Everything it stores lives in the browser's `localStorage` under `aquilae.console.db.v1`. Nothing is shared between devices yet.
3. Public **registration forms do not save anywhere real** yet — they are wired to a Supabase project that was never provisioned for this redesign.
4. The plan is to move to a **Debian 13 VPS (1 vCPU / 2 GB / 47 GB)** running **one PocketBase binary** behind Caddy, serving both the static site and the API. No Docker, no Supabase, no Postgres on that box.
5. The GitHub token used during this work was pasted into chat and **must be rotated**. Do not put it in this file or in the repo.

---

## 1. Live URLs

| What | URL |
|---|---|
| Public site | https://unnnii.github.io/aqw/aquilae-redesign/ |
| Registration chooser | https://unnnii.github.io/aqw/aquilae-redesign/register.html |
| Individual entry | https://unnnii.github.io/aqw/aquilae-redesign/register-individual.html |
| Team entry | https://unnnii.github.io/aqw/aquilae-redesign/register-team.html |
| Competitions | https://unnnii.github.io/aqw/aquilae-redesign/competitions.html |
| Rules (37-page PDF linked) | https://unnnii.github.io/aqw/aquilae-redesign/rules.html |
| Schedule (still sports-era) | https://unnnii.github.io/aqw/aquilae-redesign/schedule.html |
| Scoreboard | https://unnnii.github.io/aqw/aquilae-redesign/scoreboard.html |
| Scoring page | https://unnnii.github.io/aqw/aquilae-redesign/scoring.html |
| Admin console | https://unnnii.github.io/aqw/aquilae-redesign/admin.html |

Repo: https://github.com/unnnii/aqw — branch `main`.

Last known state: **`d6cab8a`** — "Turn the console overview into a live operations board". Pages is built for it.

Recent history (newest first):

```
d6cab8a  Turn the console overview into a live operations board
a236d31  Replace the made-up batches with the real college groups
2568568  Show the person behind every submitted form, and load the culturals
9a29b08  Let the console post scores to either scoreboard
cd92f88  Drop the date and venue line from the rules hero
986193b  Drop the extra route card and the rule-book stat row
8e3d9d4  Keep the scoreboard to standings and move scoring to its own page
43e226a  Call the group roster a team and require the captain in it
```

---

## 2. What is already built

### Public site

- Flat indigo design (`#080d29`), gold hairlines, lime action colour. No mono/uppercase "AI generated" treatment.
- Fest dates everywhere read **"23—30 Nov & 16—17 Dec 2026"**; wall dates are 15–17 Dec. Do not change these.
- 23 cultural events, named in `js/config.js` as `window.AQUIL_EVENTS`. Official names containing "Solo" are intentional and must stay:
  - "Swar Aarohan (Solo Eastern Singing)"
  - "Voix en Lumière (Western Solo Singing)"
- The word "solo" in the *registration flow* is banned — individual events are called "Individual event".
- 37-page rulebook PDF is still linked from `rules.html`.
- `gallery.html` and `404.html` exist.

### Registration flow

- `register.html` is a chooser: **Individual event** or **Team event**.
- `register-individual.html` and `register-team.html` are the real forms.
- `register-solo.html` is a stub that forwards to the individual form with `?event=` so old links keep working.
- Team form requires a captain's phone number **and** a participant roster, and the captain must appear in that roster.
- Payloads sent today: `send('batch_entries'|'team_entries', form, {...})` in `js/register.js` → Supabase REST. Shapes: event slug, captain name/roll/class/year, group, phone, `participants[]` or `members[]`.

### Admin console (`admin.html`, `js/admin.js`, `css/admin.css`)

- Tabs: Overview, Entries, Events, Teams, Scores, Users. Tabs hide based on permissions.
- Overview now shows: KPI stats, **site traffic** (7-day bar chart), **latest entries** (last 5 forms, with an "All entries" jump), **login log** (per-browser, last 40). The old onboarding/storage panels are gone.
- Header shows `Aquilae · Console` and only the username (`admin`) — no "A" tile, no "admin · Admin" doubling.
- Entries mirror the real forms: name, roll, class, year, group, phone, partner/team. CSV export includes every answer. "Batch" was removed as a concept.
- Two scoreboards: **Hustle** (10 sports events) and **Aquilae** (all 23 cultural events). Scores carry `board: "hustle" | "aquilae"`; legacy rows default to Hustle.
- Users: roles Admin / Coordinator / Scorer / Desk with per-tab permissions.
- 11 real combined groups are in `GROUPS` in `js/admin.js`.

### Known gaps

- Public scoreboard is still static markup; it does not read console scores.
- Public scoreboard will need **one combined total (Hustle + Aquilae)**.
- `schedule.html` is the only public page still describing the sports-era programme.
- Traffic numbers, latest entries and login log in the console are real *local* data, but seeded samples are used for traffic until analytics exist.

---

## 3. Local reference copies (scratch, not the source of truth)

| Path | Contents |
|---|---|
| `/private/var/folders/cm/5pwv18v14v959wh11ppkft5h0000gn/T/opencode/aqw4/` | up-to-date copy of the public site (`js/config.js`, `register.js`, all HTML) |
| `/private/var/folders/cm/5pwv18v14v959wh11ppkft5h0000gn/T/opencode/aqw-admin/` | up-to-date copy of `admin.html`, `js/admin.js`, `css/admin.css` |
| `/Users/unni/Documents/Default Project/aquilae/` | **stale** Nov 24 clone of the site — do not edit, it is not what is live |

Preview: `python3 -m http.server 8775 --bind 127.0.0.1` from `aqw-admin`, then open `http://127.0.0.1:8775/admin.html`.

Browser state keys:

- `aquilae.console.db.v1` — the whole console database (events, entries, teams, users, scores)
- `aquilae.console.access.v1` — login log
- console session/auth keys are set by the login gate in `js/admin.js`

Demo accounts are seeded in `js/admin.js` (`db.users`) and the master login is hardcoded in the same file — **both go away when real auth lands**. Don't print them in public docs.

---

## 4. Constraints to keep honouring

- All edits go **directly to GitHub** via the Git Data API — no local clone, no `git push` from a working tree.
- Do not run anything on Supabase; it is being replaced.
- Date strings, event names and the 37-page rulebook are fixed content.
- Keep the visual language: flat indigo, gold hairline, lime action, generous type, no dashboard-y chrome.
- The console must stay usable by non-technical coordinators during the fest.

---

## 5. The plan: move to the VPS with PocketBase

### Why PocketBase

| Need | PocketBase |
|---|---|
| Database | SQLite (WAL) — fine for a college fest |
| API | REST at `/api/collections/...` |
| Auth | built-in auth collections + tokens |
| Admin UI | `/_/` for records and schema |
| Static hosting | `pb_public/` served at `/` |
| Backups | built-in + copy off-box |
| RAM | ~100–150 MB |
| Ops | replace one binary |

Self-hosted Supabase was considered and rejected: ~10 containers, 3–4 GB RAM, too much for 1 vCPU / 2 GB.

### Target box

- Debian 13 (`6.12.117+deb13-amd64`), x86_64
- Intel Xeon E5-2690 v4, **1 vCPU**
- **2 GB RAM**, 2 GB swap
- 47 GB usable ext4
- One NIC

### Target architecture

```
Browser
   │ HTTPS
   ▼
Caddy  ── /            → /srv/aquilae/pb_public   (static site)
   │   ── /api/*, /_/* → 127.0.0.1:8090           (PocketBase)
   ▼
PocketBase (systemd, non-root user `aquilae`)
   └── pb_data/data.db (SQLite, 0700, never public)
```

### Repo additions (not yet created)

```
deploy/pocketbase/
  pb_migrations/      collections, indexes, seed of 11 groups + 23 Aquilae + 10 Hustle events
  pb_hooks/           /api/entries validation, login logging, rate limiting
  Caddyfile
  aquilae-pocketbase.service
  README.md
```

### Collections

- `groups` — slug, label, sort
- `events` — slug, label, board (`hustle`/`aquilae`), kind, min/max players, status, venue
- `entries` — event, group, team name, captain name/roll/class/year, phone, submitted at, IP hash
- `entry_members` — entry, name, roll, class, year, is_captain; unique `(event, roll)`
- `scores` — board, event, group, points, note; unique `(board, event, group)`
- `operators` — auth collection with `role` + `permissions`
- `login_logs` — operator, time, IP
- `visits` — path, time, hashed IP (or use Umami)

### API rules

- `events`, `groups`, `scores`: public read, admin write
- `entries`: public **create only** — no public list/view/update/delete (PII)
- `entry_members`, `operators`, `login_logs`, `visits`: admin only
- Admin checks like `@request.auth.role = "Admin"`
- Server-side validation in a hook: event open/closed, squad min/max, group exists, captain in roster, phone format, duplicate roll, honeypot, rate limit

### Frontend changes

| File | Change |
|---|---|
| `js/config.js` | drop `AQUIL_SUPABASE`, optionally fetch catalog from `/api/catalog` |
| `js/register.js` | `POST /api/entries`; payload shape already matches |
| `js/admin.js` | `loadDB()` → API reads; saves → per-record calls; fake gate → `authWithPassword`; login log → collection; traffic series → real endpoint |
| `scoreboard.html` | read scores, show one combined total |
| `schedule.html` | rewrite for the cultural programme |

Keep the in-memory `db` shape so `render*()` functions survive. Do **not** PUT the whole JSON blob on every save — it breaks with two operators and makes CSV/reporting awkward.

### Build order

1. Rotate the GitHub token; provision VPS; static site + HTTPS live.
2. Schema + seed + `/api/entries` + rewire `register.js`.
3. Admin auth + entries list + CSV.
4. Events, scores, users, logs, traffic.
5. Backups, monitoring, load test, cutover.
6. Public scoreboard combined totals; rewrite `schedule.html`.

Don't move the admin until registration works on the VPS — student submissions are the critical path.

---

## 6. VPS setup (Debian 13, copy-paste)

```bash
# as root
apt update && apt full-upgrade -y
apt install -y curl unzip ca-certificates ufw sqlite3 restic
timedatectl set-timezone Asia/Kolkata

adduser --disabled-password --gecos "" aquilae
usermod -aG sudo aquilae
mkdir -p /srv/aquilae
chown -R aquilae:aquilae /srv/aquilae

ufw allow OpenSSH && ufw allow 80/tcp && ufw allow 443/tcp && ufw enable

printf 'vm.swappiness=10\n' > /etc/sysctl.d/99-aquilae.conf
sysctl --system

mkdir -p /etc/systemd/journald.conf.d
printf '[Journal]\nSystemMaxUse=200M\n' > /etc/systemd/journald.conf.d/aquilae.conf
systemctl restart systemd-journald

apt install -y unattended-upgrades
```

SSH: add the deploy key to `/home/aquilae/.ssh/authorized_keys` (mode 600), then set `PermitRootLogin no`, `PasswordAuthentication no`, restart ssh.

Deploy key already generated on the Mac:

- private: `~/.ssh/aquilae_deploy`
- public: `ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIJNt4pX3zaSfZexm74mIXS5TQAA3oYb+R8Nq3oq0HzF2 aquilae-deploy`
- fingerprint: `SHA256:+O1MVbsLEjt80Ji4V0cQ8H51EhB3mSUHFpueXMz+XHU`

Caddy (official repo), then PocketBase:

```bash
cd /srv/aquilae
curl -LO https://github.com/pocketbase/pocketbase/releases/download/vX.Y.Z/pocketbase_X.Y.Z_linux_amd64.zip
unzip pocketbase_*_linux_amd64.zip && chmod +x pocketbase
chown aquilae:aquilae pocketbase

sudo -u aquilae ./pocketbase serve --http=127.0.0.1:8090   # create superuser, then stop
```

`/etc/systemd/system/aquilae-pocketbase.service`:

```ini
[Unit]
Description=Aquilae PocketBase
After=network.target

[Service]
User=aquilae
Group=aquilae
WorkingDirectory=/srv/aquilae
ExecStart=/srv/aquilae/pocketbase serve --http=127.0.0.1:8090
Restart=always
RestartSec=3
LimitNOFILE=4096

[Install]
WantedBy=multi-user.target
```

```bash
systemctl daemon-reload && systemctl enable --now aquilae-pocketbase
```

`/etc/caddy/Caddyfile`:

```caddy
aquilae.yourdomain.com {
  root * /srv/aquilae/pb_public
  handle /api/* {
    reverse_proxy 127.0.0.1:8090
  }
  handle /_/* {
    reverse_proxy 127.0.0.1:8090
  }
  file_server
  encode gzip zstd
  header {
    X-Content-Type-Options nosniff
    Referrer-Policy strict-origin-when-cross-origin
  }
}
```

Point the DNS A record at the VPS before reloading Caddy so the certificate can issue.

### Backups

PocketBase's built-in backup writes to `pb_data/backups`. Copy that off-box nightly with `restic` (Backblaze/S3/another host). Keep 7 daily + 4 weekly. **Never** copy `data.db` while PocketBase is running. Test a restore once before the fest.

---

## 7. Security checklist

- [ ] Revoke the GitHub PAT that was pasted in chat; issue a fine-grained replacement (single repo, contents write) or a deploy key.
- [ ] VPS: no root SSH, no password auth, allow 22/80/443 only.
- [ ] PocketBase superuser password strong; restrict `/_/` by IP or Caddy basic-auth if possible.
- [ ] `pb_data` at `0700`, owned by `aquilae`.
- [ ] Never ship a service-role/admin key to the browser.
- [ ] Registration rate-limited; honeypot kept; duplicate roll blocked in DB.
- [ ] Entry PII (names, roll numbers, phones) never public-readable via the API.
- [ ] CSP on the console page; no third-party scripts there.
- [ ] Nightly off-box backups, one restore tested.

---

## 8. Open questions

1. **Group field in the console entry editor** — should it be a dropdown of the 11 official groups instead of free text?
2. **Domain** for the VPS (or use `<IP>.sslip.io` for testing).
3. **SSH user** and whether sudo is passwordless for the setup window.
4. **Analytics** — Umami/Plausible, or a `visits` collection fed by a beacon?
5. Still to build: combined public scoreboard, cultural `schedule.html`.

---

## 9. If everything is lost

1. Clone `https://github.com/unnnii/aqw`, look in `aquilae-redesign/`.
2. Read `js/config.js` (events + Supabase placeholder) and `js/admin.js` (data model, seed, permissions).
3. This file's §2 is the feature list; §5–6 is the migration plan.
4. The VPS holds nothing irreplaceable until PocketBase is live — after that, the backups are what matter.
