# Investigate: Wire app-ds membership signup to the Mitt Røde Kors Web API (innmelding)

> **IMPLEMENTATION RULES:** Before implementing this plan, read and follow:
>
> - [WORKFLOW.md](../../WORKFLOW.md) - The implementation process
> - [PLANS.md](../../PLANS.md) - Plan structure and best practices

## Status: Backlog

**Goal**: Replace the app-ds activity-registration placeholder (which collects three fields, shows a fake "Velkommen til Mitt Røde Kors" popup, then redirects to a demo site) with a real server-side flow that creates a `nrx_volunteerapplication` record in Mitt Røde Kors via the Power Pages **Web API**, triggering the official onboarding (CRM frivilligsak → dublettsjekk → confirmation email → Okta account + activation mail).

**Last Updated**: 2026-05-22

---

## Business context

A potential volunteer browses an activity in app-ds (`/aktivitet/[id]`), clicks through to **"Registrer deg"**, and today gets a **mock**: the form collects name/surname/email, pops a hard-coded "your username will be `fornavn.etternavn@rodekors.org`" modal, and sends the browser to `https://mrk-demo-liart.vercel.app/`. **Nothing is created anywhere.**

The real Røde Kors onboarding starts when a `nrx_volunteerapplication` record lands in Dynamics 365 (the CRM behind Mitt Røde Kors / Power Pages). That single create kicks off the documented chain:

| Step | System | What happens |
|---|---|---|
| 1 | **Power Pages → Dynamics CRM** | The submitted innmelding becomes a new "frivilligsak" (volunteer case), visible only in CRM at first. |
| 2 | **CRM (Frivilligservice)** | Membership office processes the case + runs duplicate check (dublettsjekk); ~20–30 s to reach Frivilligadministrasjon, manual handling if flagged as duplicate. |
| 3 | **CRM → Okta** | An `@rodekors.org` username is provisioned (nightly batch at 01:00 for contacts without one); CRM changes propagate to Okta immediately. |
| 4 | **Email** | A "Takk for at du meldte deg som frivillig" confirmation (CRM workflow) and, separately, the Okta welcome/activation mail with the login link. |

**Direction of integration:** app-ds → Mitt Røde Kors (outbound create). This is the **inbound onboarding** path (create a volunteer), distinct from the separate, already-tracked **outbound CRM export of Railway registrations** in [INVESTIGATE-oslo-activities-org-api-mapping.md](INVESTIGATE-oslo-activities-org-api-mapping.md). They both touch CRM but solve different problems and should not be conflated.

**This integration is already de-risked.** The mechanics were reverse-engineered and **verified end-to-end** against the training-v2 portal: real records were created with dummy `-rkN` identities. The deliverables from that work are the primary inputs and have been copied into this repo under `terchris/innmelding-reference/` (see the 📂 callout below):

- A working reference CLI — `terchris/innmelding-reference/scripts/innmelding-submit.ts` — that performs the exact 4-call flow.
- A teardown doc — `terchris/innmelding-reference/innmelding-form-analysis.md` — and a downstream-flow note — `terchris/innmelding-reference/okta.md`.
- A draft server contract — `terchris/innmelding-reference/scripts/innmelding-openapi.yaml` — describing `POST /api/innmelding` as it should look **inside app-ds**.

So this is mostly a **port + productionisation** job, not a research-from-scratch job. The investigation's value is deciding *how* it fits app-ds conventions, what UI/fields to expose, and how to keep production safe.

> **📂 Source material (local handoff — read this to implement).** The three inputs above
> have been copied into this repo at **`terchris/innmelding-reference/`** so they are
> reachable here (the original `investigate-login/` repo is a sibling this repo cannot
> otherwise read). That folder is under the **gitignored** `/terchris/` tree — it is *not*
> committed, because this repo is **public** and the material describes a third party's live
> system. Start with `terchris/innmelding-reference/README-PROVENANCE.md`, then port
> `scripts/innmelding-submit.ts`. All paths in this doc's **References** table point there.

---

## What "membership signup" means here (scope)

There are two registration flows in app-ds; **do not confuse them**:

| Flow | Path | What it is | In scope? |
|---|---|---|---|
| **Railway wizard** | `/skjema` → `POST /api/registrations` → PostgREST `submit_registration` RPC | The Oslo info-meeting volunteer wizard (activities, languages, membership status, evaluation). Stores in Railway's own DB. | **No** — unrelated. |
| **Activity → Mitt Røde Kors** | `/aktivitet/[id]/registrer` → (today) fake redirect | "Bli frivillig" for a specific lokallag activity. **This is the membership signup** we are making real. | **Yes** |

