"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import { toast } from "@/components/toaster";

type Change<T> =
  | { type: "add"; record: T }
  | { type: "update"; id: string; patch: Partial<T> | ((record: T) => T) }
  | { type: "remove"; id: string };

type Op<T> = Change<T> & { key: number; settled: boolean };

function applyChange<T extends { id: string }>(records: T[], change: Change<T>): T[] {
  switch (change.type) {
    case "add":
      return records.some((r) => r.id === change.record.id) ? records : [change.record, ...records];
    case "update":
      return records.map((r) => {
        if (r.id !== change.id) return r;
        return typeof change.patch === "function" ? change.patch(r) : { ...r, ...change.patch };
      });
    case "remove":
      return records.filter((r) => r.id !== change.id);
  }
}

/**
 * Server records with not-yet-confirmed changes layered on top, so every click shows its
 * result immediately. A layer is dropped once the server sends data that includes it, or
 * straight away (with a message) if the save fails.
 *
 * Deliberately not `useOptimistic`: that ties every change to a transition, and React then
 * holds back navigation until all pending saves finish.
 */
export function useRecords<T extends { id: string }>(server: T[]) {
  const [ops, setOps] = useState<Op<T>[]>([]);
  const [seen, setSeen] = useState(server);
  const nextKey = useRef(0);

  if (seen !== server) {
    setSeen(server);
    setOps((current) => current.filter((op) => !op.settled));
  }

  const records = useMemo(() => ops.reduce<T[]>(applyChange, server), [ops, server]);

  /** Shows `change` now and runs `save`. Resolves to whether the save worked. */
  const run = useCallback(async (change: Change<T>, save: () => Promise<unknown>) => {
    const key = nextKey.current++;
    setOps((current) => [...current, { ...change, key, settled: false }]);
    try {
      await save();
      setOps((current) => current.map((op) => (op.key === key ? { ...op, settled: true } : op)));
      return true;
    } catch {
      setOps((current) => current.filter((op) => op.key !== key));
      toast("Couldn't save that change, so it was undone. Check your connection and try again.");
      return false;
    }
  }, []);

  return { records, run };
}
