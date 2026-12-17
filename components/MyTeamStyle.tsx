"use client";

import { isOwnerId, useMyTeam } from "./useMyTeam";

/** Gives every link to the chosen manager's page an amber highlight, anywhere on the site. */
export function MyTeamStyle() {
  const id = useMyTeam();
  if (!isOwnerId(id)) return null;
  return (
    <style>{`a[href="/teams/${id}"]:not([data-plain]){background:rgb(243 182 58 / .16);border-radius:.3rem;box-shadow:0 0 0 3px rgb(243 182 58 / .16)}a[href="/teams/${id}"]:not([data-plain])::after{content:" \\2605";color:var(--color-bulb);font-size:.8em}`}</style>
  );
}