This investigation is **only** about the second flow.

---

## Reference: the verified 4-call Web API flow

From `innmelding-form-analysis.md` (§5–7) and implemented in `innmelding-submit.ts`. All calls are **server-side** (Node) — the browser cannot do this (cross-origin CORS, and raw `Set-Cookie` handling is required).

```
app-ds UI ──POST(JSON)──▶ /api/innmelding (Route Handler, Node runtime)
                              │ 1. GET  /innmelding/          → session cookies (ARRAffinity etc.)
                              │ 2. GET  /_layout/tokenhtml    → anti-forgery token value + cookie
                              │ 3. GET  /nrx-api/postcodes/?postcode=…  → lokalforening businessunit GUID
                              │ 4. POST /_api/nrx_volunteerapplications (JSON + token header + cookies)
                              ▼
                  Dynamics creates nrx_volunteerapplication → onboarding automation fires
```

**Create payload** (Web API field names; note `dateOfBirth` is `YYYY-MM-DD`, *not* the WebForms datetime format):

```json
{
  "nrx_firstname": "…",
  "nrx_lastname": "…",
  "nrx_dateofbirth": "1990-03-05",
  "nrx_email": "…",
  "nrx_phonenumber": "+47 40123456",
  "nrx_streetaddress": "…",
  "nrx_postcode": "1383",
  "nrx_declarationsread": true,
  "nrx_LocalBranch@odata.bind": "/businessunits(<businessunitGUID>)"
}
```

Success = **HTTP 204**, new record id in the `OData-EntityId` header.

**Why the Web API and not the form?** The WebForms postback is blocked by ASP.NET **EventValidation** for any lokalforening that was not server-rendered in the initial HTML (training-v2 only ships Hordaland branches), returning HTTP 500. The Web API takes the branch as a proper OData lookup bind and bypasses EventValidation, so **any** lokalforening works. This was confirmed both via script and the real browser UI. (See `innmelding-form-analysis.md` §3 and §9.)

---

## Current state in app-ds

### The placeholder we are replacing

`src/app/(public)/aktivitet/[id]/registrer/registration-view.tsx` — client component:

- Collects `navn`, `etternavn`, `epost` (`registration-view.tsx:28-31`), browser-native validation only.
- On submit: shows `showWelcome` modal with a **hard-coded** username `fornavn.etternavn@rodekors.org` (`registration-view.tsx:168`).
- On close: `window.location.href = "https://mrk-demo-liart.vercel.app/"` (`EXTERNAL_REDIRECT`, `registration-view.tsx:21,45`).
- No network call, no backend, nothing persisted.

`src/app/(public)/aktivitet/[id]/registrer/page.tsx` resolves the activity server-side via `getActivityDetail(id)` and passes it to the view.

### Data the page already has (chapter defaults)

`getActivityDetail(id)` in `src/lib/branches.ts:132` returns, for the chosen activity, an `ActivityDetail` carrying everything the innmelding payload needs as **defaults**:

| innmelding need | Available on `ActivityDetail` | Source field |
|---|---|---|
| lokallag identity | `branchId` (e.g. `L098`) | `branch.branchId` |
| street address | inside `address` | `branchLocation.postalAddress.addressLine1` |
| **postcode** (→ resolves the businessunit GUID) | inside `address` (not exposed standalone) | `branchLocation.postalAddress.postalCode` (`branches.ts:157`) |
| branch phone | `branchPhone` | `communicationChannels.phone` |
| signup source | the activity `id` | — |

The branch catalogue lives in `src/data/branches.json` (envelope `{ data: { branches: [...] } }`, `branches.ts:108-111`) — the same Røde Kors org payload shape used elsewhere.

### ⚠️ Activity-id format mismatch (must reconcile)

The OpenAPI draft (`innmelding-openapi.yaml`) assumes `activityId = "<branchId>-<activity-slug>"`, e.g. `l318-flyktningguide`, parsed case-insensitively on the branch prefix.

**But app-ds actually uses `id = "<branchId>-<activityIndex>"`** — the dash-separated *array index* of the activity on the branch, e.g. `L098-3` (`getActivityDetail`, `branches.ts:133-141`: `lastIndexOf("-")` then `Number(...)`).

