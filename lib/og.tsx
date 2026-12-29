import { ImageResponse } from "next/og";
import { COQUI_GLYPH, GLYPH_W, GLYPH_H } from "@/lib/coqui-glyph-data";
import { isOgImageType, truncate } from "@/lib/og-data";

// Shared Open Graph share-card renderer. Every route segment with an
// `opengraph-image.tsx` calls this, so all social cards stay one brand.

export const OG_SIZE = { width: 1200, height: 630 };
export const OG_CONTENT_TYPE = "image/png";

// Taíno coquí brand glyph (same bitmap as the favicon/nav mark), embedded as an SVG
// data URI so the OG renderer (Satori) can draw it as an <img>. Monochrome accent green.
const ACCENT = "#5fd35f";
function glyphSvg(px: number) {
  let rects = "";
  COQUI_GLYPH.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      if (row[x] === "1") rects += `<rect x='${x * px}' y='${y * px}' width='${px}' height='${px}' fill='${ACCENT}'/>`;
    }
  });
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='${GLYPH_W * px}' height='${GLYPH_H * px}' shape-rendering='crispEdges'>${rects}</svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

/**
 * The site-wide card: big wordmark over the glyph. Used for `/`.
 */
export function brandOgImage(subtitle: string) {
  return new ImageResponse(
    (
      <div style={shell}>
        {/* eslint-disable-next-line @next/next/no-img-element -- Satori renders this to a
            PNG; next/image does not exist inside ImageResponse. */}
        <img src={glyphSvg(8)} width={GLYPH_W * 8} height={GLYPH_H * 8} alt="" />
        <div style={{ display: "flex", gap: 18, marginTop: 28, fontSize: 84, fontWeight: 800, letterSpacing: -2 }}>
          <span style={{ color: ACCENT }}>COQUI</span>
          <span>CARDBOARD</span>
        </div>
        <div style={{ marginTop: 8, fontSize: 30, color: "#8ba596" }}>{subtitle}</div>
      </div>
    ),
    { ...OG_SIZE }
  );
}

/**
 * A catalog card: small wordmark, the catalog's name, and its counts. `subtitle`
 * is optional because the callers fetch counts from the database — a share image
 * that renders without stats beats one that fails to render at all.
 */
export function catalogOgImage(title: string, subtitle?: string) {
  return new ImageResponse(
    (
      <div style={{ ...shell, alignItems: "flex-start", justifyContent: "center", padding: "0 84px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          {/* eslint-disable-next-line @next/next/no-img-element -- see above */}
          <img src={glyphSvg(3)} width={GLYPH_W * 3} height={GLYPH_H * 3} alt="" />
          <div style={{ display: "flex", gap: 8, fontSize: 28, fontWeight: 700, letterSpacing: 1 }}>
            <span style={{ color: ACCENT }}>COQUI</span>
            <span>CARDBOARD</span>
          </div>
        </div>
        <div style={{ marginTop: 30, fontSize: 76, fontWeight: 800, letterSpacing: -2, lineHeight: 1.05, maxWidth: 940 }}>
          {title}
        </div>
        {subtitle && <div style={{ marginTop: 20, fontSize: 34, color: "#8ba596" }}>{subtitle}</div>}
        <div style={{ marginTop: 34, fontSize: 24, color: ACCENT }}>coquicardboard.com</div>
      </div>
    ),
    { ...OG_SIZE }
  );
}

/**
 * Fetches a card image and returns it as a data URI, or null if it can't be used. Done up
 * front because an image Satori can't draw (WebP, a 404, a huge file) fails while the PNG is
 * streaming, after any try/catch around the renderer has already returned.
 */
export async function fetchImageDataUri(url: string, maxBytes = 2_500_000): Promise<string | null> {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(4000) });
    const type = res.headers.get("content-type");
    if (!res.ok || !isOgImageType(type)) return null;
    const buf = await res.arrayBuffer();
    if (buf.byteLength === 0 || buf.byteLength > maxBytes) return null;
    return `data:${type!.split(";")[0]};base64,${Buffer.from(buf).toString("base64")}`;
  } catch {
    return null;
  }
}

