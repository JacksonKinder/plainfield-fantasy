import Link from "next/link";

export default function NotFound() {
  return (
    <div className="pt-24">
      <h1 className="display text-7xl text-bulb">Fumble</h1>
      <p className="mt-3 text-xl text-fog">We could not find that page. It may have moved, or the link may be wrong.</p>
      <p className="mt-6">
        <Link href="/" className="text-bulb underline">Back to the home page</Link> or press Cmd+K to search.
      </p>
    </div>
  );
}
