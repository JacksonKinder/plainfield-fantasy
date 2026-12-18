import type { ReactNode } from "react";

type YearProps = { params: Promise<{ year: string }> };
type YearView = (props: YearProps) => ReactNode | Promise<ReactNode>;
type PlainView = () => ReactNode | Promise<ReactNode>;

type Common = { key: string; label: string; blurb: string };
/** A tab that shows one season at a time (address ends in the year), or one that has a single page. */
export type Tab = Common & ({ years: () => number[]; view: YearView } | { years?: undefined; view: PlainView });
export type Hub = { slug: string; title: string; sub: string; tabs: Tab[] };

type YearModule = { default: YearView; generateStaticParams: () => { year: string }[] };
type PlainModule = { default: PlainView };

export const yearly = (key: string, label: string, blurb: string, mod: YearModule): Tab => ({
  key,
  label,
  blurb,
  view: mod.default,
  years: () => mod.generateStaticParams().map((p) => Number(p.year)),
});

export const plain = (key: string, label: string, blurb: string, mod: PlainModule): Tab => ({ key, label, blurb, view: mod.default });
