"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { HUB_NAV } from "@/lib/hub-slugs";

export function NavLinks({ links }: { links: [string, string][] }) {
  const path = usePathname();
  const nav = useRef<HTMLElement>(null);
  // On a phone the menu scrolls sideways: keep the current page's link in view.
  useEffect(() => {
    const el = nav.current;
    const cur = el?.querySelector<HTMLElement>('[aria-current="page"]');
    if (el && cur) el.scrollTo({ left: cur.offsetLeft - el.clientWidth / 2 + cur.offsetWidth / 2, behavior: "auto" });
  }, [path]);
  return (
    <nav ref={nav} aria-label="Main" className="nav-scroll max-xl:pr-8 order-3 flex w-full gap-1 overflow-x-auto pb-1 text-sm font-semibold text-fog xl:order-2 xl:w-auto xl:min-w-0 xl:flex-1 xl:pb-0">
      {links.map(([label, href]) => {
        const root = "/" + href.split("/")[1];
        const active = path === href || path.startsWith(root + "/") || path === root || (HUB_NAV[root] ?? []).some((h) => path === `/${h}` || path.startsWith(`/${h}/`));
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`pointer-coarse:min-h-11 pointer-coarse:inline-flex pointer-coarse:items-center whitespace-nowrap rounded px-3 py-1.5 hover:bg-chalk/10 hover:text-chalk ${active ? "bg-chalk/10 text-chalk" : ""}`}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
