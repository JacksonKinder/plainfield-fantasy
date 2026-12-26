"use client";

import { useEffect, useRef, useState } from "react";
import { calm } from "@/lib/feel";

const GLYPHS = "ABCDEFGHJKLMNPRSTUVWXYZ0123456789";

/** Letters tumble for a moment before settling into the words. Screen readers get the words straight away. */
function Decode({ text }: { text: string }) {
  const shown = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = shown.current!;
    if (calm()) return;
    const from = performance.now(), last = 600;
    const timer = window.setInterval(() => {
      const t = Math.min(1, (performance.now() - from) / last);
      el.textContent = [...text].map((c, i) => (c === " " || i / text.length < t ? c : GLYPHS[Math.floor(Math.random() * GLYPHS.length)])).join("");
      if (t === 1) clearInterval(timer);
    }, 40);
    return () => {
      clearInterval(timer);
      el.textContent = text;
    };
  }, [text]);
  return (
    <>
      <span className="sr-only">{text}</span>
      <span ref={shown} aria-hidden="true">{text}</span>
    </>
  );
}

export function UnlockForm({ next, error }: { next: string; error?: string }) {
  const [busy, setBusy] = useState(false);
  // Coming back with the Back button shows this page as it was left, so the button has to wake up again.
  useEffect(() => {
    const wake = () => setBusy(false);
    window.addEventListener("pageshow", wake);
    return () => window.removeEventListener("pageshow", wake);
  }, []);
  return (
    <div className="mx-auto mt-24 max-w-sm">
      <h1 className="display text-5xl text-bulb">
        <Decode text="Plainfield Fantasy" />
      </h1>
      <p className="mt-3 text-fog">Enter the league password to continue.</p>
      <form method="post" action="/api/unlock" className="mt-6 space-y-3" onSubmit={() => setBusy(true)}>
        <input type="hidden" name="next" value={next} />
        <label className={`block ${error ? "shake" : ""}`}>
          <span className="mb-1 block text-sm text-fog">Password</span>
          <input type="password" name="password" required autoFocus autoComplete="current-password" aria-invalid={error ? true : undefined} aria-describedby={error ? "wrong" : undefined} className={`w-full rounded-md border bg-pitch px-3 py-2 ${error ? "border-loss" : "border-chalk/20"}`} />
        </label>
        {error && (
          <p id="wrong" role="alert" className="text-loss">
            {error === "2" ? "Too many wrong tries. Wait a few minutes, then try again." : "That password did not work. Try again."}
          </p>
        )}
        <button type="submit" disabled={busy} className="btn btn-main">
          {busy ? "Checking..." : "Enter"}
        </button>
      </form>
    </div>
  );
}
