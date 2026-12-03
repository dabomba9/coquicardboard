import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import type { Holding } from "@/lib/types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatUsd(cents: number | null | undefined): string {
  if (cents == null) return "—";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: cents % 100 === 0 ? 0 : 2,
  }).format(cents / 100);
}

export function gradeKey(
  condition: "raw" | "graded",
  company: string | null,
  grade: number | null
): string {
  if (condition === "graded" && company && grade != null) {
    return `${company}${grade}`;
  }
  return "raw";
}

/**
 * The same rule, for a holding row.
 *
 * This used to exist three times in TypeScript — here, in lib/analytics and a
 * private copy in lib/portfolio — plus once more in SQL as
 * public.holding_grade_key. The SQL copy drifted: to_char(10, 'FM999990.9')
 * leaves a trailing point, so it produced "PSA10." against card_prices' "PSA10"
 * and graded holdings fell through to the raw price, a $75,000 card reading
 * $1,500 (migration 0013). Three copies agreeing and one not is exactly how
 * that hides.
 *
 * One rule in TypeScript now. The SQL one cannot share this code, so
 * tests/grade-key.test.ts pins the format both sides have to produce.
 */
export function holdingGradeKey(
  h: Pick<Holding, "condition_type" | "grading_company" | "grade">
): string {
  return gradeKey(h.condition_type, h.grading_company, h.grade);
}

export function gradeLabel(
  condition: "raw" | "graded",
  company: string | null,
  grade: number | null
): string {
  if (condition === "graded" && company && grade != null) {
    return `${company} ${grade}`;
  }
  return "Raw";
}

// Per-tier accent classes mapped onto the JRPG loot-rarity palette
// (gold / purple / blue / green = legendary / epic / rare / common). Colors are
// theme-aware CSS vars defined in app/globals.css. Same {bg,text,ring,bar} shape
// as before so every consumer (hierarchy, card-thumb, card detail) is unchanged.
// `bg` uses a pre-mixed translucent var to avoid Tailwind opacity-on-var pitfalls.
export const TIER_COLORS: Record<
  number,
  { bg: string; text: string; ring: string; bar: string }
> = {
  1: { bg: "bg-[var(--tier-1-bg)]", text: "text-[var(--tier-1)]", ring: "ring-[var(--tier-1)]", bar: "bg-[var(--tier-1)]" },
  2: { bg: "bg-[var(--tier-2-bg)]", text: "text-[var(--tier-2)]", ring: "ring-[var(--tier-2)]", bar: "bg-[var(--tier-2)]" },
  3: { bg: "bg-[var(--tier-3-bg)]", text: "text-[var(--tier-3)]", ring: "ring-[var(--tier-3)]", bar: "bg-[var(--tier-3)]" },
  4: { bg: "bg-[var(--tier-4-bg)]", text: "text-[var(--tier-4)]", ring: "ring-[var(--tier-4)]", bar: "bg-[var(--tier-4)]" },
};
