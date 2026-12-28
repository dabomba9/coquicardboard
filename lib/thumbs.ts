// Resized variants of an R2 original at <host>/cards/<name>.<ext>, stored as WebP:
//   thumb: 400px for grids   -> <host>/thumbs/<name>.webp
//   mid:   900px for details -> <host>/mid/<name>.webp
// Pure string helpers, safe to import from client components.
const ORIGINAL = /^(https?:\/\/[^/]+)\/cards\/([^/?#]+)\.(?:jpe?g|png|webp|gif)$/i;

export const THUMB_WIDTH = 400;
export const MID_WIDTH = 900;

export type Variant = "thumb" | "mid";
const DIR: Record<Variant, string> = { thumb: "thumbs", mid: "mid" };
export const VARIANT_WIDTH: Record<Variant, number> = { thumb: THUMB_WIDTH, mid: MID_WIDTH };

export function variantPathFor(originalPath: string, variant: Variant): string | null {
  const m = /^cards\/([^/]+)\.(?:jpe?g|png|webp|gif)$/i.exec(originalPath);
  return m ? `${DIR[variant]}/${m[1]}.webp` : null;
}

export function variantUrlFor(imageUrl: string | null | undefined, variant: Variant): string | null {
  const m = imageUrl ? ORIGINAL.exec(imageUrl) : null;
  return m ? `${m[1]}/${DIR[variant]}/${m[2]}.webp` : null;
}

export const thumbPathFor = (originalPath: string) => variantPathFor(originalPath, "thumb");
export const thumbUrlFor = (imageUrl: string | null | undefined) => variantUrlFor(imageUrl, "thumb");
export const midUrlFor = (imageUrl: string | null | undefined) => variantUrlFor(imageUrl, "mid");
