// A little burst of square "pixels" plus a floating "+1" from a point, for when a card is
// added to the collection. Plain DOM + CSS animation (no canvas, no library); it removes
// itself, does nothing under prefers-reduced-motion, and never intercepts clicks.

export type Particle = { dx: number; dy: number; size: number; color: string; delay: number };

const COLORS = ["#5fd35f", "#ffd84a", "#ffffff", "#f59e1b", "#7fe87f"];

/** Particle layout for a burst: evenly spread angles with jittered distance. Pure, so it's testable. */
export function burstParticles(count = 14, rand: () => number = Math.random): Particle[] {
  return Array.from({ length: count }, (_, i) => {
    const angle = (i / count) * Math.PI * 2 + (rand() - 0.5) * 0.5;
    const dist = 28 + rand() * 34;
    return {
      dx: Math.round(Math.cos(angle) * dist),
      dy: Math.round(Math.sin(angle) * dist),
      size: rand() < 0.35 ? 8 : 5,
      color: COLORS[Math.floor(rand() * COLORS.length)],
      delay: Math.round(rand() * 60),
    };
  });
}

export function pixelBurst(x: number, y: number, label = "+1") {
  if (typeof document === "undefined") return;
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
  const root = document.createElement("div");
  root.setAttribute("aria-hidden", "true");
  root.className = "pixel-burst";
  for (const p of burstParticles()) {
    const bit = document.createElement("span");
    bit.className = "pixel-bit";
    bit.style.cssText = `--x:${x}px;--y:${y}px;--dx:${p.dx}px;--dy:${p.dy}px;--s:${p.size}px;--c:${p.color};animation-delay:${p.delay}ms`;
    root.appendChild(bit);
  }
  const plus = document.createElement("span");
  plus.className = "pixel-plus";
  plus.textContent = label;
  plus.style.cssText = `--x:${x}px;--y:${y}px`;
  root.appendChild(plus);
  document.body.appendChild(root);
  setTimeout(() => root.remove(), 1200);
}

/** Burst from the centre of an element (no-op if it's missing). */
export function pixelBurstFrom(el: Element | null | undefined, label?: string) {
  if (!el) return;
  const r = el.getBoundingClientRect();
  pixelBurst(r.left + r.width / 2, r.top + r.height / 2, label);
}
