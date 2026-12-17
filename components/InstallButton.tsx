"use client";
import { useEffect, useState } from "react";

type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };

/** One-tap install where the browser allows it (Chrome and Edge on Android and desktop); other browsers see the steps below it. */
export function InstallButton() {
  const [ev, setEv] = useState<InstallEvent | null>(null);
  const [state, setState] = useState<"idle" | "installed">("idle");

  useEffect(() => {
    if (window.matchMedia("(display-mode: standalone)").matches) setState("installed");
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setEv(e as InstallEvent);
    };
    const onInstalled = () => setState("installed");
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (state === "installed") return <p className="mt-4 font-semibold text-win">You are using the installed app.</p>;
  if (!ev) return <p className="mt-4 text-fog">No install button showed up in this browser. Use the steps for your device below.</p>;
  return (
    <button
      type="button"
      onClick={async () => {
        await ev.prompt();
        const { outcome } = await ev.userChoice;
        if (outcome === "accepted") setState("installed");
        setEv(null);
      }}
      className="mt-4 rounded-full bg-bulb px-6 py-2.5 font-bold text-turf"
    >
      Install the app
    </button>
  );
}
