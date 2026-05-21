# Activity images — sourcing manifest

One image per unique `globalActivityName` from `src/data/branches.json`.

**Resolution at runtime**: `imageFor(globalActivityName)` in `src/lib/category-images.ts` derives the slug and returns `/activities/{slug}.webp`. Missing files fall back to `/activities/_default.webp` via the `<img onError>` handler in the consumers (`hero-content.tsx`, `activity-detail.tsx`).

**File location**: `app-ds/public/activities/{slug}.webp`

**Spec**: WebP, ~800 × 600 (16/10 for cards, ~4/3 for detail page — `object-fit: cover` crops the difference).

---

## Drop these in `public/activities/`

Status legend: 🟢 = sourced and dropped in, 🟡 = sourcing in progress, ⚪ = not started.

Sourcing legend:
- **RK** = Røde Kors official media library (preferred for branded activities)
- **Stock** = Unsplash / Pexels (CC0, generic scenes)
- **AI** = Midjourney / SDXL / DALL-E (for niche / context-specific gaps)

| Status | Slug | globalActivityName | Sourcing | Search term / AI prompt |
|---|---|---|---|---|
| ⚪ | `_default` | _(fallback for unmapped categories)_ | Stock | "volunteer hands together norway", generic warm tone |
| ⚪ | `besokstjeneste` | Besøkstjeneste | RK / Stock | RK media: besøksvenn. Stock: "elderly companion visit home". |
| ⚪ | `besoksvenn-med-hund` | Besøksvenn med hund | Stock | "therapy dog visit elderly nursing home" |
| ⚪ | `vaketjenesten` | Våketjenesten | AI | AI prompt: "hand holding hand in hospital bed, soft window light, calm" |
| ⚪ | `turgruppe` | Turgruppe | Stock | "norwegian hiking group autumn forest" |
| ⚪ | `barnas-rode-kors` | Barnas Røde Kors | RK / Stock | RK media: BARK. Stock: "kids playing outdoor activities norway" |
| ⚪ | `familiesenter` | Familiesenter | Stock | "family center community room norway" |
| ⚪ | `mentorfamilie` | Mentorfamilie | Stock | "mentor family child playing together" |
| ⚪ | `vennefamilie` | Vennefamilie | Stock | "two families having coffee together living room" |
| ⚪ | `familievenn` | Familievenn | Stock | (same family-friendship scene as above) |
| ⚪ | `leksehjelp` | Leksehjelp | Stock | "homework help tutoring teenager scandinavia" |
| ⚪ | `digital-leksehjelp` | Digital leksehjelp | Stock | "laptop tutoring online lesson teen" |
| ⚪ | `ferie-for-alle` | Ferie for alle | Stock | "family vacation cabin norway summer" |
| ⚪ | `kors-paa-halsen` | Kors på Halsen | RK | RK official imagery — branded helpline service |
| ⚪ | `bua` | BUA | Stock | "kids sports gear lending library winter" |
| ⚪ | `arrangement-og-reise` | Arrangement og reise | Stock | "summer camp kids activities outdoors" |
| ⚪ | `treffpunkt-rode-kors-ungdom` | Treffpunkt - Røde Kors Ungdom | RK | Branded "Treffpunkt" / Fellesverket imagery |
| ⚪ | `moteplass-fellesverkene` | Møteplass Fellesverkene | RK | Branded "Fellesverket" interior shot |
| ⚪ | `rode-kors-friluftsliv-og-forstehjelp-roff` | Røde Kors Friluftsliv og Førstehjelp (RØFF) | RK / Stock | RK media: RØFF. Stock: "outdoor first aid training teens forest" |
| ⚪ | `ovrige-aktiviteter-rode-kors-ungdom` | Øvrige aktiviteter -  Røde Kors Ungdom | RK | Generic RK Ungdom shot |
| ⚪ | `gatemegling` | Gatemegling | AI | AI: "two young people talking calmly on bench, peer mediation, urban norway" |
| ⚪ | `habil` | Habil | Stock | "young person driving lessons learner permit norway" |
| ⚪ | `nattevandring` | Nattevandring | Stock | "people walking city street night high-vis vest" |
| ⚪ | `flyktningguide` | Flyktningguide | RK / Stock | RK: flyktningguide. Stock: "diverse pair walking talking norwegian city" |
| ⚪ | `norsktrening` | Norsktrening | Stock | "language practice cafe two people conversation" |
| ⚪ | `spraakgruppe` | Språkgruppe | Stock | "language exchange group community center" |
| ⚪ | `aktiviteter-paa-asylmottak` | Aktiviteter på asylmottak | RK | RK official imagery only — sensitive context |
| ⚪ | `aktiviteter-paa-utlendingsinternat` | Aktiviteter på utlendingsinternat | RK | RK official only — sensitive context |
| ⚪ | `motplasser` | Møteplasser | Stock | "community gathering coffee diverse group" |
| ⚪ | `visitor` | Visitor | AI | AI: "visiting room prison hands neutral lighting" |
| ⚪ | `vitnestotte` | Vitnestøtte | AI | AI: "supportive hand on shoulder courtroom hallway calm" |
| ⚪ | `nettverk-etter-soning` | Nettverk etter soning | AI | AI: "former inmate coffee meeting mentor warm light" |
| ⚪ | `eva` | EVA | RK | RK official only — women's support services |
| ⚪ | `akuttovernatting-for-bostedslose-tilreisende` | Akuttovernatting for bostedsløse tilreisende | RK / AI | AI fallback: "emergency shelter dormitory beds warm light" |
| ⚪ | `doraapner` | Døråpner | AI | AI: "open door warm welcome silhouette helping hand" |
| ⚪ | `kompetansesenter` | Kompetansesenter | Stock | "workshop classroom adult learners norway" |
| ⚪ | `hjelpekorps` | Hjelpekorps | RK / Stock | RK: hjelpekorps. Stock: "search and rescue volunteers norway snow uniformed" |
| ⚪ | `beredskap` | Beredskap | RK / Stock | Stock: "emergency response volunteer vest evacuation" |
| ⚪ | `lokalraad-hjelpekorps` | Lokalråd Hjelpekorps | RK | Same family as hjelpekorps |
| ⚪ | `distriktsraad-hjelpekorps` | Distriktsråd Hjelpekorps | RK | Same family as hjelpekorps |
| ⚪ | `internasjonal-humanitaer-rett` | Internasjonal Humanitær Rett | Stock | "international red cross conference geneva" |
| ⚪ | `administrative-oppgaver` | Administrative oppgaver | Stock | "office volunteer organizing paperwork laptop" |
| ⚪ | `lokalstyre` | Lokalstyre | Stock | "small board meeting community organization" |
| ⚪ | `distriktsstyre` | Distriktsstyre | Stock | "larger meeting boardroom diverse adults" |
| ⚪ | `lokalraad-omsorg` | Lokalråd Omsorg | Stock | "care planning meeting volunteers warm" |
| ⚪ | `mottak-av-frivillige-i-lokalforening` | Mottak av frivillige i lokalforening | Stock | "welcoming new volunteers handshake" |
| ⚪ | `sporadisk-frivillige` | Sporadisk frivillige | Stock | "volunteers helping at event one-off" |
| ⚪ | `opplaering` | Opplæring | Stock | "instructor first aid training course room" |
| ⚪ | `bruktbutikk` | Bruktbutikk | Stock | "thrift store charity shop volunteer norway" |
| ⚪ | `praktiske-tjenester` | Praktiske tjenester | Stock | "volunteers driving van delivering supplies" |
| ⚪ | `blodgiververving` | Blodgiververving | Stock | "blood donation drive promotion booth" |
| ⚪ | `internasjonalt-distriktsamarbeid` | Internasjonalt distriktsamarbeid | Stock | "international cooperation handshake flags" |
| ⚪ | `lokalraad-ungdom` | Lokalråd Ungdom | RK | RK Ungdom imagery |
| ⚪ | `distriktsraad-ungdom` | Distriktsråd Ungdom | RK | RK Ungdom imagery |

> **Auto-extending the list**: if you find a `globalActivityName` in the dataset that isn't in this table, just slugify it (see `slugifyCategory` in `src/lib/category-images.ts` for the rules — æ→ae, ø→o, å→aa, lowercase, non-alphanum → hyphens, collapsed) and drop the matching file in `public/activities/`. No code change needed — the loader is dynamic.

## Process notes

- **RK first**: ask the comms team for press-library access. Their imagery is on-brand and authentic. Likely covers ~30 of these.
- **Sensitive categories** (Visitor, Vitnestøtte, EVA, asylmottak, utlendingsinternat) — only use RK official to avoid mismatched/inappropriate stock photography.
- **AI generation rules of thumb**: scene shots (rooms, hands, landscape) tend to land. Portraits often hit uncanny-valley territory — avoid where possible.
- **Final pass**: once images are dropped in, run the dev server and screenshot the hero card grid — visual regressions (e.g. a tonal mismatch dominating one category) are easier to spot in aggregate than per-card.
