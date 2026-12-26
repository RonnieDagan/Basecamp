"use client";

import { useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";

type EditorState<T> = { id: string; draft: T | null; isNew: boolean };

export function newId() {
  return crypto.randomUUID();
}

/**
 * Which record the side panel is showing. `/tasks?new=1` opens the "new" panel directly,
 * which is how the global Add menu works; pass `path` for the page that owns the records.
 */
export function useEditor<T extends { id: string }>(path: string) {
  const pathname = usePathname();
  const requested = useSearchParams().get("new");
  const fromLink = pathname === path && requested !== null;
  const [state, setState] = useState<EditorState<T> | null>(null);

  return {
    current: state ?? (fromLink ? { id: "new", draft: null, isNew: true } : null),
    edit: (record: T) => setState({ id: record.id, draft: record, isNew: false }),
    create: () => setState({ id: "new", draft: null, isNew: true }),
    /** Puts back what was typed after a failed save, unless something else is open by now. */
    restore: (draft: T, isNew: boolean) => setState((s) => s ?? { id: draft.id, draft, isNew }),
    close: () => {
      setState(null);
      if (fromLink) window.history.replaceState(null, "", pathname);
    },
  };
}
