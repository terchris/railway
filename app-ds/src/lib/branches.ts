import branchesData from "@/data/branches.json"
import { municipalityToCoords } from "./geo"

/** Subset of the Røde Kors branch payload that the hero uses. */
export type RawBranch = {
  branchId: string
  branchName: string
  branchType?: string
  branchStatus?: { isActive?: boolean; isTerminated?: boolean }
  branchLocation?: {
    municipality?: string
    county?: string
    region?: string
    postalAddress?: {
      addressLine1?: string
      postalCode?: string
      postOffice?: string
    }
  }
  communicationChannels?: {
    phone?: string
    email?: string
    web?: string
  }
  branchContacts?: Array<{
    role?: string
    firstName?: string
    lastName?: string
    email?: string
    isVolunteer?: boolean
    isMember?: boolean
    memberNumber?: string
  }>
  branchActivities?: Array<{
    globalActivityName: string
    localActivityName: string
  }>
}

export type ActivityCard = {
  id: string
  branchId: string
  branchName: string
  municipality: string | null
  county: string | null
  region: string | null
  postOffice: string | null
  /** Parsed sub-municipality name (currently only for Oslo). When set, coords
   * resolve to the neighborhood centroid instead of the municipality centroid,
   * so distance sorting within Oslo behaves correctly. */
  neighborhood: string | null
  globalActivityName: string
  localActivityName: string
  /** Coords resolved from neighborhood (if any), else from branch municipality. */
  lat: number | null
  lng: number | null
  /** Pre-lowercased concatenation of all searchable strings. */
  haystack: string
}

/** Oslo neighborhoods that appear in `localActivityName` strings on the Oslo
 * Røde Kors (D003) branch. Matched in this order — first hit wins, so put more
 * specific names before more general ones (e.g. "Søndre Nordstrand" before
 * "Nordstrand"). All entries must also exist in `place-coords.json`. */
const OSLO_NEIGHBORHOODS = [
  "Søndre Nordstrand",
  "Nordre Aker",
  "Vestre Aker",
  "Gamle Oslo",
  "St. Hanshaugen",
  "Hausmanns gate",
  "Stovner",
  "Grorud",
  "Majorstua",
  "Mortensrud",
  "Veitvet",
  "Grønland",
  "Sentrum",
  "Frogner",
  "Grünerløkka",
  "Sagene",
  "Bjerke",
  "Nordstrand",
  "Alna",
  "Ullern",
  "Østensjø",
  "Finnerud",
  "Holmlia",
  "Lambertseter",
  "Bøler",
  "Oppsal",
  "Manglerud",
] as const

/** When the parsed neighborhood is "Sentrum", map to the canonical
 * "Oslo sentrum" lookup entry so coords resolve correctly. */
function osloNeighborhoodLookupName(n: string): string {
  return n === "Sentrum" ? "Oslo sentrum" : n
}

function detectOsloNeighborhood(localActivityName: string): string | null {
  for (const n of OSLO_NEIGHBORHOODS) {
    if (localActivityName.includes(n)) return n
  }
  return null
}

type BranchesEnvelope = { data?: { branches?: RawBranch[] } }

const RAW_BRANCHES: RawBranch[] =
  (branchesData as BranchesEnvelope).data?.branches ?? []

export type ActivityDetail = ActivityCard & {
  /** Single-line postal address from the branch (e.g. "Modumheimen 1, 3340 Åmot"). */
  address: string | null
  /** Branch-level phone number (E.164 or local format from source data). */
  branchPhone: string | null
  /** Branch-level email. */
  branchEmail: string | null
  /** Branch contacts (Leder, Nestleder, etc.). Sorted with Leder first. */
  contacts: Array<{
    role: string
    fullName: string
    email: string | null
  }>
}

const ROLE_ORDER = ["Leder", "Nestleder", "Webredaktør"]

/** Look up a single activity by `id` and enrich it with branch contact info
 * needed for the detail page. Returns `null` if not found. */
