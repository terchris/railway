---
title: Backlog
sidebar_position: 1
---

# Backlog

Investigations and plans waiting for implementation, sorted by last updated date.

| Document | Goal | Updated |
|----------|------|---------|
| [Investigate: app-ds membership signup via Mitt Røde Kors Web API](INVESTIGATE-app-ds-innmelding-signup.md) | Replace the fake activity-registration flow with a real Node route that creates an `nrx_volunteerapplication` via the Power Pages Web API (inbound onboarding), porting the verified `innmelding-submit.ts` flow. | 2026-05-22 |
| [Investigate: Railway activities ↔ Oslo CRM](INVESTIGATE-oslo-activities-org-api-mapping.md) | Map wizard activity choices to CRM `getOrganizations` activity refs and plan outbound registration export after info meetings. | 2026-05-19 |
| [Investigate: Proper homepage + GitHub Pages deployment](INVESTIGATE-homepage-and-gh-pages.md) | Replace the redirect-only `/` page with a proper Docusaurus homepage and ship the site to GitHub Pages at `https://railway.sovereignsky.no`. Reference implementation: `urbalurba-infrastructure`. CNAME at DNS provider already set. All six maintainer questions answered; PLAN completed. | 2026-05-19 |
| [Investigate: User documentation, one section per role](INVESTIGATE-user-documentation.md) | Plan the user-facing documentation tree on the Docusaurus site, organised by the roles the dummy-login picker exposes, using the 36 existing screenshots under `doc/screenshots/`. Open questions answered 2026-05-19; PLAN completed. | 2026-05-19 |
| [Investigate: `app_log_alert_count` RPC denies EXECUTE for `authenticated`](INVESTIGATE-app-log-alert-count-permission.md) | Decide whether the admin Oversikt should call this anon-only RPC, and if yes which of four DDL/code options to take. Surfaced by Tailway's browser test of the dummy login picker. | 2026-05-19 |
| [Investigate: PostgREST admin connection (UIS staff JWT delivery)](INVESTIGATE-postgrest-admin-connection.md) | Decide whether the original "can't reach UIS-local PostgREST as staff" problem is fully resolved by the UIS handoff in `talk/talk.md`, and what (if anything) to change in token-resolution precedence and docs. | 2026-05-18 |
