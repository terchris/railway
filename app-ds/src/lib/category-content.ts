/**
 * Editorial content for the activity detail page. Keyed by exact
 * `globalActivityName` value from the branches dataset. Branches.json has no
 * descriptions/quotes/requirements, so this is the source of that copy.
 *
 * Coverage: ~10 most-prevalent activity types get tailored content; everything
 * else falls back to `GENERIC_CONTENT`. Adjust copy here without touching the
 * page component.
 */

export type CategoryContent = {
  /** Friendly title shown on the page (e.g. "Besøksvenn" instead of the
   * categorical "Besøkstjeneste"). Defaults to the globalActivityName if
   * omitted. */
  displayTitle?: string
  /** Two short paragraphs describing the activity. */
  description: string[]
  /** Optional pull-quote shown beside the photo. */
  quote?: string
  /** Bullets for "Passer for deg som:" */
  fitsForYou: string[]
  /** Bullets for "Krav for å bli [rolle]:" */
  requirements: string[]
  /** Heading for the requirements section, e.g. "Krav for å bli besøkvenn:". */
  requirementsLabel: string
}

const CONTENT: Record<string, CategoryContent> = {
  "Besøkstjeneste": {
    displayTitle: "Besøksvenn",
    description: [
      "Som besøksvenn blir du koblet med et menneske som av ulike grunner ønsker noen å være sammen med.",
      "Du og den som får besøk bestemmer sammen hva dere skal gjøre — dere kan for eksempel gå tur, spise sammen, gå til butikken eller delta sammen på andre sosiale aktiviteter.",
    ],
    quote: "For en som er ensom kan det ha stor verdi å få besøk",
    fitsForYou: [
      "er en god lytter og samtalepartner",
      "har tid til å møte den du besøker jevnlig",
      "har et åpent og ikke-fordømmende sinn",
    ],
    requirements: ["Inntaksintervju", "Politiattest", "Taushetserklæring"],
    requirementsLabel: "Krav for å bli besøkvenn:",
  },

  "Besøksvenn med hund": {
    displayTitle: "Besøksvenn med hund",
    description: [
      "Sammen med hunden din blir dere et fast besøk for noen som setter pris på dyrekontakt — ofte beboere på sykehjem eller eldre hjemme.",
      "Hunden er hovedpersonen. Du som eier passer på at besøket går trygt for alle parter.",
    ],
    quote: "Hundebesøk gir glede og minner mange aldri har trodd de skulle få igjen",
    fitsForYou: [
      "har en sosial og rolig hund",
      "har tid til regelmessige besøk",
      "kan delta på godkjenningstest for ekvipasjen",
    ],
    requirements: ["Godkjenningstest for hund og fører", "Inntaksintervju", "Taushetserklæring"],
    requirementsLabel: "Krav for å bli besøksvenn med hund:",
  },

  "Hjelpekorps": {
    displayTitle: "Hjelpekorps",
    description: [
      "Hjelpekorpset er Norges største frivillige redningsorganisasjon. Som mannskap stiller du opp i søk- og redningsaksjoner, ved beredskapsvakt på arrangementer og under naturkatastrofer.",
      "Du lærer førstehjelp, søk i bratt og krevende terreng, og hvordan du jobber strukturert i lag.",
    ],
    quote: "Når noen trenger hjelp, så stiller vi",
    fitsForYou: [
      "er fysisk i god form og over 18 år",
      "kan binde deg til regelmessig trening og vakter",
      "har lyst til å lære førstehjelp og redningsteknikk",
    ],
    requirements: [
      "Grunnkurs i førstehjelp og søk-og-redning",
      "Politiattest",
      "Godkjent vandel",
    ],
    requirementsLabel: "Krav for å bli hjelpekorpsmedlem:",
  },

  "Beredskap": {
    displayTitle: "Beredskapsvakt",
    description: [
      "Som beredskapsfrivillig stiller du opp når kommunen eller nødetatene ber om hjelp — ved evakuering, ekstremvær, savnede personer eller andre uforutsette hendelser.",
      "Vakter går på rotasjon, og du møter et fellesskap som er trent på å handle når det gjelder.",
    ],
    fitsForYou: [
      "kan stille på kort varsel",
      "håndterer stress og uoversiktlige situasjoner",
      "er minst 18 år",
    ],
    requirements: ["Beredskapskurs", "Politiattest"],
    requirementsLabel: "Krav for beredskapsvakt:",
  },

  "Barnas Røde Kors": {
    displayTitle: "Barnas Røde Kors (BARK)",
    description: [
      "BARK er en møteplass for barn fra 6 til 13 år, hvor barn med ulike bakgrunner kan møtes på tvers og være med på trygge, kjekke aktiviteter.",
      "Du som frivillig planlegger ukentlige treff sammen med teamet — alt fra friluftsliv til kreative aktiviteter og leker.",
    ],
    quote: "Hos oss skal alle barn få føle seg sett og inkludert",
    fitsForYou: [
      "liker å være sammen med barn",
      "har tid til et fast ukentlig engasjement",
      "er trygg på deg selv og inkluderende",
    ],
    requirements: ["Politiattest", "Inntaksintervju", "Aldersgrense 18 år"],
    requirementsLabel: "Krav for å bli BARK-leder:",
  },

  "Leksehjelp": {
    displayTitle: "Leksehjelper",
    description: [
      "Som leksehjelper bidrar du med faglig støtte til barn, unge eller voksne som trenger en hånd med skolearbeid eller norskinnlæring.",
      "Du trenger ikke være lærer — det viktigste er tålmodighet, gode mellommenneskelige evner og lyst til å hjelpe noen lykkes.",
    ],
    fitsForYou: [
      "er tålmodig og pedagogisk anlagt",
      "har grunnleggende kunnskap i de fagene du vil hjelpe med",
      "kan stille jevnlig — gjerne én gang i uken",
    ],
    requirements: ["Politiattest (ved arbeid med mindreårige)", "Taushetserklæring"],
    requirementsLabel: "Krav for å bli leksehjelper:",
  },

  "Norsktrening": {
    displayTitle: "Norsktrener",
    description: [
      "Som norsktrener møter du voksne som lærer norsk, og hjelper dem å øve i naturlig samtale. Det handler om praktisk språktrening, ikke om grammatikk eller undervisning.",
      "Du blir kjent med mennesker fra hele verden og bidrar til at de raskere blir trygge på norsk i hverdagen.",
    ],
    quote: "Det å snakke norsk med noen er det som virkelig får språket til å sitte",
    fitsForYou: [
      "snakker flytende norsk",
      "er nysgjerrig på andre kulturer",
      "har tid til ukentlige treff",
    ],
    requirements: ["Kort inntakssamtale"],
    requirementsLabel: "Krav for å bli norsktrener:",
  },

  "Flyktningguide": {
    displayTitle: "Flyktningguide",
    description: [
      "Som flyktningguide blir du koblet med en person eller familie som nylig har kommet til Norge. Sammen utforsker dere lokalsamfunnet og blir kjent på en uformell måte.",
      "Du blir et trygt holdepunkt i en helt ny tilværelse — og lærer mye selv på kjøpet.",
    ],
    fitsForYou: [
      "har lyst til å bli kjent med noen fra et annet land",
      "har tid til regelmessige treff over noen måneder",
      "er fordomsfri og åpen",
    ],
    requirements: ["Inntaksintervju", "Taushetserklæring"],
    requirementsLabel: "Krav for å bli flyktningguide:",
  },

  "Møteplasser": {
    displayTitle: "Møteplass-frivillig",
    description: [
      "På Røde Kors' åpne møteplasser kommer folk fra ulike bakgrunner sammen — for en kaffe, en prat, eller en aktivitet sammen. Du som frivillig er vert og bidrar til at alle blir tatt godt imot.",
      "Møteplassene varierer fra språkkafé og kvinnegrupper til seniortreff og familiekvelder.",
    ],
    fitsForYou: [
      "er imøtekommende og inkluderende",
      "trives med å være vert og holde samtalen i gang",
      "kan stille på faste treff",
    ],
    requirements: ["Inntaksintervju"],
    requirementsLabel: "Krav for å bli møteplass-frivillig:",
  },

  "Våketjenesten": {
    displayTitle: "Våketjeneste",
    description: [
      "Som våker sitter du hos mennesker i livets siste fase, slik at ingen skal måtte dø alene. Du gjør ikke noe medisinsk — du er bare til stede.",
      "Det er et stille, men meningsfullt frivillig oppdrag som krever ro, modenhet og evne til å være nær uten å fikse noe.",
    ],
    quote: "Å sitte ved noen i livets siste timer er noe av det mest meningsfulle jeg har gjort",
    fitsForYou: [
      "er en moden og rolig person",
      "kan møte døden uten å vike",
      "er minst 25 år",
    ],
    requirements: [
      "Kurs i våketjeneste",
      "Inntaksintervju",
      "Taushetserklæring",
    ],
    requirementsLabel: "Krav for å bli våker:",
  },
}

const GENERIC_CONTENT: CategoryContent = {
  description: [
    "Som frivillig i denne aktiviteten bidrar du til at Røde Kors kan være til stede der det trengs.",
    "Lokalforeningen vil informere deg mer om hva som inngår i rollen og hvordan du best kan bidra.",
  ],
  fitsForYou: [
    "har tid til å bidra jevnlig",
    "er imøtekommende og pålitelig",
  ],
  requirements: ["Inntaksintervju med lokalforeningen"],
  requirementsLabel: "Krav for rollen:",
}

export function contentFor(globalActivityName: string): CategoryContent {
  return CONTENT[globalActivityName] ?? GENERIC_CONTENT
}
