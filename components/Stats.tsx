/** A few headline numbers in one flat panel. */
export function Stats({ items }: { items: (readonly [string, string | number])[] }) {
  return (
    <dl className="mt-6 grid grid-cols-2 overflow-hidden rounded-md border border-chalk/10 bg-pitch/60 sm:grid-cols-4">
      {items.map(([k, v]) => (
        <div key={k} className="-mb-px -mr-px border-b border-r border-chalk/10 px-4 py-3">
          <dt className="text-sm text-fog">{k}</dt>
          <dd className="display num mt-1 text-2xl sm:text-3xl">{v}</dd>
        </div>
      ))}
    </dl>
  );
}
