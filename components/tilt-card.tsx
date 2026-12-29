"use client";

import { useRef } from "react";
import { cn } from "@/lib/utils";

const STEPS = 8; // pointer position snaps to an 8×8 grid so the tilt and glare move in pixel-sized jumps

/**
 * Tilts toward the mouse and sweeps a banded pixel glare across it. Mouse only (touch users
 * scroll, they don't hover), and switched off by prefers-reduced-motion in CSS.
 */
export function TiltCard({ children, className, style }: { children: React.ReactNode; className?: string; style?: React.CSSProperties }) {
  const ref = useRef<HTMLDivElement>(null);
  const frame = useRef(0);

  function move(e: React.PointerEvent<HTMLDivElement>) {
    if (e.pointerType !== "mouse") return;
    const el = ref.current;
    if (!el) return;
    const { clientX, clientY } = e;
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      const r = el.getBoundingClientRect();
      const snap = (v: number) => Math.round(Math.min(1, Math.max(0, v)) * STEPS) / STEPS;
      const x = snap((clientX - r.left) / r.width);
      const y = snap((clientY - r.top) / r.height);
      el.style.setProperty("--tx", String(x * 2 - 1));
      el.style.setProperty("--ty", String(y * 2 - 1));
      el.style.setProperty("--gx", `${x * 100}%`);
      el.dataset.tilt = "on";
    });
  }
  function leave() {
    cancelAnimationFrame(frame.current);
    const el = ref.current;
    if (!el) return;
    el.style.setProperty("--tx", "0");
    el.style.setProperty("--ty", "0");
    delete el.dataset.tilt;
  }

  return (
    <div ref={ref} onPointerMove={move} onPointerLeave={leave} className={cn("tilt-card", className)} style={style}>
      {children}
      <span aria-hidden="true" className="tilt-glare" />
    </div>
  );
}
