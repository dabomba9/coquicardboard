// Visible copy for the Michael Jordan hierarchy page: an intro and a short FAQ. Counts come from
// the live tiers so the text can't drift from the catalog.
export type TierCount = { name: string; card_count: number };

export function hierarchyIntro(total: number, tiers: TierCount[]): string {
  const parts = tiers.map((t) => `${t.name} (${t.card_count})`);
  const list = parts.length > 1 ? `${parts.slice(0, -1).join(", ")} and ${parts[parts.length - 1]}` : parts[0] ?? "";
  return (
    `The Michael Jordan card hierarchy ranks ${total} of his most important cards across ${tiers.length} tiers: ${list}. ` +
    `Tier 1 holds the rarest, most iconic cards and Tier ${tiers.length} the broad base that anchors a collection. ` +
    `Every card links to its own page with live eBay prices, and signed-in collectors can mark what they own and watch their progress tier by tier.`
  );
}

export function hierarchyFaq(total: number, tiers: TierCount[]): { q: string; a: string }[] {
  const first = tiers[0];
  return [
    {
      q: "What is the Michael Jordan card hierarchy?",
      a: `It is a ranked map of ${total} essential Michael Jordan cards, sorted into ${tiers.length} tiers from the rarest grails down to the foundational base. It is meant for prioritizing: knowing which cards define the hobby and which to chase first. The original concept comes from Cajun Cardboard; Coqui Cardboard is an independent tracker for working through it.`,
    },
    {
      q: "How many cards are in each tier?",
      a: tiers.map((t, i) => `Tier ${i + 1} (${t.name}) has ${t.card_count}`).join("; ") + `, ${total} in all.`,
    },
    {
      q: "What is the most valuable Jordan card in the hierarchy?",
      a: `The most valuable cards sit in Tier 1${first ? ` (${first.name}, ${first.card_count} cards)` : ""}, where the low-numbered parallels and the cards that define the hobby live. Values move, so each card page shows its current eBay asking prices and price history instead of a fixed number.`,
    },
    {
      q: "How do I use the hierarchy to build a collection?",
      a: "Start with the tier that matches your budget, mark the cards you already own with their grade, and add the ones you are chasing to a want list with a target price. The tracker shows your completion for each tier and flags cards listed at or below your number.",
    },
    {
      q: "Is the tiering official?",
      a: "No. The tiers are editorial: a map for deciding what to collect, not a price guide or a grading standard.",
    },
  ];
}
