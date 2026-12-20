"use client";

import Link from "next/link";
import { useEffect } from "react";
import { reportClientError } from "@/components/ErrorReporter";

// Shown when a page crashes while it is being drawn. The header and footer stay, so people can still navigate.
export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => reportClientError(`Page crash: ${error.message}`, error.digest), [error]);
  return (
    <div className="pt-24" role="alert">
      <h1 className="display text-7xl text-bulb">Turnover</h1>
      <p className="mt-3 max-w-[60ch] text-xl text-fog">Something went wrong loading this page. It is not you. Try again, or head back to the home page.</p>
      <p className="mt-6 flex flex-wrap items-center gap-4">
        <button type="button" onClick={reset} className="rounded-full bg-bulb px-5 py-2 font-bold text-turf">
          Try again
        </button>
        <Link href="/" className="text-bulb underline">Back to the home page</Link>
      </p>
    </div>
  );
}
