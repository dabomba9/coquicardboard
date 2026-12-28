// Grid thumbnails: for an R2 original at <host>/cards/<name>.<ext>, a 400px WebP lives at
// <host>/thumbs/<name>.webp. Pure string helpers, safe to import from client components.
const ORIGINAL = /^(https?:\/\/[^/]+)\/cards\/([^/?#]+)\.(?:jpe?g|png|webp|gif)$/i;

export const THUMB_WIDTH = 400;

export function thumbPathFor(originalPath: string): string | null {
  const m = /^cards\/([^/]+)\.(?:jpe?g|png|webp|gif)$/i.exec(originalPath);
  return m ? `thumbs/${m[1]}.webp` : null;
}

export function thumbUrlFor(imageUrl: string | null | undefined): string | null {
  const m = imageUrl ? ORIGINAL.exec(imageUrl) : null;
  return m ? `${m[1]}/thumbs/${m[2]}.webp` : null;
}
