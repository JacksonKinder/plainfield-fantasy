"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { calm, dropToast, move, toastStore, type Toast } from "@/lib/feel";

// Site-wide feedback, mounted once in the layout: the message stack, tooltips, and the stretch at the end of a scrolling list.
export function Feel() {
  return (
    <>
      <Toasts />
      <Tips />
      <Rubber />
    </>
  );
}

/* The newest message sits in front with the older ones tucked behind it. Hover or focus spreads them out. */
function Toasts() {
  const list = useSyncExternalStore(toastStore.subscribe, toastStore.read, toastStore.server);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    let lift = 0;
    [...el.children].reverse().forEach((c, i) => {
      const t = c as HTMLElement;
      t.style.setProperty("--i", String(i));
      t.style.setProperty("--lift", `${-lift}px`);
      lift += t.offsetHeight + 8;
    });
  }, [list]);
  return (
    <div ref={box} className="toasts" aria-live="polite">
      {list.map((t) => (
        <ToastCard key={t.id} t={t} />
      ))}
    </div>
  );
}

function ToastCard({ t }: { t: Toast }) {
  const el = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let timer = 0;
    const leave = () => {
      if (el.current?.parentElement?.matches(":hover, :focus-within")) return void (timer = window.setTimeout(leave, 1200));
      move(el.current, [{ opacity: 1 }, { opacity: 0 }], 160, { fill: "forwards" }).then(() => dropToast(t.id));
    };
    timer = window.setTimeout(leave, t.label || !t.ok ? 8000 : 3500);
    return () => clearTimeout(timer);
  }, [t]);
  return (
    <div ref={el} role={t.ok ? undefined : "alert"} className={`toast ${t.ok ? "" : "toast-bad"}`}>
      {t.ok && (
        <svg className="toast-mark" viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="12" r="9" pathLength="100" />
          <path pathLength="100" d="M7.5 12.5l3.2 3.2 6-6.8" />
        </svg>
      )}
      <span>{t.text}</span>
      {t.label && (
        <button
          type="button"
          onClick={() => {
            dropToast(t.id);
            t.run?.();
          }}
        >
          {t.label}
        </button>
      )}
    </div>
  );
}

/* Tooltips for anything with data-tip. The first one waits half a second; moving to the next is instant. A tap shows it on a phone. */
function Tips() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const tip = ref.current;
    if (!tip || !tip.showPopover) return;
    let timer = 0, gone = -1e9;
    const at = (t: EventTarget | null) => (t instanceof Element ? t.closest<HTMLElement>("[data-tip]") : null);
    const hide = () => {
      clearTimeout(timer);
      if (tip.matches(":popover-open")) {
        tip.hidePopover();
        gone = performance.now();
      }
    };
    const show = (el: HTMLElement) => {
      if (!el.isConnected || !el.dataset.tip) return;
      tip.textContent = el.dataset.tip;
      if (tip.matches(":popover-open")) tip.hidePopover();
      tip.showPopover();
      const r = el.getBoundingClientRect(), w = tip.offsetWidth, above = r.top > tip.offsetHeight + 14;
      tip.style.left = `${Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2))}px`;
      tip.style.top = `${above ? r.top - tip.offsetHeight - 7 : r.bottom + 7}px`;
    };
    const over = (e: PointerEvent) => {
      const el = e.pointerType === "mouse" ? at(e.target) : null;
      if (!el || el.contains(e.relatedTarget as Node)) return;
      const soon = performance.now() - gone < 400 || tip.matches(":popover-open");
      hide();
      if (soon) show(el);
      else timer = window.setTimeout(() => show(el), 500);
    };
    const out = (e: PointerEvent) => {
      const el = at(e.target);
      if (el && !el.contains(e.relatedTarget as Node)) hide();
    };
    const tap = (e: PointerEvent) => {
      const el = e.pointerType !== "mouse" ? at(e.target) : null;
      hide();
      if (el?.dataset.tap !== undefined) {
        show(el);
        timer = window.setTimeout(hide, 3500);
      }
    };
    const focus = (e: FocusEvent) => {
      const el = at(e.target);
      if (el?.matches(":focus-visible")) show(el);
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && hide();
    document.addEventListener("pointerover", over);
    document.addEventListener("pointerout", out);
    document.addEventListener("pointerup", tap);
    document.addEventListener("focusin", focus);
    document.addEventListener("focusout", hide);
    document.addEventListener("keydown", esc);
    document.addEventListener("scroll", hide, { capture: true, passive: true });
    return () => {
      clearTimeout(timer);
      document.removeEventListener("pointerover", over);
      document.removeEventListener("pointerout", out);
      document.removeEventListener("pointerup", tap);
      document.removeEventListener("focusin", focus);
      document.removeEventListener("focusout", hide);
      document.removeEventListener("keydown", esc);
      document.removeEventListener("scroll", hide, { capture: true });
    };
  }, []);
  return <div ref={ref} popover="manual" role="tooltip" className="tip" />;
}

/* A list marked data-rubber ("x" or "y") stretches a little past its end and snaps back. Its first child is what moves. */
function Rubber() {
  useEffect(() => {
    let pulled: { box: HTMLElement; sum: number; timer: number } | null = null;
    const wheel = (e: WheelEvent) => {
      const box = e.target instanceof Element && !calm() ? e.target.closest<HTMLElement>("[data-rubber]") : null;
      const inner = box?.firstElementChild as HTMLElement | null | undefined;
      if (!box || !inner) return;
      const wide = box.dataset.rubber === "x", delta = wide ? e.deltaX : e.deltaY;
      if (Math.abs(delta) <= Math.abs(wide ? e.deltaY : e.deltaX)) return;
      const [pos, room] = wide ? [box.scrollLeft, box.scrollWidth - box.clientWidth] : [box.scrollTop, box.scrollHeight - box.clientHeight];
      if (room < 2 || (delta < 0 ? pos > 1 : pos < room - 1)) return;
      if (pulled?.box !== box) pulled = { box, sum: 0, timer: 0 };
      clearTimeout(pulled.timer);
      pulled.sum += delta;
      const off = -Math.sign(pulled.sum) * 40 * (1 - Math.exp(-Math.abs(pulled.sum) / 260));
      const shift = `translate${wide ? "X" : "Y"}(${off}px)`;
      inner.style.transform = shift;
      pulled.timer = window.setTimeout(() => {
        pulled = null;
        inner.style.transform = "";
        move(inner, [{ transform: shift }, { transform: "none" }], 380);
      }, 90);
    };
    document.addEventListener("wheel", wheel, { passive: true });
    return () => document.removeEventListener("wheel", wheel);
  }, []);
  return null;
}
