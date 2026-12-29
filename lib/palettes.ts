// Colour themes. "light" and "dark" are next-themes' own; the retro palettes sit on top of
// one of them (so `dark:` utilities keep working) and override the CSS variables via a
// `data-palette` attribute on <html> (see globals.css). The choice is saved in localStorage.

export const PALETTE_KEY = "cc-palette";

export type ThemeChoice = {
  id: "light" | "dark" | "amber" | "gameboy";
  label: string;
  hint: string;
  /** The next-themes mode this choice runs on. */
  base: "light" | "dark";
  /** Retro palette to apply, if any. */
  palette: "amber" | "gameboy" | null;
  /** Swatch: [background, text, accent] for the picker preview. */
  swatch: [string, string, string];
};

export const THEME_CHOICES: ThemeChoice[] = [
  { id: "light", label: "Light", hint: "Parchment", base: "light", palette: null, swatch: ["#efe6cd", "#2b2415", "#2e8b2e"] },
  { id: "dark", label: "Dark", hint: "Forest night", base: "dark", palette: null, swatch: ["#0b1712", "#e9f1ea", "#5fd35f"] },
  { id: "amber", label: "Amber terminal", hint: "Phosphor glow", base: "dark", palette: "amber", swatch: ["#120a00", "#ffc04d", "#ffb000"] },
  { id: "gameboy", label: "Game Boy", hint: "Four shades of green", base: "light", palette: "gameboy", swatch: ["#c9d6a3", "#0f380f", "#306230"] },
];

export const PALETTE_IDS = ["amber", "gameboy"] as const;
export type PaletteId = (typeof PALETTE_IDS)[number];

export function parsePalette(raw: string | null | undefined): PaletteId | null {
  return (PALETTE_IDS as readonly string[]).includes(raw ?? "") ? (raw as PaletteId) : null;
}

/** Which picker option is active, given next-themes' resolved mode and the saved palette. */
export function activeChoice(resolved: string | undefined, palette: PaletteId | null): ThemeChoice["id"] {
  if (palette) return palette;
  return resolved === "light" ? "light" : "dark";
}
