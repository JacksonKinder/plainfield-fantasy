"use client";

import { useCallback, useEffect, useState } from "react";
import { readQuery, setQuery } from "@/lib/feel";

/** A filter that survives a refresh and can be shared: its value lives in the address. `allowed` ignores anything unexpected typed there. */
export function useQueryState<T extends string>(key: string, initial: T, allowed?: readonly T[]): [T, (v: T) => void] {
  const [value, setValue] = useState<T>(initial);
  // Pages are static, so the address is read after the page has loaded, not on the server.
  useEffect(() => {
    const v = readQuery(key) as T | null;
    if (v != null && (!allowed || allowed.includes(v))) setValue(v);
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  const set = useCallback(
    (v: T) => {
      setValue(v);
      setQuery({ [key]: v === initial ? null : v });
    },
    [key, initial],
  );
  return [value, set];
}
