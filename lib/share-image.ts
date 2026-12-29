// Draws the "my collection progress" card on a canvas, in the browser. Nothing is sent
// anywhere: the numbers come from the page the signed-in user is already looking at.
import type { ShareSummary } from "@/lib/share-summary";

const SIZE = 1080;
const BG = "#0b1712";
const PANEL = "#12241b";
const ACCENT = "#5fd35f";
const TEXT = "#efe6cd";
const MUTED = "#8fa596";

function bar(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, frac: number) {
  ctx.fillStyle = PANEL;
  ctx.fillRect(x, y, w, h);
  const fill = Math.max(0, Math.min(1, frac)) * w;
  // A sliver of progress should still be visible.
  ctx.fillStyle = ACCENT;
  if (frac > 0) ctx.fillRect(x, y, Math.max(fill, 6), h);
}

export async function renderShareImage(summary: ShareSummary, title: string, displayFont: string): Promise<Blob> {
  const family = `${displayFont}, ui-sans-serif, system-ui, sans-serif`;
  try { await document.fonts.load(`64px ${displayFont}`); } catch {}

  const canvas = document.createElement("canvas");
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas is not available in this browser.");

  ctx.fillStyle = BG;
  ctx.fillRect(0, 0, SIZE, SIZE);
  ctx.strokeStyle = ACCENT;
  ctx.lineWidth = 6;
  ctx.strokeRect(36, 36, SIZE - 72, SIZE - 72);

  const left = 96;
  const inner = SIZE - left * 2;
  ctx.textBaseline = "alphabetic";

  ctx.fillStyle = ACCENT;
  ctx.font = `44px ${family}`;
  ctx.fillText("COQUI CARDBOARD", left, 150);

  ctx.fillStyle = TEXT;
  ctx.font = `76px ${family}`;
  ctx.fillText(title, left, 250);

  ctx.fillStyle = ACCENT;
  ctx.font = `230px ${family}`;
  ctx.fillText(summary.owned.toLocaleString(), left, 480);

  ctx.fillStyle = TEXT;
  ctx.font = `64px ${family}`;
  ctx.fillText(`of ${summary.total.toLocaleString()} cards`, left, 560);
  ctx.fillStyle = MUTED;
  ctx.font = `64px ${family}`;
  const pctText = summary.pctLabel;
  ctx.textAlign = "right";
  ctx.fillText(pctText, SIZE - left, 560);
  ctx.textAlign = "left";

  bar(ctx, left, 600, inner, 28, summary.pct);

  // Brand breakdown
  const rowH = 72;
  let y = 690;
  for (const b of summary.brands) {
    ctx.fillStyle = TEXT;
    ctx.font = `38px ${family}`;
    ctx.fillText(b.label, left, y);
    ctx.fillStyle = MUTED;
    ctx.textAlign = "right";
    ctx.fillText(`${b.owned.toLocaleString()} / ${b.total.toLocaleString()}`, SIZE - left, y);
    ctx.textAlign = "left";
    bar(ctx, left, y + 14, inner, 12, b.pct);
    y += rowH;
  }

  ctx.fillStyle = MUTED;
  ctx.font = `38px ${family}`;
  ctx.textAlign = "center";
  ctx.fillText("coquicardboard.com", SIZE / 2, SIZE - 62);

  return await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Couldn't create the image."))), "image/png")
  );
}
