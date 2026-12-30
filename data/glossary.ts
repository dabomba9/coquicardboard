// Trading-card glossary. Plain definitions of the terms collectors search for, written to stand
// alone and to link back into the catalogs and guides. Add entries here; the pages, the sitemap and
// the footer pick them up. Keep claims to things that are generally true of the hobby, and prefer
// examples that come from this site's own catalog and guides.
export type GlossaryTerm = {
  slug: string;
  term: string; // as written in a sentence ("refractor")
  question: string; // page heading and title
  short: string; // the one-paragraph answer, shown first
  body: string[]; // further paragraphs
  related: string[]; // other term slugs
  links?: { href: string; label: string }[]; // where to see it on this site
};

export const GLOSSARY: GlossaryTerm[] = [
  {
    slug: "rookie-card",
    term: "rookie card",
    question: "What is a rookie card?",
    short:
      "A rookie card is a player's first widely released, officially licensed trading card from a major set, often marked “RC” on modern cards. Collectors treat it as the card that marks the start of the player's career in the hobby.",
    body: [
      "Because there is only one beginning, a player's rookie card is usually the one collectors want most, and it often sets the baseline for the player's other cards. What counts as a rookie card is a convention, not a law: different collectors and sets draw the line differently, for example around draft-pick or minor-league issues, which is why checklists note which cards are the accepted rookies.",
      "On this site, Michael Jordan's rookie cards are the 1984 Star #101 and the 1986 Fleer #57. Roberto Clemente's Topps rookie is the 1955 #164, Harmon Killebrew's is the 1955 Topps #124, and Kobe Bryant's rookie year is 1996–97, with cards such as the Topps Chrome #138.",
    ],
    related: ["base-card", "parallel", "card-hierarchy"],
    links: [
      { href: "/mj-hierarchy", label: "Michael Jordan hierarchy (includes both rookies)" },
      { href: "/guides/roberto-clemente-topps-run", label: "Roberto Clemente on Topps, 1955–1973" },
    ],
  },
  {
    slug: "base-card",
    term: "base card",
    question: "What is a base card?",
    short:
      "A base card is one of the standard cards that make up the main checklist of a set. It is the ordinary version of a card, before any parallels, inserts or special editions are layered on top.",
    body: [
      "Base cards are the most common cards in a set and usually the easiest to find. A set's other cards are described relative to them: a parallel is a variant of a base card, while an insert is a card that is not part of the base checklist at all.",
      "Base does not always mean cheap. For older sets, or for a player's rookie year, the base card can be the valuable one, because most copies did not survive in good condition.",
    ],
    related: ["parallel", "insert", "rookie-card"],
  },
  {
    slug: "parallel",
    term: "parallel",
    question: "What is a parallel card?",
    short:
      "A parallel is a variant of a base card with the same photo and card number but a different finish, color or border. Parallels are printed in smaller numbers than the base version, and many are serial numbered.",
    body: [
      "Manufacturers use parallels to give collectors something to chase inside a set they already know. The usual differences are the foil or color treatment, and the rarer the parallel the higher it tends to sit in a set's pecking order. Refractors are one common family of parallels.",
      "Parallels often come in a ladder, where each step is rarer than the last. The 1997 Flair Showcase Legacy Collection is an example: its Rows 0 through 3 form a ladder of versions of the same card. Several Michael Jordan parallels from the late 1990s sit in Tier 1 of the hierarchy.",
    ],
    related: ["base-card", "refractor", "serial-numbered-card", "insert"],
    links: [{ href: "/guides/every-tier-1-jordan-card", label: "Every Tier 1 Jordan card" }],
  },
  {
    slug: "insert",
    term: "insert",
    question: "What is an insert card?",
    short:
      "An insert is a card that is not part of a set's base checklist. Inserts come from special sub-sets with their own designs and names, and they are found in packs at lower odds than base cards.",
    body: [
      "Inserts are how manufacturers add themes, subjects and eye-catching designs to a product: a tribute to a player's season, a die-cut design, a memorabilia or autograph series. Some inserts are common, but the better ones are scarce on purpose.",
      "An insert can also have its own parallels. A single insert subset might exist as a regular version, a numbered version and a one-of-one, each worth a different amount. That is why a card's full name on this site includes the insert or parallel name, not just the set.",
    ],
    related: ["base-card", "parallel", "serial-numbered-card"],
    links: [{ href: "/vault", label: "Browse the Jordan Vault" }],
  },
  {
    slug: "refractor",
    term: "refractor",
    question: "What is a refractor card?",
    short:
      "A refractor is a parallel with a reflective, rainbow-like finish that catches the light. The refractor treatment began in the early 1990s with Topps Finest and is now used by many brands.",
    body: [
      "A refractor is the shiny version of a card that also exists in a regular, non-reflective form. Over time brands added their own names and tiers for the effect, and many refractor-style cards are serial numbered.",
      "Brand-specific names matter when you search. The Bowman's Best Atomic Refractor and the Finest Bronze Refractor are both in Kobe Bryant's 1996–97 rookie-year Black Mamba tier on this site, and Topps Chrome has both a base card and a Refractor of the same design.",
    ],
    related: ["parallel", "serial-numbered-card", "rookie-card"],
    links: [{ href: "/guides/black-mamba-tier-kobe-grails", label: "The Black Mamba tier: Kobe Bryant's 22 grails" }],
  },
  {
    slug: "serial-numbered-card",
    term: "serial-numbered card",
    question: "What does /25 mean on a card?",
    short:
      "A number such as /25 means the card is serial numbered and only 25 copies of it were made. A stamp like 7/25 says this particular card is the seventh of those 25.",
    body: [
      "The number after the slash is the print run, and it is the clearest scarcity signal in the hobby. A lower print run means fewer copies, which generally means more collector demand per card. Numbering is usually stamped in foil or printed on the front or back of the card.",
      "Not every scarce card is numbered. Short prints and older cards can be rare without a printed number, so an unnumbered card's real supply is harder to know. In the Michael Jordan hierarchy's Tier 1, 23 of the 27 cards carry a stated print run, from /150 down to /5.",
    ],
    related: ["one-of-one", "short-print", "parallel"],
    links: [{ href: "/mj-hierarchy", label: "Michael Jordan hierarchy (filter by serial numbered)" }],
  },
  {
    slug: "one-of-one",
    term: "one-of-one",
    question: "What is a 1/1 (one-of-one) card?",
    short:
      "A 1/1, or one-of-one, is a card of which only a single copy exists. It is written as 1/1 and is the scarcest a numbered card can be.",
    body: [
      "One-of-ones show up as top-tier parallels, special signatures or printing plates. Because there is only one, every 1/1 is a unique collectible and prices are set one sale at a time, not by a market of comparable copies.",
      "An example is the Upper Deck Exquisite Logoman dual autograph of Kobe Bryant and Magic Johnson, which is numbered 1/1. This site's hierarchies leave one-of-ones out, because with no market of comparable copies they cannot be ranked by price.",
    ],
    related: ["serial-numbered-card", "autograph-card", "parallel"],
    links: [{ href: "/guides/black-mamba-tier-kobe-grails", label: "The Black Mamba tier: Kobe Bryant's 22 grails" }],
  },
  {
    slug: "short-print",
    term: "short print",
    question: "What is a short print (SP)?",
    short:
      "A short print, or SP, is a card printed in smaller numbers than the other cards in the same set. Short prints are usually not serial numbered, so how scarce they are is often known only approximately.",
    body: [
      "The short print is a quirk of how some sheets were printed: a few cards in a set appear less often than the rest. Collectors recognize them from checklists and price guides, and they are often the key cards for completing a set.",
      "On this site, the 1963 Topps Harmon Killebrew #500 is marked as a short print. Because there is no stamped print run, a short print's rarity shows up in how rarely it appears for sale, not in a number on the card.",
    ],
    related: ["serial-numbered-card", "base-card", "parallel"],
    links: [{ href: "/guides/harmon-killebrew-topps-run", label: "Harmon Killebrew on Topps, 1955–1975" }],
  },
  {
    slug: "autograph-card",
    term: "autograph card",
    question: "What is an autograph card?",
    short:
      "An autograph card is a card that was signed as part of its manufacture and issued in packs. It is different from a card the player signed later, which a third party would need to authenticate.",
    body: [
      "Manufacturers distinguish two ways of signing. An on-card autograph is signed directly on the card; a sticker autograph is signed on a clear label that is stuck onto the card. Many collectors prefer on-card signatures, though a great player's sticker auto can still be highly valued.",
      "Most autograph cards are also serial numbered. Autographs are left out of this site's hierarchies, which rank the cards themselves, but modern Kobe autographs such as the Panini Immaculate Autographed Patches at /100 and the Flawless Patch Autographs at /25 are all serial numbered.",
    ],
    related: ["memorabilia-card", "serial-numbered-card", "one-of-one"],
    links: [{ href: "/mamba-hierarchy", label: "Kobe Bryant: Mamba hierarchy" }],
  },
  {
    slug: "memorabilia-card",
    term: "memorabilia card",
    question: "What is a memorabilia (relic or patch) card?",
    short:
      "A memorabilia card, also called a relic or patch card, has a small piece of material embedded in it, such as fabric from a jersey. A patch is a larger or more distinctive piece than a plain swatch.",
    body: [
      "The embedded piece is described on the card as game-used, event-worn or simply a swatch, and those labels matter: game-used material is usually valued above material from a photo shoot or a manufacturer's stock.",
      "Memorabilia and autographs are often combined on one card, and those combinations are among the most sought after modern cards. On this site, abbreviations like MEM and the word Materials in a card's name point to this kind of card.",
    ],
    related: ["autograph-card", "serial-numbered-card", "insert"],
  },
  {
    slug: "raw-card",
    term: "raw card",
    question: "What is a raw card?",
    short:
      "A raw card is one that has not been graded by a professional grading company. It is just a card, usually kept in a sleeve or holder, and its condition is judged by the buyer.",
    body: [
      "Raw cards are cheaper and more flexible, since there is no grading fee, and they are the right way to enjoy a card you plan to keep. But because condition is a seller's description, raw prices usually sit well below the graded price of the same card.",
      "If you track a collection, record raw and graded copies separately: the same card can be worth very different amounts depending on the grade.",
    ],
    related: ["grading-companies", "base-card"],
    links: [{ href: "/guides/raw-vs-graded", label: "Raw vs graded: how to record your copies" }],
  },
  {
    slug: "grading-companies",
    term: "grading company",
    question: "What are PSA, BGS and SGC?",
    short:
      "PSA, BGS and SGC are the major services that authenticate trading cards and assign them a condition grade, then seal the card in a protective holder. A grade is a number that summarizes how well the card has survived.",
    body: [
      "PSA grades on a scale from 1 to 10, and a PSA 10 is called Gem Mint. BGS, from Beckett, also grades up to 10, uses half-point steps and reports four sub-grades: centering, corners, edges and surface. SGC is another widely used grader.",
      "A graded card has a certification number you can look up with the company, and prices vary by company and by grade. A PSA 10 of a key card can be worth many times the raw version. This tracker lets you record the company, grade and certification number for each copy you own.",
    ],
    related: ["raw-card", "rookie-card"],
    links: [{ href: "/guides/raw-vs-graded", label: "Raw vs graded: how to record your copies" }],
  },
  {
    slug: "card-hierarchy",
    term: "card hierarchy",
    question: "What is a card hierarchy?",
    short:
      "A card hierarchy is a ranked map of a player's most important cards, sorted into tiers by rarity and significance. It helps a collector decide which cards define the hobby for that player and which to go after first.",
    body: [
      "Instead of treating every card as equal, a hierarchy puts the grails at the top and the foundational cards at the base, so progress through it is easy to measure. The concept of the Michael Jordan hierarchy comes from Cajun Cardboard.",
      "Coqui Cardboard tracks the Michael Jordan hierarchy (378 cards in four tiers), plus a Kobe Bryant Mamba hierarchy (163 cards in four tiers). Tiering is editorial: a map for prioritizing, not a price guide.",
    ],
    related: ["rookie-card", "serial-numbered-card", "parallel"],
    links: [
      { href: "/mj-hierarchy", label: "The Michael Jordan hierarchy" },
      { href: "/guides/understanding-the-mj-hierarchy", label: "Understanding the Michael Jordan hierarchy" },
    ],
  },
];
