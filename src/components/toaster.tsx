"use client";

import { useEffect, useRef, useState } from "react";

type Message = { id: number; text: string };

let push: ((text: string) => void) | null = null;
let nextId = 0;

export function toast(text: string) {
  push?.(text);
}

export function Toaster() {
  const [messages, setMessages] = useState<Message[]>([]);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    push = (text) => {
      const id = nextId++;
      setMessages((m) => [...m.filter((x) => x.text !== text).slice(-2), { id, text }]);
      setTimeout(() => setMessages((m) => m.filter((x) => x.id !== id)), 6000);
    };
    return () => {
      push = null;
    };
  }, []);

  // Re-opening the popover lifts it above any side panel that is currently open.
  useEffect(() => {
    const el = ref.current;
    if (!el?.showPopover) return;
    if (el.matches(":popover-open")) el.hidePopover();
    if (messages.length > 0) el.showPopover();
  }, [messages]);

  return (
    <div ref={ref} popover="manual" className="toaster" role="status" aria-live="polite">
      {messages.map((m) => (
        <div key={m.id} className="toast">
          {m.text}
        </div>
      ))}
    </div>
  );
}
