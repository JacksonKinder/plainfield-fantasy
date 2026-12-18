"use client";

import { useEffect, useRef } from "react";

// A side-view football helmet in a team color. Decorative.
export function HelmetShape({ color, detail = true, className = "" }: { color: string; detail?: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 68 48" className={className} aria-hidden="true">
      <path d="M8 30C6 14 18 4 34 4C48 4 58 13 58 26C58 31 56 34 52 35L44 36C42 40 38 42 34 42H24C16 42 10 38 8 30Z" fill={color} />
      {detail && (
        <>
          <path d="M20 6C27 3.5 35 3.5 42 6" fill="none" stroke="#fff" strokeWidth="4.5" strokeLinecap="round" opacity="0.92" />
          <path d="M14 16C20 9 31 7 41 10" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" opacity="0.35" />
          <circle cx="30" cy="27" r="4.2" fill="#000" opacity="0.32" />
        </>
      )}
      <path d="M54 29H66M52 35H64M57 25V37" fill="none" stroke="#e8edf8" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

// A helmet you can drag to spin. It is a stack of flat layers pushed apart in 3D, so it has real thickness. When left alone it
// sways gently (held still under "reduce motion"). A drag of more than a few pixels will not count as a click, so it is safe inside a link.
export function Helmet3D({ color, className = "" }: { color: string; className?: string }) {
  const root = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const moved = useRef(0);

  useEffect(() => {
    const el = body.current;
    const box = root.current;
    if (!el || !box) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let angle = -25, vel = 0, dragging = false, lastX = 0, raf = 0;
    const tick = (now: number) => {
      if (!dragging) {
        vel *= 0.94;
        angle += vel;
        const target = calm ? -25 : Math.sin(now / 1300) * 38;
        angle += (target - angle) * 0.025;
      }
      el.style.transform = `rotateX(-6deg) rotateY(${angle}deg)`;
      raf = requestAnimationFrame(tick);
    };
    const io = new IntersectionObserver(([e]) => {
      cancelAnimationFrame(raf);
      if (e.isIntersecting) raf = requestAnimationFrame(tick);
    });
    io.observe(box);
    const down = (e: PointerEvent) => {
      dragging = true;
      lastX = e.clientX;
      moved.current = 0;
      box.setPointerCapture(e.pointerId);
    };
    const move = (e: PointerEvent) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      lastX = e.clientX;
      angle += dx * 0.9;
      vel = dx * 0.9;
      moved.current += Math.abs(dx);
    };
    const up = () => (dragging = false);
    box.addEventListener("pointerdown", down);
    box.addEventListener("pointermove", move);
    box.addEventListener("pointerup", up);
    box.addEventListener("pointercancel", up);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
      box.removeEventListener("pointerdown", down);
      box.removeEventListener("pointermove", move);
      box.removeEventListener("pointerup", up);
      box.removeEventListener("pointercancel", up);
    };
  }, []);

  const layers = [-14, -10.5, -7, -3.5, 0, 3.5, 7, 10.5, 14];
  return (
    <div
      ref={root}
      className={`helmet3d ${className}`}
      aria-hidden="true"
      onClickCapture={(e) => {
        if (moved.current > 4) {
          e.preventDefault();
          e.stopPropagation();
        }
        moved.current = 0;
      }}
    >
      <div ref={body} className="helmet3d-body">
        {layers.map((z, i) => (
          <div key={z} className="helmet3d-layer" style={{ transform: `translateZ(${z}px)`, filter: i === layers.length - 1 ? undefined : `brightness(${0.62 + i * 0.03})` }}>
            <HelmetShape color={color} detail={i === layers.length - 1 || i === 0} />
          </div>
        ))}
      </div>
    </div>
  );
}
