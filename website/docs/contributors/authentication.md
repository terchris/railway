---
sidebar_position: 3.5
---

# Authentication & authorization

This page is the **end-to-end story** of how Railway decides *who you are* and *what you are allowed to do* — and how PostgREST and the PostgreSQL database enforce it. It is written to be read top to bottom by someone who has never seen this pattern before.

For the supporting detail, this page links out rather than repeating:

- the four database roles → [PostgreSQL roles](postgres-roles.md)
- how the app actually sends tokens and calls the API → [API surface](api-surface.md)
- the `auth` schema tables → [Data model](data-model.md#tables-grouped-by-purpose)
- trying it locally → [Testing the dummy login picker](testing-dummy-login.md)

## The idea in one picture

Think of the JWT (the token) as a **signed wristband** you get when you log in. Printed on it is *which role you are* and *a list of things you’re allowed to do*. You show this wristband on **every** request. PostgREST is the bouncer at the door who checks the wristband is genuine; the database checks the printed list at **every single table** before letting a read or write through.

```
Browser / staff UI            Next.js app                  PostgreSQL (railway DB)
──────────────────            ───────────                  ───────────────────────
   log in  ───────────────►   mint a JWT (the wristband):
                              { role: "authenticated",
                                capabilities: ["content:read", ...] }
                              signed with JWT_SECRET (HS256)
                                   │
   every request carries  ◄───────┘
   Authorization: Bearer <jwt>
         │
         └────────────────►   PostgREST  (logged in as `authenticator`)
                              1. verify the signature   (is the wristband genuine?)
                              2. SET ROLE → anon | authenticated   (from the `role` claim)
                              3. expose the token as  request.jwt.claims
                                   │
                                   └──────────────────►  RLS policy on each table:
                                                         has_capability('content:write')?
                                                         → is it in the token's capabilities list?
                                                           ('admin' counts as everything)
```

If you remember nothing else: **the database does not look up your permissions in a table at request time. It reads them off the signed token you presented.**

## Authentication vs. authorization (two different jobs)

These words sound alike and are easy to mix up:

- **Authentication** = *proving who you are.* In Railway this produces a signed JWT. (Today the identity behind it is a development stand-in — see [Where capabilities come from](#where-capabilities-come-from) — but the proof mechanism is real.)
- **Authorization** = *deciding what you may do.* In Railway this is the **`capabilities`** list inside the token, checked by Row-Level Security policies in the database.

One token carries both: a `role` claim (authentication outcome → which database role) and a `capabilities` claim (authorization input → which actions).

## The moving parts

| Part | What it is | Where |
|------|------------|-------|
| **JWT** | The signed token (“wristband”). Carries `role`, `capabilities`, `aud: "railway"`, `exp`. | minted in the app |
| **`JWT_SECRET`** | The shared secret that signs and verifies the token. The app and PostgREST **must** hold the same value. | env var |
| **`authenticator`** | The single low-privilege database user PostgREST logs in as. `NOINHERIT`, so it has no power until it `SET ROLE`s. | `db/01-roles.sql` |
| **`anon` / `authenticated`** | The two API roles PostgREST switches to per request, based on the token’s `role` claim. | `db/01-roles.sql` |
| **Capabilities** | Fine-grained permissions like `content:write`. This is the *authorization* layer. | claim in the JWT |
| **Row-Level Security (RLS)** | Policies on every table that allow/deny rows. They call `has_capability(...)`. | `db/05-rls.sql` |
| **`has_capability()`** | The function RLS uses to read a capability off the token. | `db/04-rpcs-and-views.sql` |

## A request, start to finish

1. **You log in.** The app mints a JWT: `{ role: "authenticated", capabilities: ["registrations:read", "registrations:write"], aud: "railway", exp: … }`, **signed HS256 with `JWT_SECRET`**, and stores it in an HttpOnly cookie.
2. **The app calls PostgREST** with that token: `Authorization: Bearer <jwt>`.
3. **PostgREST verifies the signature** using its own copy of the secret (`PGRST_JWT_SECRET`). If the token was tampered with, or signed with a different secret, it is rejected here.
4. **PostgREST runs `SET ROLE`** to `authenticated` (because `role: "authenticated"`). With no token, or an anonymous token, it sets `anon` instead.
5. **PostgREST exposes the whole token** to SQL as `request.jwt.claims`.
6. **RLS decides per row.** Every table has policies like `using (railway.has_capability('content:read'))`. That function checks the `capabilities` list inside `request.jwt.claims` — see [How RLS reads a capability](#how-rls-reads-a-capability).

The key insight in step 6: authorization is enforced **inside the database**, not in the app. Even if a bug let a request reach a table it shouldn’t, RLS still says no.

## How RLS reads a capability

Every policy calls one small function (`db/04-rpcs-and-views.sql`):

```sql
create or replace function railway.has_capability(cap text)
returns boolean language sql stable as $$
  select coalesce(
    (current_setting('request.jwt.claims', true)::jsonb -> 'capabilities')
      ?| array[cap, 'admin'],
    false
  );
$$;
```

In plain words:

- `current_setting('request.jwt.claims', true)` reads the token PostgREST put into the session. The `, true` means “return NULL instead of erroring if there is no token” — so an anonymous request simply has no capabilities.
- `-> 'capabilities'` pulls out the list.
- `?| array[cap, 'admin']` asks: *does the list contain the capability we need, **or** `admin`?* That single `admin` check is why the `admin` capability counts as “everything.”
- `coalesce(…, false)` means: no token, no list, no match → **deny**.

So a policy reads naturally: `using (railway.has_capability('content:write'))` = “allow this only if the token grants `content:write` (or `admin`).”

## Where capabilities come from

This is the part people get stuck on, so we’ll be explicit. There are **two separate sides**: where capabilities are *stored and assigned*, and how they get *into the token*.

### The model (stored in the `auth` schema)

Three tables in `db/03-tables.sql` (`auth` schema):

```
auth.capabilities          the fixed VOCABULARY — the master list of permission names
                           content:read/write, registrations:read/write,
                           users:read/write, app_log:read/write, admin
       ▲ referenced by
auth.user_capabilities     the ASSIGNMENT — which user has which capability
                           (user_id, capability), with granted_at / granted_by
       │ expanded by ('admin' ⇒ all)
       ▼
auth.effective_user_capabilities   a VIEW: if a user has `admin`, list every
                                    capability for them; otherwise list their literal rows
```

To add a brand-new permission you insert a row into `auth.capabilities` (the vocabulary). To grant a permission to a person you insert a row into `auth.user_capabilities` (the assignment).

> **Important:** the `auth` schema is **locked down and not exposed through PostgREST.** PostgREST serves the `railway` schema only. RLS policies **never** query `auth.user_capabilities`. These tables are the *authoring/storage* side — the token, not the table, is what the database reads at request time.

### The bridge (login copies them into the token)

At login the capabilities are **copied from the model into the signed JWT** as the `capabilities` claim. From then on the token is the source of truth for that session.

### Today vs. the target — read this carefully

Railway does not have a real identity provider (IdP) yet, so the production login that reads `auth.effective_user_capabilities` **is specified but not wired up.** What runs today is **development scaffolding**:

- `src/lib/dummy-login-roles.ts` defines **five hard-coded profiles** that mirror the vocabulary 1:1: **Full admin** (`admin`), **Registrations admin** (`registrations:read/write`), **Content editor** (`content:read/write`), **App-log viewer** (`app_log:read`), **Users admin** (`users:read/write`).
- `POST /api/admin/login/dummy` takes a chosen `profileId` and mints a **real** HS256 JWT — `{ role: "authenticated", capabilities: [...profile.capabilities], aud: "railway", exp }` — signed with `JWT_SECRET`.

So **today the capabilities in the token come from those hard-coded profiles, not from `auth.user_capabilities`.** The database tables define the *model*; the dummy login *simulates the mint step*. The two are designed to converge: when a real login lands, it swaps the hard-coded profile for an `auth.effective_user_capabilities` lookup and mints **the same token shape**. Nothing about RLS or `has_capability` changes. See [Dummy login](postgres-roles.md#dummy-login-development).

### A note on the word “groups”

There is **no “group” entity** in this schema — no `auth.groups` table, no role-that-owns-a-set-of-permissions. There are only individual **capabilities**, assigned **per user**. The five dummy-login *profiles* are the closest thing to named groups, but they are a development convenience in TypeScript, not a database construct. If you go looking for a groups table, you won’t find one — and that’s by design.

## Why the database can trust the token

Authorization lives in a token the client carries, which sounds risky until you see the signature. The JWT is signed HS256 with `JWT_SECRET`. PostgREST verifies that signature on every request. Change one character of the `capabilities` list and the signature no longer matches, so the token is rejected. The client can *read* its wristband but cannot *forge* a new one without the secret.

This is also the single most common misconfiguration: **the app’s `JWT_SECRET` and PostgREST’s `PGRST_JWT_SECRET` must be the same value.** If they differ, every staff token fails verification and the app behaves as if you are anonymous (or PostgREST returns errors). See [PostgreSQL roles → UIS naming](postgres-roles.md#uis-naming-do-not-confuse-with-the-four-above).

## The public (anonymous) path

Not everything needs a login. The public registration form is **anonymous**: it runs as the `anon` role with no capabilities. But `anon` is not granted direct `INSERT` on the tables. Instead, public writes go through a **`SECURITY DEFINER` function** — `railway.submit_registration(jsonb)` — which runs with the privileges of its owner (`railway_owner`) and performs the insert in a controlled way. This lets the public submit a registration without ever holding write permission on the underlying tables. (`db/04-rpcs-and-views.sql`.)

## Trying it yourself

Visit **`/admin/login`**. The role picker lets you log in as `anon` or as `authenticated` with one of the five capability profiles. The two non-session database roles (`railway_owner`, `authenticator`) appear as disabled rows — they exist so the picker matches the [four roles](postgres-roles.md#the-four-roles), but you can never log in *as* them. Switch profiles and watch which admin pages and actions become available; that is RLS + `has_capability` working. Step-by-step checklist: [Testing the dummy login picker](testing-dummy-login.md).

## Where enforcement actually lives (and a caveat)

Everything above describes how the **`db/` schema bundle is specified.** Whether it is *actively enforced* depends on the deployment: PostgREST must connect as `authenticator` (`PGRST_DB_URI`), and `PGRST_JWT_SECRET` must equal the app’s `JWT_SECRET`. That wiring is **UIS-side configuration**, not something the Next.js app enforces at runtime. To confirm enforcement is live (not just defined), hit a protected table as `anon` and verify RLS denies it.

## Related files

| Topic | Location (repo root) |
|-------|----------------------|
| Roles + `SET ROLE` detail | [PostgreSQL roles](postgres-roles.md) |
| Role DDL | `db/01-roles.sql` |
| `auth` schema tables (`users`, `capabilities`, `user_capabilities`, `effective_user_capabilities`) | `db/03-tables.sql` |
| `has_capability()` + `submit_registration()` RPC | `db/04-rpcs-and-views.sql` |
| RLS policies (one per table) | `db/05-rls.sql` |
| Dummy-login profiles | `src/lib/dummy-login-roles.ts` |
| Dummy-login mint route | `src/app/api/admin/login/dummy/route.ts` |
| How the app sends tokens / calls PostgREST | [API surface](api-surface.md) |
| `auth` schema in the ERD | [Data model](data-model.md) |
