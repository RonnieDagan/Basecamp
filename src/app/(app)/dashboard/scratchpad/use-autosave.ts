"use client";

import { useEffect, useState } from "react";

const DELAY = 800;

/**
 * Text this browser has that a loaded page may not know about yet. Pages can be shown from
 * cache, and starting the editor from old text would overwrite newer notes.
 */
const drafts = new Map<string, { html: string; savedAt: number }>();

export type SaveState = "saved" | "saving" | "failed";

export function latestContent(id: string, content: string, updatedAt: number) {
  const draft = drafts.get(id);
  return draft && draft.savedAt > updatedAt ? draft.html : content;
}

function createSaver(id: string, onState: (state: SaveState) => void) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let unsaved: string | null = null;
  let sending = false;
  let missing = 0;

  async function flush() {
    clearTimeout(timer);
    if (sending) return; // the running loop picks up whatever is unsaved
    sending = true;
    while (unsaved !== null) {
      const html: string = unsaved;
      unsaved = null;
      try {
        const body = JSON.stringify({ id, content: html });
        const response = await fetch("/api/scratchpad", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body,
          redirect: "error", // a redirect means the login expired, not that it saved
          keepalive: body.length < 20_000, // lets it finish after the tab closes; browsers cap the size
        });
        // A brand new scratchpad may still be on its way; after a few tries it was deleted.
        if (response.status === 404 && ++missing > 3) break;
        if (!response.ok) throw new Error("Save failed");
        const { savedAt } = await response.json();
        if (drafts.get(id)?.html === html) drafts.set(id, { html, savedAt });
        if (unsaved === null) onState("saved");
      } catch {
        unsaved ??= html;
        onState("failed");
        timer = setTimeout(flush, 5000);
        break;
      }
    }
    sending = false;
  }

  function change(html: string) {
    unsaved = html;
    drafts.set(id, { html, savedAt: Infinity });
    onState("saving");
    clearTimeout(timer);
    timer = setTimeout(flush, DELAY);
  }

  return { flush, change };
}

export function useAutosave(id: string) {
  const [state, setState] = useState<SaveState>("saved");
  const [saver] = useState(() => createSaver(id, setState));

  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState === "hidden") void saver.flush();
    };
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("pagehide", saver.flush);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("pagehide", saver.flush);
      void saver.flush();
    };
  }, [saver]);

  return { state, change: saver.change, flush: saver.flush };
}
