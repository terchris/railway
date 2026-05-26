# Investigate: Connect Railway activities to Oslo Røde Kors org-API activities

> **IMPLEMENTATION RULES:** Before implementing this plan, read and follow:
>
> - [WORKFLOW.md](../../WORKFLOW.md) - The implementation process
> - [PLANS.md](../../PLANS.md) - Plan structure and best practices

## Status: Backlog

**Goal**: Determine how Railway's registration data (especially activity choices) maps to Oslo Røde Kors **CRM** activity identifiers, so info-meeting sign-ups can be **exported back to CRM automatically** instead of re-keyed by staff. Use the 2026-04-21 `getOrganizations` dump at `terchris/api-getOrganizations-output-21apr26.json` as the catalogue reference shape.

**Last Updated**: 2026-05-19

---

## Business context (confirmed)


| Step | System          | What happens                                                                                                                           |
| ---- | --------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| 1    | **CRM**         | Maintains branches and activities (`getOrganizations` reflects this catalogue). CRM staff keep master data up to date.                 |
| 2    | **Railway**     | At Oslo Røde Kors **info meetings**, volunteers use the registration wizard to say who they are and **what they want to do / attend**. |
| 3    | **CRM (again)** | Railway should **send that registration back** so CRM managers do not have to type the same information manually.                      |


**Direction of integration:** Railway → CRM (outbound). The JSON dump is **CRM source data** for mapping and validation, not something Railway volunteers interact with directly.

**Target platform:** Info-meeting sign-ups land in Railway (PostgREST); export to CRM goes through the [Red Cross Integration platform](/docs/contributors/architecture) (Railway → APIM → Integration API → outbound writer → Dataverse). See [Architecture](/docs/contributors/architecture).

**Implication:** Activity mapping is not optional documentation — each selectable Railway activity that should appear in CRM needs a **stable CRM identifier** (at minimum `globalActivityName` and/or a specific `localActivityName` under branch `D003`). Unmapped selections cannot be exported reliably.

---

## Background

Railway stores activities as **editorial rows** admins curate for the public registration wizard:


| Railway table                 | Role                                                                                                                                                           |
| ----------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `railway.activity_categories` | UI grouping only (e.g. «Ungdom», «Voksne og eldre») — not in the org API                                                                                       |
| `railway.activities`          | One selectable volunteer option: `name`, `info`, `internal_info`, flags (`needs_volunteers`, `has_speaking_time`, `has_film_clip`, `is_enabled`), `sort_order` |


Submissions reference activities via `railway.registration_activities` (`activity_id` + `sort_order`). There is **no external identifier** on `activities` today — only `bigint id` and human-readable `name`.

The CRM **Organizations API** (`getOrganizations`) dump describes **branches** (local associations, districts, etc.) and, per branch, a list of activities:

```json
"branchActivities": [{
  "globalActivityName": "Digital leksehjelp",
  "localActivityName": "Digital leksehjelp Oslo Røde Kors"
}]
```

- `**globalActivityName**` — national taxonomy (~50 distinct values across all 392 branches in the dump).
- `**localActivityName**` — branch-specific label (often includes location or programme variant).

Today's production-shaped seed (`terchris/sample-data/02-activity-catalogue.sql`, extracted from Craft CMS) has **31 activities** in **5 categories**. That seed is what UIS loads and what Talk session 2 verified in admin. It was **not** generated from this org API file.

The same JSON dump is already used elsewhere (Atlas supply ingest) for **cross-chapter analytics** — a different consumer. Railway's consumer is **registration export into CRM**.

**Source file (local, gitignored):** `terchris/api-getOrganizations-output-21apr26.json` — CRM `getOrganizations` output  
**Metadata:** `totalCount: 392` branches, timestamp `2026-04-21T04:39:47.576Z`  
**Shape:** `{ data: { branches: [...] }, metadata: { totalCount, timestamp } }`

---

## End-to-end flow (target)

