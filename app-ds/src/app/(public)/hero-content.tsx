"use client"

import Link from "next/link"
import { useEffect, useMemo, useState } from "react"

import {
  Breadcrumbs,
  BreadcrumbsItem,
  BreadcrumbsLink,
  BreadcrumbsList,
  Button,
  Card,
  CardBlock,
  Search,
  Tag,
  Pagination,
  PaginationButton,
  PaginationItem,
  PaginationList,
} from "rk-designsystem"
import {
  Field,
  Heading,
  Label,
  Paragraph,
  Select,
} from "@digdir/designsystemet-react"
import {
  LocationPinIcon,
  MenuElipsisHorizontalIcon,
} from "@navikt/aksel-icons"

import type { ActivityCard } from "@/lib/branches"
import {
  AUDIENCE_LABELS,
  AUDIENCE_ORDER,
  audienceFor,
  type Audience,
} from "@/lib/audience"
import { imageFor } from "@/lib/category-images"
import { haversineKm, resolvePlace, type Place } from "@/lib/geo"

import styles from "./page.module.css"

type Props = {
  activities: ActivityCard[]
}

type RankedCard = { activity: ActivityCard; distanceKm: number | null }

const PAGE_SIZE = 6
/** Hard cap on result count. With ~2000 flattened activities, sorting all by
 * distance leaves the tail wildly far from the user — paginating through "274
 * pages" is meaningless. Cap matches typical search-result UX (10 pages max). */
const MAX_RESULTS = 60