const CARD_W = 220;
const CARD_H = 308; // trading-card ratio 2.5 x 3.5

function cardFrame(src: string, w = CARD_W, h = CARD_H): React.ReactElement {
  return (
    <div style={{ display: "flex", width: w, height: h, border: "4px solid #1f3a2b", background: "#12241b", boxShadow: "8px 8px 0 #060d09" }}>
      {/* eslint-disable-next-line @next/next/no-img-element -- see above */}
      <img src={src} width={w - 8} height={h - 8} alt="" style={{ objectFit: "cover" }} />
    </div>
  );
}

/**
 * A collector's profile card: name, level and count on the left, up to four of their rarest
 * pictured cards on the right. `images` are data URIs from fetchImageDataUri.
 */
export function profileOgImage({ name, subtitle, detail, images }: { name: string; subtitle: string; detail?: string; images: string[] }) {
  const shown = images.slice(0, 4);
  return new ImageResponse(
    (
      <div style={{ ...shell, flexDirection: "row", alignItems: "center", justifyContent: "space-between", padding: "0 72px" }}>
        <div style={{ display: "flex", flexDirection: "column", maxWidth: shown.length ? 560 : 1000 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            {/* eslint-disable-next-line @next/next/no-img-element -- see above */}
            <img src={glyphSvg(3)} width={GLYPH_W * 3} height={GLYPH_H * 3} alt="" />
            <div style={{ display: "flex", gap: 8, fontSize: 26, fontWeight: 700, letterSpacing: 1 }}>
              <span style={{ color: ACCENT }}>COQUI</span>
              <span>CARDBOARD</span>
            </div>
          </div>
          <div style={{ marginTop: 34, fontSize: 68, fontWeight: 800, letterSpacing: -2, lineHeight: 1.05 }}>{truncate(name, 26)}</div>
          <div style={{ marginTop: 18, fontSize: 36, color: ACCENT }}>{subtitle}</div>
          {detail && <div style={{ marginTop: 10, fontSize: 28, color: "#8ba596" }}>{truncate(detail, 60)}</div>}
          <div style={{ marginTop: 30, fontSize: 24, color: "#8ba596" }}>coquicardboard.com</div>
        </div>
        {shown.length > 0 && (
          <div style={{ display: "flex", gap: 0, alignItems: "center" }}>
            {shown.map((src, i) => (
              <div key={i} style={{ display: "flex", marginLeft: i === 0 ? 0 : shown.length > 2 ? -90 : -40, transform: `rotate(${(i - (shown.length - 1) / 2) * 5}deg)` }}>
                {cardFrame(src, shown.length > 2 ? 200 : 240, shown.length > 2 ? 280 : 336)}
              </div>
            ))}
          </div>
        )}
      </div>
    ),
    { ...OG_SIZE }
  );
}

export type CompareOgCol = { name: string; price: string | null; image: string | null };

/** Two or three cards side by side with their names and headline prices. */
export function compareOgImage(cols: CompareOgCol[]) {
  const three = cols.length > 2;
  const w = three ? 200 : 240;
  const h = three ? 280 : 336;
  return new ImageResponse(
    (
      <div style={{ ...shell, justifyContent: "flex-start", padding: "44px 56px" }}>
        <div style={{ display: "flex", width: "100%", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            {/* eslint-disable-next-line @next/next/no-img-element -- see above */}
            <img src={glyphSvg(3)} width={GLYPH_W * 3} height={GLYPH_H * 3} alt="" />
            <div style={{ display: "flex", gap: 8, fontSize: 26, fontWeight: 700, letterSpacing: 1 }}>
              <span style={{ color: ACCENT }}>COQUI</span>
              <span>CARDBOARD</span>
            </div>
          </div>
          <div style={{ fontSize: 34, fontWeight: 800, color: ACCENT, letterSpacing: 2 }}>COMPARE</div>
        </div>
        <div style={{ display: "flex", flex: 1, width: "100%", alignItems: "center", justifyContent: "center", gap: three ? 36 : 64, marginTop: 10 }}>
          {cols.map((c, i) => (
            <div key={i} style={{ display: "flex", flexDirection: "column", alignItems: "center", width: three ? 330 : 400 }}>
              {c.image ? cardFrame(c.image, w, h) : (
                <div style={{ display: "flex", width: w, height: h, alignItems: "center", justifyContent: "center", border: "4px solid #1f3a2b", background: "#12241b", color: "#8ba596", fontSize: 26 }}>No image</div>
              )}
              <div style={{ marginTop: 22, fontSize: three ? 22 : 26, fontWeight: 700, textAlign: "center", lineHeight: 1.2 }}>{truncate(c.name, three ? 40 : 48)}</div>
              <div style={{ marginTop: 6, fontSize: three ? 28 : 34, color: c.price ? ACCENT : "#8ba596" }}>{c.price ?? "No recent price"}</div>
            </div>
          ))}
        </div>
      </div>
    ),
    { ...OG_SIZE }
  );
}

const shell: React.CSSProperties = {
  width: "100%",
  height: "100%",
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  justifyContent: "center",
  background: "#0b1712",
  color: "#e9f1ea",
  // Faux pixel grid backdrop.
  backgroundImage:
    "linear-gradient(rgba(95,211,95,0.06) 2px, transparent 2px), linear-gradient(90deg, rgba(95,211,95,0.06) 2px, transparent 2px)",
  backgroundSize: "32px 32px",
};

/**
 * The small embeddable progress badge (480×96): glyph and wordmark, "owned / total" for one catalog and a
 * segmented bar. With no data it's the plain brand badge, so a pasted badge never shows a broken image.
 */
export const BADGE_SIZE = { width: 480, height: 96 };

export function badgeImage(b: { label: string; owned: number; total: number; pct: number } | null) {
  const SEG = 20;
  const filled = b ? Math.round((b.pct / 100) * SEG) : 0;
  return new ImageResponse(
    (
      <div style={{ display: "flex", width: "100%", height: "100%", background: "#0b1712", color: "#e8f2ea", border: `3px solid ${ACCENT}`, padding: "10px 16px", alignItems: "center", gap: 14, fontFamily: "sans-serif" }}>
        {/* eslint-disable-next-line @next/next/no-img-element -- Satori; see above */}
        <img src={glyphSvg(3)} width={GLYPH_W * 3} height={GLYPH_H * 3} alt="" />
        <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
            <div style={{ display: "flex", gap: 6, fontSize: 15, fontWeight: 700, letterSpacing: 1 }}>
              <span style={{ color: ACCENT }}>COQUI</span>
              <span>CARDBOARD</span>
            </div>
            <div style={{ fontSize: 13, color: "#8ba596" }}>coquicardboard.com</div>
          </div>
          {b ? (
            <div style={{ display: "flex", flexDirection: "column", width: 357 }}>
              <div style={{ display: "flex", alignItems: "baseline", gap: 8, marginTop: 4 }}>
                <span style={{ fontSize: 28, fontWeight: 800, color: ACCENT }}>{b.owned.toLocaleString("en-US")}</span>
                <span style={{ fontSize: 18, color: "#8ba596" }}>/ {b.total.toLocaleString("en-US")}</span>
                <span style={{ fontSize: 16, marginLeft: 4 }}>{truncate(b.label, 26)}</span>
              </div>
              <div style={{ display: "flex", marginTop: 6 }}>
                {Array.from({ length: SEG }, (_, i) => (
                  <div key={i} style={{ display: "flex", width: 15, height: 10, marginRight: i < SEG - 1 ? 3 : 0, background: i < filled ? ACCENT : "#4a6b58" }} />
                ))}
              </div>
            </div>
          ) : (
            <div style={{ display: "flex", marginTop: 8, fontSize: 20, fontWeight: 700 }}>Track your card collection</div>
          )}
        </div>
      </div>
    ),
    { ...BADGE_SIZE }
  );
}