```
Info meeting → volunteer completes Railway wizard
    → railway.registrations (+ children) in PostgREST
    → export job / API call maps activity_id → CRM activity ref
    → CRM receives person + activity interest(s) (no manual re-entry)
```

Today Railway **stores** submissions (`submit_registration` RPC) and admins can **CSV-export** registrations for manual use — there is **no CRM write integration** yet.

### Registration payload today (relevant to CRM export)


| Railway field / child                             | CRM relevance (TBD)                                        |
| ------------------------------------------------- | ---------------------------------------------------------- |
| `registrations.name`, `email`, `phone`, `comment` | Contact / person fields                                    |
| `membership_status_id`                            | Membership intent — needs CRM equivalent                   |
| `registration_activities` → `activities.name`     | **Core mapping problem** — must become CRM activity ref(s) |
| `registration_languages`                          | Language skills — CRM field TBD                            |
| `no_selected_activity_answers`                    | Reason when no activity picked                             |
| `evaluation_answers`                              | Post-form questionnaire — CRM field TBD                    |
| `created_at`, `is_confirmed`                      | Timestamps / workflow state                                |


---

## Questions to Answer

1. ~~**Purpose**~~ — **Resolved:** outbound sync so CRM staff skip manual entry after info meetings.
2. **CRM write API** — What endpoint(s), auth, and payload does CRM expect for a new/updated volunteer interest? Is it the same Organizations API or a separate Contacts/Volunteers API?
3. **Cardinality** — For export, does CRM need `**globalActivityName`**, `**localActivityName`**, or both? Oslo has **55** locals / **28** globals vs Railway's **31** rows — can one Railway pick map to one CRM local row?
4. **Categories** — Keep Railway `activity_categories` as UI-only; CRM does not need them on export.
5. **Schema change** — Store CRM refs on `activities` (Option B) or junction table (Option C) so export is deterministic at submit/export time.
6. **Drift** — When CRM renames an activity, who updates the mapping? Refresh from `getOrganizations` on a schedule?
7. **Scope** — Oslo district (`branchId` `D003`) only for v1.
8. **Unmappable activities** — Block export, export with warning, or map to nearest global? (e.g. «Ferie for alle», «Stella kvinnesenter».)
9. **Idempotency** — If the same person registers twice at two meetings, does CRM merge, duplicate, or reject?
10. **Timing** — Push on each `submit_registration`, nightly batch, or staff-triggered from admin?

---

## Current State

### Railway data model (summary)

See [Data model](/docs/contributors/data-model) and `db/03-tables.sql`:

- Editorial: `activity_categories` → `activities` (FK `category_id`).
- Submissions: `registration_activities` references `activities.id` with `ON DELETE RESTRICT` on the activity side.
- Public read: `public_form_payload` view bundles categories + enabled activities for the wizard.
- No external key fields on activities.

**Current Oslo-shaped seed** (`../../oslo-rodekors/railway-main/terchris/sample-data/02-activity-catalogue.sql`):


| Category                                   | Activities                              |
| ------------------------------------------ | --------------------------------------- |
| Ungdom                                     | 9 (Digital leksehjelp … Kors på halsen) |
| Voksne og eldre                            | 14                                      |
| Beredskap                                  | 3                                       |
| Barn og familie                            | 4                                       |
| Tilleggsaktiviteter (`is_additional=true`) | 1 (Ferie for alle)                      |


### Org API — Oslo Røde Kors branch


| Field                   | Value                                           |
| ----------------------- | ----------------------------------------------- |
| `branchId`              | `D003`                                          |
| `branchName`            | `Oslo Røde Kors`                                |
| `branchType`            | `Distrikt`                                      |
| `branchStatus.isActive` | `true`                                          |
| `branchActivities`      | **55 rows**, **28** unique `globalActivityName` |


A second Oslo-named branch exists (`Oslo Røde Kors Vestre Lokalforening`, `L032`) with **0** activities — not relevant for district-level catalogue mapping.