export function HeroContent({ activities }: Props) {
  const [audience, setAudience] = useState<Audience | "">("")
  const [placeQuery, setPlaceQuery] = useState("")
  const [page, setPage] = useState(1)

  /** Snap back to page 1 when filters change so users don't land on an empty
   * page after narrowing the result set. */
  useEffect(() => {
    setPage(1)
  }, [audience, placeQuery])

  const filtered = useMemo(() => {
    const byCategory = audience
      ? activities.filter((a) => audienceFor(a.globalActivityName) === audience)
      : activities

    const query = placeQuery.trim()

    if (query === "") {
      const items: RankedCard[] = byCategory.map((a) => ({
        activity: a,
        distanceKm: null,
      }))
      return {
        items,
        resolvedPlace: null as Place | null,
        anyLocal: false,
        usedSubstringFallback: false,
      }
    }

    const place = resolvePlace(query)

    if (place) {
      /** Resolved query → sort everything by distance ascending. */
      const ranked: RankedCard[] = byCategory.map((a) => {
        const distanceKm =
          a.lat != null && a.lng != null
            ? haversineKm({ lat: place.lat, lng: place.lng }, { lat: a.lat, lng: a.lng })
            : Number.POSITIVE_INFINITY
        return { activity: a, distanceKm: Number.isFinite(distanceKm) ? distanceKm : null }
      })
      ranked.sort((x, y) => {
        const dx = x.distanceKm ?? Number.POSITIVE_INFINITY
        const dy = y.distanceKm ?? Number.POSITIVE_INFINITY
        return dx - dy
      })
      const anyLocal = byCategory.some(
        (a) => a.municipality?.toLowerCase() === place.name.toLowerCase(),
      )
      return {
        items: ranked,
        resolvedPlace: place,
        anyLocal,
        usedSubstringFallback: false,
      }
    }

    /** Place not recognized → fall back to substring match on the haystack. */
    const q = query.toLowerCase()
    const matched = byCategory.filter((a) => a.haystack.includes(q))
    const items: RankedCard[] = (matched.length > 0 ? matched : byCategory).map(
      (a) => ({ activity: a, distanceKm: null }),
    )
    return {
      items,
      resolvedPlace: null as Place | null,
      anyLocal: matched.length > 0,
      usedSubstringFallback: matched.length === 0 && byCategory.length > 0,
    }
  }, [activities, audience, placeQuery])

  const cappedItems = filtered.items.slice(0, MAX_RESULTS)
  const totalPages = Math.max(1, Math.ceil(cappedItems.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const pageStart = (safePage - 1) * PAGE_SIZE
  const visible = cappedItems.slice(pageStart, pageStart + PAGE_SIZE)
  const wasCapped = filtered.items.length > MAX_RESULTS

  const placeDisplay = placeQuery.trim()

  /** Banner cases:
   *  - resolved place + category has no local hit → "Ingen X i Drøbak. Nærmeste tilbud:"
   *  - unresolved place + zero substring matches → "Fant ikke 'asdf'. Viser alle:"
   */
  const showProximityBanner =
    filtered.resolvedPlace != null && !filtered.anyLocal && filtered.items.length > 0
  const showSubstringFallbackBanner = filtered.usedSubstringFallback

  return (
    <>
      <main className={styles.main}>
        <nav aria-label="Brødsmuler" className={styles.breadcrumbs}>
          <Breadcrumbs data-color="neutral">
            <BreadcrumbsList>
              <BreadcrumbsItem>
                <BreadcrumbsLink href="/">Hjem</BreadcrumbsLink>
              </BreadcrumbsItem>
              <BreadcrumbsItem>
                <BreadcrumbsLink aria-current="page">Frivillig</BreadcrumbsLink>
              </BreadcrumbsItem>
            </BreadcrumbsList>
          </Breadcrumbs>
        </nav>

        <section className={styles.hero} aria-labelledby="hero-title">
          <div className={styles.heroText}>
            <Paragraph data-size="md" className={styles.eyebrow}>
              Gi av din tid og gjør en forskjell
            </Paragraph>
            <Heading level={1} data-size="2xl" id="hero-title" className={styles.heading}>
              Bli Frivillig
            </Heading>
          </div>
          <div className={styles.heroMedia}>
            <img
              src="/nationalimg.png"
              alt="Frivillige i Røde Kors i en snødekt skråning"
              className={styles.heroImage}
            />
          </div>
        </section>
      </main>

      <section className={styles.searchSection} aria-labelledby="search-title">
        <div className={styles.searchInner}>
          <Paragraph data-size="md" className={styles.searchIntro}>
            Røde Kors har er bredt spekter av aktiviteter og tilbud for både deltakere og frivillige.
            Aktivitetene finner du først og fremst i din lokalforening nær deg.
          </Paragraph>

          <Heading level={2} data-size="md" id="search-title" className={styles.searchHeading}>
            Finn frivilligoppdrag nær deg
          </Heading>

          <div className={styles.filterRow}>
            <Field>
              <Label>Hvor</Label>
              <Search>
                <Search.Input
                  value={placeQuery}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                    setPlaceQuery(e.target.value)
                  }
                  placeholder="Sted, kommune eller fylke…"
                  aria-label="Filtrer på sted"
                />
                <Search.ClearButton onClick={() => setPlaceQuery("")} />
              </Search>
            </Field>
            <Field>
              <Label>Interesser</Label>
              <Select
                value={audience}
                onChange={(e) => setAudience(e.target.value as Audience | "")}
              >
                <Select.Option value="">Alle interesseområder</Select.Option>
                {AUDIENCE_ORDER.map((a) => (
                  <Select.Option key={a} value={a}>
                    {AUDIENCE_LABELS[a]}
                  </Select.Option>
                ))}
              </Select>
            </Field>
            <Field>
              <Label>Tid</Label>
              {/* Tid har ikke strukturert data i datasettet — visuelt på plass
                * for å matche Figma, men opsjonene gjør ingenting. */}
              <Select defaultValue="">
                <Select.Option value="">Alle tider</Select.Option>
                <Select.Option value="1-time">1 time per uke</Select.Option>
                <Select.Option value="2-3-timer">2-3 timer per uke</Select.Option>
                <Select.Option value="fleksibelt">Fleksibelt</Select.Option>
              </Select>
            </Field>
          </div>

          {showProximityBanner ? (
            <p className={styles.fallbackNote}>
              Ingen aktiviteter
              {audience ? ` for ${AUDIENCE_LABELS[audience].toLowerCase()}` : ""}
              {" "}i {capitalize(placeDisplay)}. Nærmeste tilbud:
            </p>
          ) : null}
          {showSubstringFallbackBanner ? (
            <p className={styles.fallbackNote}>
              Fant ingen aktiviteter som matcher «{placeDisplay}». Viser
              {audience ? ` alle for ${AUDIENCE_LABELS[audience].toLowerCase()}:` : " alle:"}
            </p>
          ) : null}

          {visible.length === 0 ? (
            <p className={styles.emptyState}>
              Ingen aktiviteter tilgjengelige.
            </p>
          ) : (
            <div className={styles.cardGrid}>
              {visible.map(({ activity: a, distanceKm }) => (
                <Card key={a.id}>
                  <CardBlock>
                    <div
                      className={styles.cardImage}
                      role="img"
                      aria-label=""
                      style={{
                        backgroundImage: `url(${imageFor(a.globalActivityName)})`,
                      }}
                    />
                  </CardBlock>
                  <CardBlock>
                    <div className={styles.cardTags}>
                      {/* Behov = "need" / "recruiting". Universal for this dataset since
                        * branches.json has no `needs_volunteers` flag — every listed
                        * activity is by definition open. Drop this if richer status
                        * data lands later. */}
                      <Tag data-color="neutral">Behov</Tag>
                      <Tag>{a.globalActivityName}</Tag>
                    </div>
                    <Heading level={3} data-size="xs" className={styles.cardTitle}>
                      {a.localActivityName}
                    </Heading>
                  </CardBlock>
                  <CardBlock>
                    <ul className={styles.cardMeta}>
                      {(a.neighborhood || a.municipality || a.county) ? (
                        <li className={styles.metaRow}>
                          <LocationPinIcon aria-hidden fontSize="1.25rem" />
                          <span>
                            {[a.neighborhood, a.municipality, a.county]
                              .filter(Boolean)
                              .filter((v, i, arr) => arr.indexOf(v) === i)
                              .join(", ")}
                          </span>
                        </li>
                      ) : null}
                      {a.branchName ? (
                        <li className={styles.metaRow}>
                          <span className={styles.metaBranch}>{a.branchName}</span>
                        </li>
                      ) : null}
                      {distanceKm != null && filtered.resolvedPlace ? (
                        <li className={styles.metaRow}>
                          <span className={styles.distancePill}>
                            {isLocalTo(a, filtered.resolvedPlace)
                              ? `I ${capitalize(placeDisplay)}`
                              : `≈ ${formatKm(distanceKm)} fra ${capitalize(placeDisplay)}`}
                          </span>
                        </li>
                      ) : null}
                    </ul>
                  </CardBlock>
                  <CardBlock>
                    <div className={styles.cardFooter}>
                      <Button asChild>
                        {/* Card → detail page (info first). The "Meld deg inn"
                          * button on the detail page is what carries the user
                          * forward to /skjema. */}
                        <Link href={`/aktivitet/${encodeURIComponent(a.id)}`}>
                          Bidra
                        </Link>
                      </Button>
                      <button type="button" className={styles.menuButton} aria-label="Flere valg">
                        <MenuElipsisHorizontalIcon aria-hidden fontSize="1.25rem" />
                      </button>
                    </div>
                  </CardBlock>
                </Card>
              ))}
            </div>
          )}

          {wasCapped ? (
            <p className={styles.capNote}>
              Viser de {MAX_RESULTS} mest relevante av {filtered.items.length} treff.
              Bruk filterene over for å snevre inn.
            </p>
          ) : null}

          {totalPages > 1 ? (
            <Pagination aria-label="Bla i sider" className={styles.pagination}>
              <PaginationList>
                <PaginationItem>
                  <PaginationButton
                    aria-label="Forrige side"
                    disabled={safePage === 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    ‹ Forrige
                  </PaginationButton>
                </PaginationItem>
                <PaginationItem>
                  <PaginationButton aria-current="page">
                    Side {safePage} av {totalPages}
                  </PaginationButton>
                </PaginationItem>
                <PaginationItem>
                  <PaginationButton
                    aria-label="Neste side"
                    disabled={safePage === totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  >
                    Neste ›
                  </PaginationButton>
                </PaginationItem>
              </PaginationList>
            </Pagination>
          ) : null}
        </div>
      </section>
    </>
  )
}

/** Distance formatter: "0.8 km" for sub-kilometer, "12 km" for short, "240 km"
 * for long. Avoids showing decimal noise on long distances. */
function formatKm(km: number): string {
  if (km < 1) return `${km.toFixed(1)} km`
  if (km < 10) return `${km.toFixed(1)} km`
  return `${Math.round(km)} km`
}

/** A branch is "local" to the user's query when its municipality (or, for
 * Oslo, its parsed neighborhood) matches the resolved place. Coords alone
 * aren't enough — both endpoints use centroids, so haversine yields 0 for
 * same-municipality/same-neighborhood pairs and we'd label it as "0.0 km". */
function isLocalTo(a: ActivityCard, place: Place): boolean {
  const placeName = place.name.toLowerCase()
  /** Resolve "Oslo sentrum" ↔ "Sentrum" so user query and stored neighborhood
   * match each other regardless of which form was used. */
  const placeAliases = [placeName, placeName === "oslo sentrum" ? "sentrum" : null]
    .filter(Boolean) as string[]
  if (a.neighborhood && placeAliases.includes(a.neighborhood.toLowerCase())) return true
  if (a.municipality && placeAliases.includes(a.municipality.toLowerCase())) return true
  return false
}

/** Capitalize the first letter so user queries like "drøbak" render as
 * "Drøbak" in card labels. */
function capitalize(s: string): string {
  if (!s) return s
  return s.charAt(0).toUpperCase() + s.slice(1)
}
