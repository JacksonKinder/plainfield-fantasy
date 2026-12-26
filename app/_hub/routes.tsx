import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getModel } from "@/lib/league";
import { PageTitle } from "@/components/ui";
import { GlideNav } from "@/components/Glide";
import { LinkList } from "@/components/SectionIndex";
import { SwipeNav } from "@/components/SwipeNav";
import type { Hub, Tab } from "./types";

const find = (hub: Hub, key: string) => hub.tabs.find((t) => t.key === key);

/** The season a yearly tab opens on: the current one, or the latest it has. */
export function defaultYear(t: Tab): number {
  const years = t.years ? t.years() : [];
  const cur = getModel().current.year;
  return years.includes(cur) ? cur : (years.at(-1) ?? cur);
}

export const tabHref = (hub: Hub, t: Tab) => (t.years ? `/${hub.slug}/${t.key}/${defaultYear(t)}` : `/${hub.slug}/${t.key}`);

function Tabs({ hub, active }: { hub: Hub; active: string }) {
  const at = hub.tabs.findIndex((t) => t.key === active);
  const nb = (k: number) => (hub.tabs[k] ? tabHref(hub, hub.tabs[k]) : null);
  return (
    <>
      <SwipeNav prev={nb(at - 1)} next={nb(at + 1)} priority={1} />
      <p className="pt-8 text-sm font-semibold text-bulb">
        <Link href={`/${hub.slug}`} className="hover:underline">{hub.title}</Link>
      </p>
      <GlideNav name={hub.slug} aria-label={`${hub.title} sections`} data-rubber="x" className="relative mt-1 overflow-x-auto border-b border-chalk/15">
        <div className="flex gap-1">
        {hub.tabs.map((t) => {
          const on = t.key === active;
          return (
            <Link
              key={t.key}
              href={tabHref(hub, t)}
              aria-current={on ? "page" : undefined}
              className="hub-tab"
            >
              {t.label}
            </Link>
          );
        })}
        </div>
      </GlideNav>
    </>
  );
}

export function HubIndex({ hub }: { hub: Hub }) {
  return (
    <>
      <PageTitle title={hub.title} sub={hub.sub} />
      <div className="mt-8">
        <LinkList links={hub.tabs.map((t) => ({ label: t.label, href: tabHref(hub, t), blurb: t.blurb }))} />
      </div>
    </>
  );
}

type TabProps = { params: Promise<{ tab: string }> };
type YearProps = { params: Promise<{ tab: string; year: string }> };

export const tabParams = (hub: Hub) => hub.tabs.map((t) => ({ tab: t.key }));
export const yearParams = (hub: Hub) => hub.tabs.flatMap((t) => (t.years ? t.years().map((y) => ({ tab: t.key, year: String(y) })) : []));

export async function tabMeta(hub: Hub, { params }: TabProps) {
  const t = find(hub, (await params).tab);
  return { title: t ? `${t.label} | ${hub.title}` : hub.title };
}

export async function yearMeta(hub: Hub, { params }: YearProps) {
  const { tab, year } = await params;
  const t = find(hub, tab);
  return { title: t ? `${year} ${t.label} | ${hub.title}` : hub.title };
}

/** A tab with one page. A season tab opened without a year jumps to its default season. */
export async function TabPage(hub: Hub, { params }: TabProps) {
  const t = find(hub, (await params).tab);
  if (!t) notFound();
  if (t.years) redirect(tabHref(hub, t));
  const View = t.view;
  return (
    <>
      <Tabs hub={hub} active={t.key} />
      <View />
    </>
  );
}

export async function YearPage(hub: Hub, { params }: YearProps) {
  const { tab, year } = await params;
  const t = find(hub, tab);
  if (!t || !t.years || !t.years().includes(Number(year))) notFound();
  const View = t.view;
  return (
    <>
      <Tabs hub={hub} active={t.key} />
      <View params={Promise.resolve({ year })} />
    </>
  );
}