### Cardinality pattern (Oslo)

Many globals map to **multiple** `localActivityName` rows (programme/location splits). Examples:


| globalActivityName      | local rows (count) | Notes                                                  |
| ----------------------- | ------------------ | ------------------------------------------------------ |
| Møteplass Fellesverkene | 10                 | Grorud, Mortensrud, sentrum, «andre aktiviteter», etc. |
| Leksehjelp              | 6                  | Fellesverket sites + «leksehjelp for voksne»           |
| Familiesenter           | 7                  | Includes MARTE, hytteguide, familiesenter variants     |
| Administrative oppgaver | 5                  | Not volunteer-facing in Railway today                  |
| Opplæring               | 2                  | Maps to seed «Kursvert» + «Kursholder»                 |


Railway's **Fellesverket** split (møteplass / leksehjelp / andre aktiviteter) and **BARK vs krisesenter** align with this many-to-one global pattern, but Railway uses **fewer, coarser** rows than the API's local granularity.

### Preliminary name alignment (draft — needs stakeholder review)

Rough mapping from current seed `activities.name` → Oslo `globalActivityName` (confidence: high / medium / low):


| Seed activity (Railway)             | globalActivityName (API)                     | Confidence | Notes                                                               |
| ----------------------------------- | -------------------------------------------- | ---------- | ------------------------------------------------------------------- |
| Digital leksehjelp                  | Digital leksehjelp                           | high       |                                                                     |
| Mentorfamilie                       | Mentorfamilie                                | high       |                                                                     |
| Vennefamilie                        | Vennefamilie                                 | high       |                                                                     |
| Gatemegling                         | Gatemegling                                  | high       |                                                                     |
| Flyktningguide                      | Flyktningguide                               | high       |                                                                     |
| Vitnestøtte                         | Vitnestøtte                                  | high       |                                                                     |
| Nettverk etter soning               | Nettverk etter soning                        | high       |                                                                     |
| Akuttovernatting for bostedsløse    | Akuttovernatting for bostedsløse tilreisende | high       | Wording differs slightly                                            |
| Digital norsktrening                | Norsktrening                                 | medium     | API also has separate «Norsktrening» local rows                     |
| Norsktrening                        | Norsktrening                                 | medium     | Overlaps with digital variant in seed                               |
| Besøkstjenesten                     | Besøkstjeneste                               | high       | API: «Besøksvenn med hund» is separate global                       |
| Barnas Røde Kors (BARK)             | Barnas Røde Kors                             | high       | API also lists krisesenter under same global                        |
| Aktiviteter for barn på krisesenter | Barnas Røde Kors                             | medium     | Second local under same global                                      |
| Familiesentre                       | Familiesenter                                | high       | Spelling: centre vs center                                          |
| MARTE nettverkssenter               | Familiesenter                                | medium     | API local: «MARTE Nettverkssenter Oslo Røde Kors»                   |
| Fellesverket - møteplass            | Møteplass Fellesverkene                      | high       |                                                                     |
| Fellesverket - leksehjelp           | Leksehjelp                                   | medium     | Shared global with «leksehjelp for voksne»                          |
| Leksehjelp for voksne               | Leksehjelp                                   | medium     |                                                                     |
| Fellesverket – andre aktiviteter    | Møteplass Fellesverkene                      | low        | May be «Øvrige aktiviteter - Røde Kors Ungdom» — needs product call |
| Røde Kors Ungdom                    | Treffpunkt - Røde Kors Ungdom                | medium     | RKU org row vs treffpunkt global                                    |
| Kors på halsen                      | Kors på Halsen                               | high       | Casing                                                              |
| Hjelpekorpset                       | Hjelpekorps                                  | high       |                                                                     |
| Blodgivergruppen                    | Blodgiververving                             | high       | Different display names                                             |
| Visitor - besøk i fengsel           | Visitor                                      | high       |                                                                     |
| Kursvert                            | Opplæring                                    | medium     | Shared global with Kursholder                                       |
| Kursholder                          | Opplæring                                    | medium     |                                                                     |
| Stella kvinnesenter                 | Kompetansesenter                             | low        | API local: «Stella – Røde Kors kvinnesenter»                        |
| Helsesenter for papirløse migranter | —                                            | low        | No global in Oslo branch list                                       |
| Datahjelp                           | —                                            | low        | No global                                                           |
| Ferie for alle                      | —                                            | low        | Tilleggsaktivitet; likely out of org register                       |
| Førstehjelpsveiledere               | —                                            | medium     | May relate to Hjelpekorps / Opplæring indirectly                    |


