"use client";

import { useState } from "react";
import { toast } from "./toaster";
import { Spinner } from "./ui";

/** For steps that must finish on the server before the next one makes sense. */
export function PendingButton({
  action,
  children,
  className = "btn",
  disabled,
}: {
  action: () => Promise<unknown>;
  children: React.ReactNode;
  className?: string;
  disabled?: boolean;
}) {
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      className={className}
      disabled={busy || disabled}
      onClick={async () => {
        setBusy(true);
        try {
          await action();
        } catch {
          toast("That didn't go through. Check your connection and try again.");
        } finally {
          setBusy(false);
        }
      }}
    >
      {busy && <Spinner />}
      {children}
    </button>
  );
}