export function getActivityDetail(id: string): ActivityDetail | null {
  const dashIdx = id.lastIndexOf("-")
  if (dashIdx < 0) return null
  const branchId = id.slice(0, dashIdx)
  const activityIdx = Number(id.slice(dashIdx + 1))
  if (!Number.isInteger(activityIdx) || activityIdx < 0) return null

  const branch = RAW_BRANCHES.find((b) => b.branchId === branchId)
  if (!branch) return null
  const act = branch.branchActivities?.[activityIdx]
  if (!act) return null

  // Re-derive the same fields as getAllActivities for this one entry. Keep in
  // sync if the flatten logic in getAllActivities changes.
  const municipality = branch.branchLocation?.municipality ?? null
  const county = branch.branchLocation?.county ?? null
  const region = branch.branchLocation?.region ?? null
  const postOffice = branch.branchLocation?.postalAddress?.postOffice ?? null
  const isOslo = municipality?.toLowerCase() === "oslo"
  const neighborhood = isOslo ? detectOsloNeighborhood(act.localActivityName) : null
  const coords = (neighborhood
    ? municipalityToCoords(osloNeighborhoodLookupName(neighborhood))
    : null) ?? municipalityToCoords(municipality)

  const addressLine = branch.branchLocation?.postalAddress?.addressLine1 ?? null
  const postalCode = branch.branchLocation?.postalAddress?.postalCode ?? null
  const address = [addressLine, [postalCode, postOffice].filter(Boolean).join(" ")]
    .filter(Boolean)
    .join(", ") || null

  const contacts =
    (branch.branchContacts ?? [])
      .filter((c) => c.role && (c.firstName || c.lastName))
      .map((c) => ({
        role: c.role!,
        fullName: [c.firstName, c.lastName].filter(Boolean).join(" "),
        email: c.email ?? null,
      }))
      .sort((a, b) => {
        const ai = ROLE_ORDER.indexOf(a.role)
        const bi = ROLE_ORDER.indexOf(b.role)
        if (ai === -1 && bi === -1) return 0
        if (ai === -1) return 1
        if (bi === -1) return -1
        return ai - bi
      })

  return {
    id,
    branchId,
    branchName: branch.branchName,
    municipality,
    county,
    region,
    postOffice,
    neighborhood,
    globalActivityName: act.globalActivityName,
    localActivityName: act.localActivityName,
    lat: coords?.lat ?? null,
    lng: coords?.lng ?? null,
    haystack: "",
    address,
    branchPhone: branch.communicationChannels?.phone || null,
    branchEmail: branch.communicationChannels?.email || null,
    contacts,
  }
}

/** Flatten active branches × activities into one list, one card per pair. */
export function getAllActivities(): ActivityCard[] {
  const out: ActivityCard[] = []
  for (const b of RAW_BRANCHES) {
    if (!b.branchStatus?.isActive) continue
    const acts = b.branchActivities ?? []
    if (acts.length === 0) continue
    const municipality = b.branchLocation?.municipality ?? null
    const county = b.branchLocation?.county ?? null
    const region = b.branchLocation?.region ?? null
    const postOffice = b.branchLocation?.postalAddress?.postOffice ?? null
    const isOslo = municipality?.toLowerCase() === "oslo"
    const municipalityCoords = municipalityToCoords(municipality)
    acts.forEach((act, i) => {
      const neighborhood = isOslo
        ? detectOsloNeighborhood(act.localActivityName)
        : null
      const neighborhoodCoords = neighborhood
        ? municipalityToCoords(osloNeighborhoodLookupName(neighborhood))
        : null
      const coords = neighborhoodCoords ?? municipalityCoords
      out.push({
        id: `${b.branchId}-${i}`,
        branchId: b.branchId,
        branchName: b.branchName,
        municipality,
        county,
        region,
        postOffice,
        neighborhood,
        globalActivityName: act.globalActivityName,
        localActivityName: act.localActivityName,
        lat: coords?.lat ?? null,
        lng: coords?.lng ?? null,
        haystack: [
          b.branchName,
          municipality,
          neighborhood,
          county,
          region,
          postOffice,
          act.globalActivityName,
          act.localActivityName,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase(),
      })
    })
  }
  return out
}

