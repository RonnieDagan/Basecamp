"use client";

import { useCallback, useSyncExternalStore } from "react";
import { localToday } from "@/lib/format";

const listeners = new Set<() => void>();
function subscribe(callback: () => void) {
  listeners.add(callback);
  return () => {
    listeners.delete(callback);
  };
}

/** A small preference kept in this browser. Null until something is saved. */
export function useStored(key: string) {
  const value = useSyncExternalStore(
    subscribe,
    () => localStorage.getItem(key),
    () => null
  );
  const set = useCallback(
    (next: string) => {
      localStorage.setItem(key, next);
      listeners.forEach((l) => l());
    },
    [key]
  );
  return [value, set] as const;
}

function subscribeToday(callback: () => void) {
  const timer = setInterval(callback, 60_000);
  document.addEventListener("visibilitychange", callback);
  return () => {
    clearInterval(timer);
    document.removeEventListener("visibilitychange", callback);
  };
}

/** Today's date where the user is (the server only knows UTC), kept correct past midnight. */
export function useToday() {
  return useSyncExternalStore(subscribeToday, localToday, () => new Date().toISOString().slice(0, 10));
}
