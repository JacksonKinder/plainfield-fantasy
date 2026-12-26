"use client";

import { useRef, type ReactNode } from "react";
import { useGlide } from "./Glide";
import { useQueryState } from "./useQueryState";

/** Tab strip that switches between panels the server already rendered. */
export function InsightTabs({ tabs, initial }: { tabs: { id: string; label: string; content: ReactNode }[]; initial?: string }) {
  const ids = tabs.map((t) => t.id);
  const [active, setActive] = useQueryState("tab", initial ?? ids[0], ids);
  const bar = useRef<HTMLDivElement>(null);
  useGlide(`tabs-${ids.join()}`, bar, active);
  return (
    <div>
      <div ref={bar} role="tablist" aria-label="View" className="picks mt-2">
        {tabs.map((t) => (
          <button
            key={t.id}
            role="tab"
            id={`tab-${t.id}`}
            aria-selected={t.id === active}
            aria-controls={`panel-${t.id}`}
            onClick={() => setActive(t.id)}
            className="pick"
          >
            {t.label}
          </button>
        ))}
      </div>
      {tabs.map((t) => (
        <div key={t.id} role="tabpanel" id={`panel-${t.id}`} aria-labelledby={`tab-${t.id}`} hidden={t.id !== active} className="mt-5 min-w-0">
          {t.content}
        </div>
      ))}
    </div>
  );
}
