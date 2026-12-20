"use client";

import { useEffect } from "react";
import { reportClientError } from "@/components/ErrorReporter";

// Last resort: shown if the page layout itself crashes. It replaces the whole page, so it carries its own styling.
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => reportClientError(`Layout crash: ${error.message}`, error.digest), [error]);
  return (
    <html lang="en">
      <body style={{ margin: 0, minHeight: "100vh", display: "grid", placeItems: "center", background: "#091a46", color: "#f6f8ff", fontFamily: "system-ui, sans-serif", textAlign: "center", padding: 24 }}>
        <div role="alert">
          <h1 style={{ fontSize: "3.5rem", margin: 0, color: "#ff8433" }}>Turnover</h1>
          <p style={{ fontSize: "1.2rem", opacity: 0.8 }}>Plainfield Fantasy hit a snag. Try again in a moment.</p>
          <button type="button" onClick={reset} style={{ marginTop: 16, padding: "10px 22px", borderRadius: 999, border: 0, background: "#ff8433", color: "#091a46", fontWeight: 700, fontSize: "1rem", cursor: "pointer" }}>
            Try again
          </button>
        </div>
      </body>
    </html>
  );
}
