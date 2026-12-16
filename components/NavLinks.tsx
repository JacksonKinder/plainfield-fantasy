"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function NavLinks({ links }: { links: [string, string][] }) {
  const path = usePathname();
  return (
    <nav aria-label="Main" className="order-3 flex w-full gap-1 overflow-x-auto pb-1 text-sm font-semibold text-fog sm:order-2 sm:w-auto sm:min-w-0 sm:flex-1 sm:pb-0">
      {links.map(([label, href]) => {
        const root = "/" + href.split("/")[1];
        const active = path === href || path.startsWith(root + "/") || path === root;
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`whitespace-nowrap rounded px-3 py-1.5 hover:bg-chalk/10 hover:text-chalk ${active ? "bg-chalk/10 text-chalk" : ""}`}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
