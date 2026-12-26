import { Suspense } from "react";
import { cookies } from "next/headers";
import { Nav } from "@/components/nav";
import { Toaster } from "@/components/toaster";
import { getCounts, type Counts } from "@/lib/counts";
import { parseTabOrder, TAB_ORDER_COOKIE } from "@/lib/nav";

export const dynamic = "force-dynamic";

async function Badge({ of }: { of: keyof Counts }) {
  const count = (await getCounts())[of];
  return count > 0 ? <span className="count">{count}</span> : null;
}

/** Stays mounted while switching tabs, so only the page itself has to load. */
export default async function AppLayout({ children }: LayoutProps<"/">) {
  const savedOrder = (await cookies()).get(TAB_ORDER_COOKIE)?.value;
  const badge = (of: keyof Counts) => (
    <Suspense fallback={null}>
      <Badge of={of} />
    </Suspense>
  );

  return (
    <div className="shell">
      <Nav
        initialOrder={parseTabOrder(savedOrder)}
        hasSavedOrder={savedOrder !== undefined}
        badges={{ tasks: badge("tasks"), shipments: badge("shipments"), cases: badge("cases") }}
      />
      <main className="main">{children}</main>
      <Toaster />
    </div>
  );
}
