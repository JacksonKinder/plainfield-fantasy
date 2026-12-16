"use client";

import { useState, type ReactNode } from "react";

/** Tab strip that switches between panels the server already rendered. */
export function InsightTabs({ tabs, initial }: { tabs: { id: string; label: string; content: ReactNode }[]; initial?: string }) {
  const [active, setActive] = useState(initial ?? tabs[0]?.id);
  return (
    <div>
      <div role="tablist" aria-label="View" className="mt-2 flex flex-wrap gap-2">
        {tabs.map((t) => (
          <button
            key={t.id}
            role="tab"
            id={`tab-${t.id}`}
            aria-selected={t.id === active}
            aria-controls={`panel-${t.id}`}
            onClick={() => setActive(t.id)}
            className={`num rounded-full border px-4 py-1.5 text-sm font-semibold ${
              t.id === active ? "border-bulb bg-bulb text-turf" : "border-chalk/20 text-fog hover:border-chalk/60 hover:text-chalk"
            }`}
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