So the yaml's `signupSource`/`activityId` contract does not match the live id scheme. Decide: keep the index scheme and adapt the contract, or introduce slugs. (See also the yaml's own note that Asker appears as both `L017` and `L318` — confirm the authoritative `branchId`.)

### API-route pattern to copy

`src/app/api/registrations/route.ts` is the template for a public POST handler in this codebase:

- Asserts `Content-Type: application/json`.
- Validates POST origin (`validateRegistrationPostOrigin()`), with `PRIMARY_SITE_URL` allow-list and a `REGISTRATION_RELAX_FETCH_METADATA` escape hatch.
- Honeypot spam field check.
- Maps upstream errors to friendly Norwegian text (`submissionErrorFromPostgrestMessage`, `src/lib/public-form/errors.ts`).
- Returns `{ ok: true, redirect: "…" }` on success.

We want the **same shape** for `/api/innmelding`, but the upstream is the Power Pages Web API, not PostgREST.

### Conventions / constraints

- **`AGENTS.md` hard rule:** *"Data is only ever accessed over HTTP through PostgREST. No `DATABASE_URL`, no DB drivers."* This rule is about the **Railway database**. The innmelding flow talks to an **external CRM portal over HTTPS** — it does not touch the Railway DB at all, so it is compatible in spirit, but the rule's wording should be acknowledged (and possibly the doc clarified) so the integration isn't mistaken for a violation.
- **Secrets server-side only** — never `NEXT_PUBLIC_`. Existing pattern: `requireEnv()` in `src/lib/postgrest.ts`.
- **Node version**: repo runs Node 22.18 (the CLI relies on ≥22.6 type-stripping; the route handler will be normal TS compiled by Next, so no special flags needed).
- **Stack**: Next 16 (canary) App Router, React 19, `react-hook-form` + `zod`, `rk-designsystem` + `@digdir/designsystemet-react`. The existing wizard form (`src/components/form/`) shows the house style for validated forms if we expand the UI.

---

## Questions to Answer

