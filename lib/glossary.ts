import { GLOSSARY, type GlossaryTerm } from "@/data/glossary";

export function getTerm(slug: string): GlossaryTerm | undefined {
  return GLOSSARY.find((t) => t.slug === slug);
}

/** Terms in alphabetical order by their displayed name, for the index page. */
export function sortedTerms(): GlossaryTerm[] {
  return [...GLOSSARY].sort((a, b) => a.term.localeCompare(b.term));
}

/** The terms a term points to, dropping any slug that doesn't exist. */
export function relatedTerms(t: GlossaryTerm): GlossaryTerm[] {
  return t.related.map(getTerm).filter((x): x is GlossaryTerm => !!x);
}

/** First letter for grouping, upper-cased ("1/1" style names fall under "#"). */
export function termLetter(t: GlossaryTerm): string {
  const c = t.term.trim().charAt(0).toUpperCase();
  return /[A-Z]/.test(c) ? c : "#";
}