**Globals in Oslo API with no Railway seed row** (28 globals minus mapped ≈ 7+): Administrative oppgaver, Beredskap, Besøksvenn med hund, Distriktsstyre, Kompetansesenter (as primary), Opplæring (unmapped if kurs rows disabled), Sporadisk frivillige, Møteplasser, etc.

### Related artefacts (not the same API)


| Artefact                                  | Location                                           | Relationship                                                                                                                      |
| ----------------------------------------- | -------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| Craft dump + `extract-from-craft-dump.py` | `oslo-rodekors/railway-main/terchris/sample-data/` | **Source of truth today** for Railway seeds                                                                                       |
| `2026-03-03-orgunits.json`                | same folder                                        | Visma org structure — reference only                                                                                              |
| `oslo-volunteer-orgs.csv`                 | same folder                                        | 34 Oslo volunteer org units — HR/payroll shaped, not `branchActivities`                                                           |
| Atlas Red Cross ingest                    | `helpers/atlas`                                    | Same JSON dump → `raw.redcross_branch_activities`; maps globals to `service_category_code` for **analytics**, not registration UI |


---

## Options

### Activity mapping (required for CRM export)

#### Option B: CRM ref columns on `railway.activities` (likely v1)

e.g. `crm_branch_id text` (default `D003`), `crm_global_activity_name text`, `crm_local_activity_name text` (nullable if global is enough).

**Pros:** Export reads one row per wizard choice; admin can see/edit CRM target; `registration_activities` unchanged.  
**Cons:** One Railway row → one CRM local; ambiguous cases need product decision (pick default local or split Railway rows).

#### Option C: Junction table `activity_crm_refs`

`activity_id`, `branch_id`, `global_activity_name`, `local_activity_name`, `is_default_for_export boolean`.

**Pros:** One Railway row → multiple CRM locals (e.g. Fellesverket variants); export picks default or sends all linked globals.  
**Cons:** More admin UX; still need CRM write API spec.

#### Option A: Mapping file only — **insufficient alone**

CSV/JSON beside seeds is fine for **drafting** the table, but production export should read from the database, not an orphaned file.

#### Option D: Drive wizard from CRM catalogue — **defer**

Replace Railway activities from `branchActivities` — loses info-meeting copy and flags; only consider if CRM becomes form source of truth.

### CRM export delivery

#### Option F1: Push on submit (webhook / queue)

After `submit_registration` succeeds, async job posts to CRM.

**Pros:** Near real-time for CRM staff.  
**Cons:** Needs retry/idempotency, CRM downtime handling, secrets in UIS.

#### Option F2: Batch export job

Scheduled or admin-triggered; reads unexported registrations.

**Pros:** Simpler failure handling; matches current CSV export mindset.  
**Cons:** Delay before CRM sees data.

#### Option F3: Enriched CSV for CRM import

Extend today's admin CSV with `crm_global_activity_name` / `crm_local_activity_name` columns for semi-automated CRM import.

**Pros:** No CRM write API required for v0.  
**Cons:** Still manual step; not the stated end goal.

### CRM catalogue refresh (inbound, secondary)

Periodic `getOrganizations` fetch → diff against stored refs → admin alert when CRM adds/renames activities.

**Pros:** Mapping stays aligned with CRM master data.  
**Cons:** API credentials; separate from export path.

---

