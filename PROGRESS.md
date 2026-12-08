# Aquilae migration — progress

Updated: 8 Dec 2026

## Now

- [ ] VPS live (HTTPS + static site)
- [ ] `/api/entries` answering
- [ ] public forms pointed at the endpoint
- [ ] admin console off `localStorage`

## Done

- [x] Deploy kit: schema, seed, hooks, Caddy, systemd, bootstrap
- [x] `POST /api/entries` with validation, duplicate-roll block, rate limit
- [x] Seed: 11 groups, 23 Aquilae events, 10 Hustle events

## Blocked on

- VPS SSH access (private host, user `aquilaeadmin` — password or key needed)

## Runbook

1. `sudo DOMAIN=<domain> bash deploy/pocketbase/bootstrap.sh`
2. `curl https://<domain>/api/health`
3. Set `window.AQUIL_ENTRIES_ENDPOINT = '/api/entries'` in `aquilae-redesign/js/config.js`
4. `sudo aquilae-deploy site`

## Notes

- Repo is the source of truth for schema. Do not edit collections in the live dashboard.
- `deploy/pocketbase/README.md` has the full contract and security checklist.
