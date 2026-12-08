# Aquilae migration — progress

Updated: 8 Dec 2026

## Live now

- Site: <http://172.16.20.184/> (LAN, plain HTTP)
- Dashboard: <http://172.16.20.184/_/>
- Tailnet: `aquilaesrv.tailc0b64e.ts.net` (HTTPS once Serve is enabled in the
  Tailscale admin console)

## Done

- [x] VPS provisioned: Debian 13, Caddy on :80, PocketBase on 127.0.0.1:8090
- [x] Schema + seed applied: 11 groups, 33 events (23 Aquilae, 10 Hustle)
- [x] `POST /api/entries` validating, transactional, duplicate-roll blocked
- [x] Public forms post to `/api/entries` (no Supabase, no localStorage)
- [x] Entry tables have no public read; PII only through the validated route
- [x] Honeypot rejects instead of faking success — a success message always
      means a row exists

## Next

- [ ] Move `js/admin.js` off `localStorage` onto the PocketBase API
- [ ] `scoreboard.html` reads `scores` and totals Hustle + Aquilae
- [ ] Nightly off-box backup (`restic`), one restore tested
- [ ] Real domain + `TLS_MODE=auto` for public HTTPS

## Runbook

1. `sudo aquilae-deploy site` — static files only
2. `sudo aquilae-deploy server` — migrations + hooks, restarts PocketBase
3. `sudo aquilae-deploy all` — both

## Notes

- Repo is the source of truth for schema. Do not edit collections in the live
  dashboard: automigrate will drift.
- `pb_data` must stay `0700`. Superuser password is in
  `/root/aquilae-admin-credentials.txt`.
- `deploy/pocketbase/README.md` has the full contract and security checklist.