## Initial Findings

1. **Integration is outbound registration sync**, not catalogue analytics. The hard problem is translating `registration_activities.activity_id` into whatever CRM accepts when creating/updating a volunteer record.
2. **The two models still serve different layers.** CRM = master register of branch activities; Railway = info-meeting form with rich copy. They overlap but are not 1:1 — export must use an explicit mapping table/columns, not string matching on `activities.name`.
3. **Oslo CRM is finer-grained locally.** 55 `localActivityName` rows vs 31 Railway choices — export likely needs `**localActivityName`** (or a CRM-specific ID we have not seen yet), not only `globalActivityName`, unless CRM accepts interest at global level only.
4. `**globalActivityName` is the best stable taxonomy key** for drafting mappings; confirm with CRM team whether write API wants global, local, or an internal ID not present in this dump.
5. **Categories stay Railway-only** — omit from CRM payload unless CRM has a separate field.
6. **Likely two PLANs after investigation:**
  - **PLAN-1:** Activity ↔ CRM mapping (schema + seed all 31 rows + admin visibility + validation rules for unmapped activities).
  - **PLAN-2:** Registration export to CRM (API client, retries, audit log, possibly `registrations.exported_at`).
7. **Prior art in Atlas** — same dump for supply analytics; reuse scripts to list globals, not the export integration itself.
8. **JSON stays gitignored** under `/terchris/`; committed Oslo-branch extract optional for CI mapping tests.

---

## Recommendation (investigation phase)

1. **Get CRM write spec** from whoever owns the CRM (endpoint, auth, required fields, activity identifier shape, duplicate-person rules). The `getOrganizations` dump alone does not document writes.
2. **Finalize activity mapping** with Oslo programme owners — especially Fellesverket / Familiesenter / dual «Norsktrening» rows and unmappable tilleggsaktiviteter.
3. **Store mapping in DB (Option B or C)** — required for reliable export; file-only is a staging aid.
4. **Prototype export path:** Option **F3** (enriched CSV) only if CRM API is months away; otherwise **F2** batch before **F1** real-time.
5. **Split implementation plans** — mapping schema first, CRM connector second (depends on API spec).

---

## Next Steps

- Stakeholder confirmed **purpose** (info meeting → Railway → CRM, avoid manual re-entry).
- Obtain **CRM write API** documentation (or confirm import file format CRM already supports).
- Confirm whether export needs `**localActivityName`**, `**globalActivityName`**, or another ID.
- Run scripted diff → `oslo-activity-mapping-draft.csv` (31 rows + CRM columns + confidence).
- Review mapping with Oslo programme staff; resolve low-confidence rows before seeding.
- Decide Option **B** vs **C** based on whether one Railway row must map to multiple CRM locals.
- Create `**PLAN-001-activity-crm-mapping.md`** (schema + seeds + admin).
- Create `**PLAN-002-registration-crm-export.md`** after write API is known.

---

## References


| Topic                           | Location                                                                                       |
| ------------------------------- | ---------------------------------------------------------------------------------------------- |
| Railway data model (ERD)        | [Data model](/docs/contributors/data-model)                                                    |
| Target platform (CRM export)    | [Architecture](/docs/contributors/architecture)                                                |
| DDL                             | `db/03-tables.sql`                                                                             |
| Activity seed                   | `oslo-rodekors/railway-main/terchris/sample-data/02-activity-catalogue.sql`                    |
| Extraction pipeline             | `oslo-rodekors/railway-main/terchris/sample-data/extract-from-craft-dump.py`                   |
| Org API dump (local)            | `terchris/api-getOrganizations-output-21apr26.json`                                            |
| Atlas: same dump, supply ingest | `helpers/atlas/website/docs/ai-developer/plans/completed/PLAN-002-redcross-ingest.md`          |
| Atlas: NGO supply investigation | `helpers/atlas/website/docs/ai-developer/plans/completed/INVESTIGATE-ngo-supply-data-model.md` |


