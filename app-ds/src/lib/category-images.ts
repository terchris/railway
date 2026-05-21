/**
 * Per-category image resolution. Slug is derived from `globalActivityName` so
 * the lookup works for any value in the dataset, including categories that
 * don't have editorial copy in category-content.ts.
 *
 * Drop image files at `app-ds/public/activities/{slug}.webp` to populate.
 * Missing files fall back to `_default.webp` via the consumer's onError
 * handler.
 */

/**
 * Convert a globalActivityName into a URL-safe slug.
 *
 * - Norwegian diacritics → ASCII (æ→ae, ø→o, å→aa)
 * - Lowercase
 * - Strip punctuation
 * - Whitespace + remaining special chars collapsed to single hyphens
 *
 * Examples:
 *   "Besøkstjeneste"                                 → "besokstjeneste"
 *   "Besøksvenn med hund"                            → "besoksvenn-med-hund"
 *   "Røde Kors Friluftsliv og Førstehjelp (RØFF)"    → "rode-kors-friluftsliv-og-forstehjelp-roff"
 *   "Øvrige aktiviteter -  Røde Kors Ungdom"         → "ovrige-aktiviteter-rode-kors-ungdom"
 *   "Kors på Halsen"                                 → "kors-paa-halsen"
 */
export function slugifyCategory(globalActivityName: string): string {
  return globalActivityName
    .toLowerCase()
    .replace(/æ/g, "ae")
    .replace(/ø/g, "o")
    .replace(/å/g, "aa")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
}

/** Resolve a globalActivityName to its image path. Always returns a path —
 * the actual file may or may not exist. Consumers using `background-image`
 * degrade gracefully (missing file = background color shows). JPEG extension
 * because the images are sourced from Flickr via loremflickr (returns JPEG). */
export function imageFor(globalActivityName: string): string {
  return `/activities/${slugifyCategory(globalActivityName)}.jpg`
}

/** Placeholder shown when no category-specific image is available. */
export const FALLBACK_IMAGE = "/activities/_default.jpg"
