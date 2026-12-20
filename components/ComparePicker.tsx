"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

type M = { id: string; name: string };

// `order` is the same id order the server used to build pair routes (smaller index first).
export function ComparePicker({ managers, order }: { managers: M[]; order: string[] }) {
  const router = useRouter();
  const [a, setA] = useState(managers[0].id);
  const [b, setB] = useState(managers[1].id);
  const go = () => {
    const [x, y] = order.indexOf(a) < order.indexOf(b) ? [a, b] : [b, a];
    router.push(`/rivalries/${x}/${y}`);
  };
  const sel = (v: string, set: (s: string) => void, other: string, label: string) => (
    <label className="block">
      <span className="mb-1 block text-sm text-fog">{label}</span>
      <select value={v} onChange={(e) => set(e.target.value)} className="max-w-full rounded-md border border-chalk/20 bg-pitch px-3 py-2">
        {managers.filter((m) => m.id !== other).map((m) => (
          <option key={m.id} value={m.id}>
            {m.name}
          </option>
        ))}
      </select>
    </label>
  );
  return (
    <div className="mt-6 flex flex-wrap items-end gap-4">
      {sel(a, setA, b, "First manager")}
      {sel(b, setB, a, "Second manager")}
      <button type="button" onClick={go} className="rounded-full bg-bulb px-5 py-2 font-bold text-turf">
        Compare
      </button>
    </div>
  );
}
