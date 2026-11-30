# Big Daddy's Test Arcade — staging safety

This repository is a temporary, publicly viewable test copy, NOT the production arcade.

## First deployment mode: READ ONLY

- Imported GitHub Actions workflows (61) removed from this staging branch. Do not restore them or production secrets.
- OneSignal production SDK initialization disabled in `index.html`.
- `index.html` and all six auxiliary HTML pages use `Content-Security-Policy: connect-src 'self'` to block network connections to production Supabase and other external services.
- iScored submission links and production GitHub workflow/admin links disabled on staging homepage.
- No staging Supabase backend configured. Trash Talk, reactions, Player Pass sign-in, and other networked features are NOT functional for live testing in this read-only phase.
- Static score feeds are imported snapshots and should not be treated as current.
- No production repository changes are part of this staging PR.

## Before enabling GitHub Actions

1. Merge the safety PR into test `main` so no imported workflows can run.
2. Verify `.github/workflows` is absent from test `main`.
3. Only then enable Actions for GitHub Pages publishing.
4. Verify the published test site, inspect network activity, and do not submit production scores.

## Before enabling interactive social or Player Pass tests

Provision a separate staging Supabase project, use staging-specific function endpoints and OAuth redirect allowlists, configure Turnstile for the staging host, and verify no production OneSignal or iScored write path remains. Never reuse production service-role credentials or notification keys.
