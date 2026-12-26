"use client";

import { useRouter } from "next/navigation";
import { startTransition } from "react";
import { Empty } from "@/components/ui";

/** Keeps the menu usable when a page fails to load, for example during a database hiccup. */
export default function PageError({ reset }: { error: Error; reset: () => void }) {
  const router = useRouter();
  return (
    <Empty>
      <p>This page couldn&apos;t load.</p>
      <button
        type="button"
        className="btn"
        onClick={() =>
          startTransition(() => {
            router.refresh();
            reset();
          })
        }
      >
        Try again
      </button>
    </Empty>
  );
}