1. **Env + operation handling.** The yaml specifies two server-only values: `INNMELDING_ENV` (`test`→training-v2, `prod`→`www.mittrodekors.no`) and `INNMELDING_OPERATION` (`test`→dry-run, `submit`→real create). How do we surface these in app-ds `.env.example` and default them safely (proposed default: `test`/`test`)? The CLI instead uses an `environments.json` + CLI flags — which model do we adopt?
2. **Production guardrails.** A `submit` to `prod` creates a **real** volunteer + Okta account and triggers a real lokallag follow-up. What protects against accidental prod submits (env separation, explicit flag, deploy-time config, a visible banner in non-prod)?
3. **Which fields does the UI collect vs. default?** The yaml requires only `activityId`, `firstname`, `lastname`, `email` and defaults the rest from the chapter (with a `1970-01-01` sentinel birth date). The current UI collects name/surname/email only. Do we keep it minimal (defaults from `branches.json`) or add dateOfBirth/phone/address for data quality?
4. **Branch GUID resolution.** Resolve the `businessunit` GUID at request time via `/nrx-api/postcodes/?postcode=…` (using the chapter's postcode), or maintain a `branchId → businessunit GUID` map? The postcode lookup is verified and avoids a table to maintain, but adds a network hop and depends on the chapter postcode being present and unique.
5. **Activity-id reconciliation** (see mismatch above): index scheme vs. slug; authoritative `branchId` for chapters that appear under two ids.
6. **Phone fallback.** `communicationChannels.phone` can be empty (e.g. Asker `""`). If we default phone from the chapter, do we send empty, a generic number, or make phone a required UI field?
7. **`nrx_source`.** The form may stamp a specific `nrx_source` choice that the CRM conversion flow keys on for the confirmation email. The Web-API create currently omits it. **Open verification** (from the analysis doc): does the welcome email fire for Web-API-created records? If not, add `nrx_source` to match the form.
8. **Duplicate / idempotency.** Dublettsjekk filters obvious duplicates; identical re-submits may be silently dropped or routed to manual handling. How does the UI behave on a likely-duplicate? Any client-side throttle?
9. **Spam / abuse.** The form has only a honeypot (no captcha). For a public, internet-facing create that provisions accounts, is honeypot + origin check enough, or do we need rate-limiting?
10. **Error UX.** Web API failures (HTTP 500 EventValidation shouldn't occur on the API path, but 4xx/5xx can) need friendly Norwegian messaging consistent with `errors.ts`. What does the user see, and what do we log server-side?
11. **`nrx_declarationsread` / consent.** The payload sets `nrx_declarationsread: true`. The UI must actually present the declarations/consent the user is agreeing to (the WebForms form gates submit behind two consent checkboxes). What copy + checkbox(es) do we show?
12. **Confirmation copy.** Replace the fake "your username is …" modal with accurate copy: an application was submitted; a confirmation email follows; the Okta activation mail (login link) comes after CRM processing + the nightly sync — so it is **not** instant. Align wording with reality (`okta.md`).

---

## Options

### A. Port the CLI into an app-ds Route Handler — **recommended**

Add `src/app/api/innmelding/route.ts` (Node runtime, `export const runtime = "nodejs"`), porting the four calls from `innmelding-submit.ts`. UI (`registration-view.tsx`) POSTs JSON; the route resolves chapter defaults from `getActivityDetail`/`branches.json`, performs the flow, returns `{ ok, id }` or a friendly error. Implements the `innmelding-openapi.yaml` contract.

**Pros:** Reuses verified logic; matches the analysis doc's explicit recommendation; mirrors the existing `/api/registrations` route shape; no new infra; secrets stay server-side.
**Cons:** Depends on the Power Pages **Web API table permissions staying open** (a config we don't control); cookie/token scraping is slightly brittle; we own the prod-safety design.

### B. Keep the CLI external, shell out from app-ds — **rejected**

Run `innmelding-submit.ts` as a child process. Brittle (Node flags, file-based config), no clean error surface, doesn't fit a web request. Use only as a stop-gap if porting is blocked.

### C. WebForms postback replay — **rejected**

Scrape `__VIEWSTATE` + token and POST `/innmelding/`. Blocked by EventValidation for any non-Hordaland branch in training-v2 (HTTP 500), confirmed via real browser too. Not viable for arbitrary lokalforeninger.

### D. Ask Røde Kors for a dedicated `/nrx-api/volunteer-application` endpoint — **best long-term, parallel track**

The team already maintains `/nrx-api/*` endpoints. A documented POST endpoint would remove the dependency on Web API table permissions and the cookie/token dance.

**Pros:** Most robust; no scraping; explicit contract.
**Cons:** External dependency + timeline; not something this repo can ship alone. Pursue in parallel; ship A now, migrate later.

### Env/operation model (sub-decision for Option A)

- **A1 — env vars only (matches yaml):** `INNMELDING_ENV` + `INNMELDING_OPERATION` read server-side; response echoes both. Simple, deploy-controlled, safe default `test`/`test`.
- **A2 — config file (matches CLI):** an `environments.json` analogue checked into app-ds. More flexible for multiple targets but more surface to misconfigure for a web app.
  *Lean A1* — it's the documented contract and the safest for a deployed service.

### UI scope (sub-decision)

- **U1 — minimal (yaml):** keep name/surname/email; default dateOfBirth (`1970-01-01`), phone/address/postcode from the chapter. Lowest friction, but sentinel birth date and possibly-empty phone reduce data quality.
- **U2 — fuller form:** also collect dateOfBirth + phone (and consent), using `react-hook-form` + `zod` like `src/components/form/`. Better CRM data; more UI work.

---

## Initial Findings

1. **This is a port, not a research project.** The hard parts (EventValidation blocker, anti-forgery token flow, lookup bind, date format) are already solved and verified in `innmelding-submit.ts`. Risk is mostly productionisation: prod safety, error UX, consent, and the open welcome-email verification.
2. **The Web API is the only viable path** for arbitrary lokalforeninger; the WebForms form is a dead end (Option C).
3. **app-ds already holds the chapter data** needed for defaults (`branches.json` + `getActivityDetail`), and **already has the route pattern** to copy (`/api/registrations`). The integration slots into existing conventions cleanly.
4. **Two real reconciliations block a clean contract:** the activity-id scheme (index vs. slug) and the authoritative `branchId` for dual-listed chapters. Resolve before finalising the route's input shape.
5. **`AGENTS.md`'s PostgREST-only rule needs a clarifying note** so an external-CRM HTTPS call isn't read as a violation — it's a different system, not Railway data access.
6. **Node runtime is mandatory** for the route (raw `Set-Cookie`, cross-origin) — Edge will not work.
7. **The confirmation UX is currently misleading** (fake instant username). Real onboarding is asynchronous (CRM processing + nightly Okta sync); the new copy must say so.
8. **One open external verification remains:** confirm the welcome/confirmation email fires for a **Web-API-created** record (form-created ones did — and arrived twice, a known RK-side double-trigger). If not, add `nrx_source`.

---

## Recommendation (investigation phase)

1. **Implement Option A** — `src/app/api/innmelding/route.ts` (Node runtime), porting `innmelding-submit.ts` and implementing the `innmelding-openapi.yaml` contract.
2. **Use env-var control (A1):** `INNMELDING_ENV` + `INNMELDING_OPERATION`, default `test`/`test`, response echoes both; require an explicit, deliberate config for `prod`/`submit`.
3. **Resolve the branch GUID via `/nrx-api/postcodes`** (Q4) using the chapter postcode — verified, no map to maintain — with the chapter record as the source of address/phone defaults.
4. **Start minimal (U1) but add a consent checkbox** (Q11) and **honest confirmation copy** (Q12); leave dateOfBirth/phone fields as a fast-follow if data quality demands it.
5. **Reconcile the activity-id scheme and `branchId`** (Q5) before freezing the route input.
6. **Pursue Option D in parallel** with the RK team as the long-term endpoint.
7. **Close the welcome-email verification** (Q7) against training-v2 before any prod use.

---

## Next Steps

- Confirm with the maintainer: env/operation model (A1 vs A2), UI scope (U1 vs U2), and prod-safety expectations.
- Resolve the **activity-id format** (index vs slug) and the **authoritative `branchId`** for dual-listed chapters.
- Verify the **welcome/confirmation email** fires for a Web-API-created record in training-v2; decide whether `nrx_source` is needed.
- Decide phone-fallback policy when the chapter phone is empty.
- Then create the implementation plan(s):
  - **`PLAN-001-innmelding-api-route.md`** — Node route handler porting the 4-call flow, env/operation handling, chapter-default resolution, branch GUID lookup, error mapping, origin/honeypot guards.
  - **`PLAN-002-innmelding-ui.md`** — replace the fake flow in `registration-view.tsx`: real POST, consent checkbox, honest confirmation/error copy, loading/disabled states. (Order: 001 before 002.)
  - Optionally **`PLAN-003`** if a fuller form (U2) or the dedicated RK endpoint (Option D) is pursued.

---

## References

> Source-material paths below are under the gitignored, local-only `terchris/innmelding-reference/`
> tree (see the 📂 callout near the top). Start with its `README-PROVENANCE.md`.

| Topic | Location |
|---|---|
| Folder overview / provenance | `terchris/innmelding-reference/README-PROVENANCE.md` |
| Reference CLI (verified 4-call flow) — **port this** | `terchris/innmelding-reference/scripts/innmelding-submit.ts` |
| Technical teardown + integration plan | `terchris/innmelding-reference/innmelding-form-analysis.md` |
| Downstream onboarding / Okta flow + Confluence links | `terchris/innmelding-reference/okta.md` |
| Target server contract (draft) | `terchris/innmelding-reference/scripts/innmelding-openapi.yaml` |
| CLI env targets | `terchris/innmelding-reference/scripts/environments.json` |
| CLI run instructions | `terchris/innmelding-reference/scripts/README.md` |
| Placeholder UI being replaced | `app-ds/src/app/(public)/aktivitet/[id]/registrer/registration-view.tsx` |
| Activity-detail / chapter data resolver | `app-ds/src/lib/branches.ts` (`getActivityDetail`, `branches.ts:132`) |
| Branch catalogue | `app-ds/src/data/branches.json` |
| API-route pattern to copy | `app-ds/src/app/api/registrations/route.ts` |
| Friendly-error mapping pattern | `app-ds/src/lib/public-form/errors.ts` |
| Env/secret access pattern (`requireEnv`) | `app-ds/src/lib/postgrest.ts` |
| PostgREST-only data rule (clarify scope) | `app-ds/AGENTS.md` |
| Related but separate: Railway→CRM export | [INVESTIGATE-oslo-activities-org-api-mapping.md](INVESTIGATE-oslo-activities-org-api-mapping.md) |
| Architecture / data model | [Architecture](/docs/contributors/architecture), [Data model](/docs/contributors/data-model) |
