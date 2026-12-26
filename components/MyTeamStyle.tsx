"use client";

import { isOwnerId, useMyTeam } from "./useMyTeam";

/** Marks your team everywhere on the site: a glowing ring around your profile picture, a star by your name, and a soft highlight on your table rows. */
export function MyTeamStyle() {
  const id = useMyTeam();
  if (!isOwnerId(id)) return null;
  const link = `a[href="/teams/${id}"]:not([data-plain])`;
  return (
    <style>{`${link}{font-weight:700}${link}::after{content:" \\2605";color:var(--color-bulb);font-size:.8em}[data-owner="${id}"]::after{content:" \\2605";color:var(--color-bulb);font-size:.8em}${link} img,[data-owner="${id}"] img{box-shadow:0 0 0 2px var(--color-bulb),0 0 12px 2px rgb(255 132 51 / .55)!important}tr:has(${link}){background:rgb(246 248 255 / .07)}tr:has(${link})>td:first-child,tr:has(${link})>th:first-child{box-shadow:inset 3px 0 0 var(--color-bulb)}`}</style>
  );
}
