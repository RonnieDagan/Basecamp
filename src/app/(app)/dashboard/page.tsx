import { Suspense } from "react";
import { cookies } from "next/headers";
import { OPEN_SECTIONS_COOKIE } from "@/lib/nav";
import { ListSkeleton } from "@/components/ui";
import { CasesSection } from "../cases/cases-section";
import { ContentSection } from "../content/content-section";
import { InspoSection } from "../content/inspo/inspo-section";
import { FinanceSection } from "../finance/finance-section";
import { PackingSection } from "../packing/packing-section";
import { ShipmentsSection } from "../shipments/shipments-section";
import { TasksSection } from "../tasks/tasks-section";
import { TechpacksSection } from "../techpacks/techpacks-section";
import { TimelinesSection } from "../timelines/timelines-section";
import { DashboardSections } from "./dashboard-sections";
import { Overview } from "./overview-section";
import { ScratchpadSection } from "./scratchpad/scratchpad-section";

const SECTIONS: Array<{ id: string; title: string; content: React.ReactNode }> = [
  { id: "scratchpad", title: "Scratchpads", content: <ScratchpadSection /> },
  { id: "tasks", title: "Tasks", content: <TasksSection /> },
  { id: "timelines", title: "Timelines", content: <TimelinesSection limit={2} /> },
  { id: "shipments", title: "Shipments", content: <ShipmentsSection /> },
  { id: "techpacks", title: "Techpacks", content: <TechpacksSection /> },
  { id: "packing", title: "Packing List", content: <PackingSection /> },
  { id: "cases", title: "Cases", content: <CasesSection /> },
  { id: "content", title: "Content calendar", content: <ContentSection /> },
  { id: "inspo", title: "Ideas & Photo Inspo", content: <InspoSection /> },
  { id: "finance", title: "Finance", content: <FinanceSection /> },
];

/**
 * Only sections the user has open are loaded and sent. Rendering all of them on every visit
 * (and again after every click) is what made this page slow.
 */
export default async function DashboardPage() {
  const saved = (await cookies()).get(OPEN_SECTIONS_COOKIE)?.value;
  const open = saved === undefined ? ["scratchpad", "tasks"] : saved.split(".");

  return (
    <>
      <Suspense fallback={<ListSkeleton rows={3} />}>
        <Overview />
      </Suspense>
      <DashboardSections
        initialOpen={open}
        sections={SECTIONS.map(({ id, title, content }) => ({
          id,
          title,
          content: open.includes(id) ? <Suspense fallback={<ListSkeleton rows={3} />}>{content}</Suspense> : null,
        }))}
      />
    </>
  );
}
