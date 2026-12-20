"use client";

import { useEffect } from "react";
import { callRpc } from "@/lib/supabase-public";

// Sends crashes that happen in a visitor's browser to the league's crash log (monitor.client_errors in Supabase), so they can be
// found and fixed. Only the message, the page path, the error's digest and the browser name are sent. At most five per page load.
let sent = 0;

export function reportClientError(message: string, digest?: string) {
  if (sent >= 5 || typeof window === "undefined") return;
  sent++;
  void callRpc(
    "log_client_error",
    { p_message: message, p_path: window.location.pathname, p_digest: digest ?? null, p_agent: navigator.userAgent },
    { timeoutMs: 4000, keepalive: true },
  );
}

/** Listens for uncaught errors anywhere on the page. Page crashes are reported by the error pages themselves. */
export function ErrorReporter() {
  useEffect(() => {
    const onError = (e: ErrorEvent) => reportClientError(e.message || "Unknown error");
    const onRejection = (e: PromiseRejectionEvent) => reportClientError(e.reason instanceof Error ? e.reason.message : String(e.reason));
    window.addEventListener("error", onError);
    window.addEventListener("unhandledrejection", onRejection);
    return () => {
      window.removeEventListener("error", onError);
      window.removeEventListener("unhandledrejection", onRejection);
    };
  }, []);
  return null;
}
