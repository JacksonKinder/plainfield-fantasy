"use client";

import { useSyncExternalStore } from "react";

// "My team" is a preference saved in this browser only. It is not a login and nothing private depends on it.
const KEY = "pf_my_team";
const EVENT = "pf-my-team";

/** Sleeper owner ids are digits. Anything else in storage is ignored, so an edited value can never reach the page. */
export const isOwnerId = (s: unknown): s is string => typeof s === "string" && /^\d{1,24}$/.test(s);

function read(): string | null {
  try {
    const v = localStorage.getItem(KEY);
    return isOwnerId(v) ? v : null;
  } catch {
    return null;
  }
}

function subscribe(cb: () => void) {
  window.addEventListener("storage", cb);
  window.addEventListener(EVENT, cb);
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener(EVENT, cb);
  };
}

export function useMyTeam(): string | null {
  return useSyncExternalStore(subscribe, read, () => null);
}

export function setMyTeam(id: string | null) {
  try {
    if (id) localStorage.setItem(KEY, id);
    else localStorage.removeItem(KEY);
  } catch {
    // Private browsing can block storage. The pick just will not stick.
  }
  window.dispatchEvent(new Event(EVENT));
}
