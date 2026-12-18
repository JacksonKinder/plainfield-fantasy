"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

type Group = { title: string; href: string; total: number; links: [string, string][] };

/** "All pages": each section's most useful pages, plus a link to the section's full list. */
export function MoreMenu({ groups }: { groups: Group[] }) {
  const path = usePathname();
  const ref = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    if (ref.current) ref.current.open = false;
  }, [path]);
  return (
    <details ref={ref} className="relative">
      <summary className="pointer-coarse:min-h-11 pointer-coarse:inline-flex pointer-coarse:items-center cursor-pointer list-none whitespace-nowrap rounded px-3 py-1.5 text-sm font-semibold text-fog hover:bg-chalk/10 hover:text-chalk">All pages</summary>
      <div className="fixed inset-x-4 top-full z-30 mt-2 mx-auto grid max-h-[75vh] max-w-[64rem] grid-cols-1 gap-6 overflow-y-auto rounded-lg border border-chalk/20 bg-pitch overlay-solid p-5 shadow-2xl sm:grid-cols-2 lg:grid-cols-5">
        {groups.map((g) => (
          <div key={g.title}>
            <Link href={g.href} className="mb-2 block font-semibold text-bulb hover:underline">{g.title}</Link>
            <ul className="space-y-1">
              {g.links.map(([label, href]) => (
                <li key={href}>
                  <Link href={href} className="block rounded px-2 py-1 text-sm hover:bg-chalk/10 pointer-coarse:py-2.5">
                    {label}
                  </Link>
                </li>
              ))}
              <li>
                <Link href={g.href} className="block rounded px-2 py-1 text-sm text-fog hover:bg-chalk/10 hover:text-chalk pointer-coarse:py-2.5">
                  All {g.total} &rarr;
                </Link>
              </li>
            </ul>
          </div>
        ))}
      </div>
    </details>
  );
}
