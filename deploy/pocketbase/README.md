# Aquilae on one PocketBase binary

This directory is everything the Debian box needs: schema migrations, hooks,
the Caddy site, the systemd unit and two scripts. The public site stays in
`aquilae-redesign/`; this is only the server side.

Target shape:

```
Browser ──HTTPS──> Caddy ──/────────> /srv/aquilae/pb_public   (static site)
                       ──/api/*────> 127.0.0.1:8090          (PocketBase)
                       ──/_/*──────> 127.0.0.1:8090          (dashboard)
                                   └── pb_data/data.db (SQLite, 0700)
```

No Docker, no Postgres, no Supabase.

## 1. Before you run anything

1. **DNS first, if you have a domain.** Point an `A` record at the VPS. Caddy
   cannot issue a public certificate until the name resolves to the box.
   Without a domain the script falls back to the box's own IP and Caddy's
   internal CA.
2. Debian 13, root SSH access, nothing else listening on 80/443.
3. The repo must be publicly readable, because the box pulls the tarball with
   plain `curl`. If it goes private, add a token to `bootstrap.sh`.

## 2. One-shot setup

```bash
# on the VPS, as root
sudo DOMAIN=aquilae.example.com bash bootstrap.sh
```

No domain yet? Run it bare. It serves the box on its own LAN address over
plain HTTP and, if Tailscale is up, adds real HTTPS on the tailnet name
(`https://<host>.<tailnet>.ts.net`) through `tailscale serve`:

```bash
sudo bash bootstrap.sh
# or pick a mode explicitly
sudo TLS_MODE=lan DOMAIN=172.16.20.184 bash bootstrap.sh   # LAN HTTP + Tailscale HTTPS
sudo TLS_MODE=off DOMAIN=172.16.20.184 bash bootstrap.sh   # LAN HTTP only
sudo TLS_MODE=internal DOMAIN=172.16.20.184 bash bootstrap.sh  # self-signed HTTPS
```

Optional, if you do not want a generated superuser password:

```bash
sudo DOMAIN=aquilae.example.com \
     PB_ADMIN_EMAIL=you@example.com \
     PB_ADMIN_PASSWORD='a long passphrase' \
     bash bootstrap.sh
```

The script is idempotent. It:

- installs Caddy, `ufw`, `sqlite3`, `restic`, `rsync`
- creates the `aquilae` user, `/srv/aquilae/{pb_public,pb_data,pb_migrations,pb_hooks}`
- adds 2 GB swap, caps journald at 200 MB, sets `Asia/Kolkata`
- allows 22/80/443 only
- downloads PocketBase `0.40.6` (override with `PB_VERSION`)
- copies the static site into `pb_public/`
- copies migrations/hooks, installs the systemd unit
- writes and validates the Caddyfile
- points `tailscale serve` at the loopback listener when Tailscale is present
- creates the superuser and runs the migrations
- starts both services and checks `/api/health`

At the end it prints the dashboard URL and the superuser password (also saved
to `/root/aquilae-admin-credentials.txt`, mode 0600 — move it to a password
manager and delete it).

After the certificate issues, open `https://DOMAIN/_/` and create your operator
accounts under the `operators` collection. The first one should have role
`Admin`.

## 3. Collections

| Collection | Type | Public read | Public create | Write |
|---|---|---|---|---|
| `groups` | base | yes | no | superuser |
| `events` | base | yes | no | superuser |
| `scores` | base | yes | no | Admin / Scorer |
| `entries` | base | **no** | **no** | `POST /api/entries` only |
| `entry_members` | base | **no** | **no** | `POST /api/entries` only |
| `operators` | auth | no | no | Admin |
| `login_logs` | base | no | no | auth hook |
| `visits` | base | no | yes (beacon) | hook |

`null` rules mean "superuser only". That is deliberate on `entries` and
`entry_members`: names, roll numbers and phones are never readable through the
record API, even with the anon key. The only writer is the hook, and it runs as
the app.

The seed is 11 groups, 23 Aquilae events and 10 Hustle events. It asserts the
counts, so a half-finished edit aborts the migration instead of shipping a
partial board.

## 4. The registration endpoint

`POST /api/entries` accepts the exact payloads the current forms already send.

Individual:

```json
{
  "event": "spell-bee",
  "captain": "Adhil Rahman",
  "captain_roll": "21BCA045",
  "captain_class": "BCA",
  "captain_year": 2,
  "batch_group": "bca-msc-ai",
  "phone": "9847011223",
  "participants": [{ "name": "Adhil Rahman", "year": 2, "roll": "21BCA045" }]
}
```

Team:

```json
{
  "event": "popzilla",
  "team": "Quiz Machine",
  "captain": "Niya Thomas",
  "captain_roll": "22BCOM024",
  "captain_class": "B.Com CA",
  "captain_year": 1,
  "team_group": "bcom-ca-msw",
  "phone": "9847033445",
  "members": [
    { "name": "Niya Thomas", "course": "bcom-ca-msw", "year": 1, "roll": "22BCOM024" },
    { "name": "Joel Varghese", "course": "bcom-ca-msw", "year": 1, "roll": "22BCOM031" }
  ]
}
```

The hook rejects, in order:

- unknown event, or event not `open`
- unknown group
- phone outside 7–15 digits
- missing captain name/roll
- missing name/roll/year on anyone, or missing course on a team
- a duplicate roll inside one payload (case-insensitive; rolls are stored upper-case)
- a roll that already exists for that event (`unique(event, roll)`)
- team size below `min_players` or above `max_players` (when `max_players > 0`)
- a captain who is not in the squad
- more than 8 attempts per minute per IP
- a non-empty `_gotcha` honeypot (returns fake success, writes nothing)

Everything is written in one transaction, so a rejected member rolls back the
whole entry.

Try it from the box:

```bash
curl -sS https://DOMAIN/api/entries \
  -H 'Content-Type: application/json' \
  -d '{"event":"spell-bee","captain":"Test Person","captain_roll":"21BCA999",
       "captain_class":"BCA","captain_year":2,"batch_group":"bca-msc-ai",
       "phone":"9847000000","participants":[{"name":"Test Person","year":2,"roll":"21BCA999"}]}'
```

Expected: `{"ok":true,"id":"..."}`. Repeat it and you should get the duplicate
roll message.

## 5. Wiring the public forms

`js/register.js` now checks `window.AQUIL_ENTRIES_ENDPOINT`:

- empty (default) → the old Supabase path
- `/api/entries` → the PocketBase hook

At cutover, set it in `aquilae-redesign/js/config.js` and deploy the site. Do
that only after the endpoint answers, so the forms never point at a dead route.

## 6. Updating the box

```bash
sudo aquilae-deploy site     # pull main, replace pb_public, no restart
sudo aquilae-deploy server   # pull main, copy migrations + hooks, restart
sudo aquilae-deploy all
```

Do **not** change collections in the production dashboard. Auto-migrate will
write a migration on the box that is not in the repo, and the next deploy will
drift. Change the repo, deploy, then let the migration run. Records are fine to
edit in the dashboard.

## 7. Backups

PocketBase's own backup (dashboard → Settings → Backups) writes a consistent
snapshot into `pb_data/backups/`. Copy that directory off-box with restic; do
**not** copy `data.db` while the service is running.

```bash
export RESTIC_REPOSITORY=s3:...
export RESTIC_PASSWORD=...
restic init
restic backup /srv/aquilae/pb_data/backups
```

Cron it nightly, keep 7 daily + 4 weekly, and restore one backup on a throwaway
directory before the fest.

## 8. Security status

- [x] `/api` only on loopback, Caddy owns port 80 (and 443 behind Tailscale)
- [x] `pb_data` 0700, service user `aquilae`
- [x] no public read on entry PII
- [x] entry writes only through a validated hook
- [x] registration rate-limited per IP
- [x] security headers on the site
- [x] systemd hardening (`ProtectSystem`, `NoNewPrivileges`, `PrivateTmp`)
- [ ] HTTPS on the LAN address (Tailscale name is HTTPS; LAN is plain HTTP)
- [ ] dashboard IP allowlist (Tailscale-only access is the current answer)
- [ ] root SSH off after your key is installed (`PermitRootLogin no`,
      `PasswordAuthentication no`)
- [ ] nightly off-box backup, one restore tested

## 9. Not done yet

- `js/admin.js` still reads and writes `localStorage`. It must move to the API
  before two operators can work at once.
- `scoreboard.html` is still static markup; it needs to read `scores` and show a
  combined Hustle + Aquilae total.
- `schedule.html` still describes the sports programme.
- The visit beacon is not wired into the public pages yet; the `visits`
  collection is ready for it.

## 10. Troubleshooting

```bash
systemctl status aquilae-pocketbase
journalctl -u aquilae-pocketbase -n 80 --no-pager
journalctl -u caddy -n 40 --no-pager
curl -sS http://127.0.0.1:8090/api/health
```

- **Migration failed** — the service will not start. Fix the file, run
  `sudo aquilae-deploy server` again. Failed migrations roll back.
- **Certificate not issued** — DNS has not propagated, or 80/443 are blocked.
  `caddy validate --config /etc/caddy/Caddyfile` checks the file, not DNS.
- **`/api/entries` returns 404** — hooks were not copied or the service was not
  restarted. Check `/srv/aquilae/pb_hooks/entries.pb.js` exists.
- **`superuser upsert failed`** — a PocketBase process is already holding the
  DB. `systemctl stop aquilae-pocketbase`, rerun the upsert, start it again.
