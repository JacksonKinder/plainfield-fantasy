"use client";

// Movement and feedback helpers shared by the client components. Nothing here holds league data.
export const EASE = "cubic-bezier(0.2, 0.8, 0.2, 1)";

export const calm = () => typeof window === "undefined" || window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Plays an animation and resolves when it ends. Never waits longer than the movement itself, and does nothing under "reduce motion". */
export function move(el: Element | null | undefined, frames: Keyframe[] | PropertyIndexedKeyframes, duration: number, more: KeyframeAnimationOptions = {}): Promise<unknown> {
  if (!el || calm()) return Promise.resolve();
  return Promise.race([el.animate(frames, { duration, easing: EASE, ...more }).finished.catch(() => {}), new Promise((r) => setTimeout(r, duration + 80))]);
}

/** Fades a row, then closes the gap it leaves. Call it before removing the row from state. */
export async function vanish(row: HTMLElement | null) {
  if (!row || calm()) return;
  await move(row, [{ opacity: 1 }, { opacity: 0 }], 140, { fill: "forwards" });
  row.style.overflow = "hidden";
  await move(row, [{ height: `${row.offsetHeight}px` }, { height: "0px", paddingTop: "0px", paddingBottom: "0px", marginTop: "0px", borderTopWidth: "0px" }], 180, { fill: "forwards" });
}

/* Toasts ----------------------------------------------------------------------------------------------------------- */
export type Toast = { id: number; text: string; ok: boolean; label?: string; run?: () => void };
let toasts: Toast[] = [];
let next = 1;
const subs = new Set<() => void>();
const tell = () => subs.forEach((f) => f());
const NONE: Toast[] = [];

export const toastStore = {
  subscribe: (f: () => void) => (subs.add(f), () => void subs.delete(f)),
  read: () => toasts,
  server: () => NONE,
};
export function dropToast(id: number) {
  toasts = toasts.filter((t) => t.id !== id);
  tell();
}
/** Says that something worked (or, with ok: false, did not). label + run add one button, usually Undo. */
export function notice(text: string, { ok = true, label, run }: { ok?: boolean; label?: string; run?: () => void } = {}) {
  toasts = [...toasts, { id: next++, text, ok, label, run }].slice(-4);
  tell();
}

/* State kept in the address ---------------------------------------------------------------------------------------- */
/** Writes values into the address without adding a history entry. Empty values are removed. */
export function setQuery(values: Record<string, string | null | undefined>) {
  const url = new URL(window.location.href);
  for (const [k, v] of Object.entries(values)) v ? url.searchParams.set(k, v) : url.searchParams.delete(k);
  if (url.href !== window.location.href) window.history.replaceState(window.history.state, "", url);
}
export const readQuery = (key: string) => (typeof window === "undefined" ? null : new URLSearchParams(window.location.search).get(key));
