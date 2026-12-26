"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { OPEN_SECTIONS_COOKIE, writeCookie } from "@/lib/nav";
import { Icon } from "@/components/icons";
import { ListSkeleton } from "@/components/ui";

type Section = { id: string; title: string; content: React.ReactNode };

export function DashboardSections({ initialOpen, sections }: { initialOpen: string[]; sections: Section[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(initialOpen);

  function toggle(section: Section) {
    const next = open.includes(section.id) ? open.filter((id) => id !== section.id) : [...open, section.id];
    setOpen(next);
    writeCookie(OPEN_SECTIONS_COOKIE, next);
    // The server skips closed sections, so a newly opened one has to be fetched.
    if (next.length > open.length && !section.content) router.refresh();
  }

  return (
    <div className="dash-sections">
      {sections.map((section) => {
        const isOpen = open.includes(section.id);
        return (
          <div key={section.id} className={`dash-section${isOpen ? " open" : ""}`}>
            <button type="button" className="dash-toggle" aria-expanded={isOpen} onClick={() => toggle(section)}>
              <Icon name="chevron" size={15} />
              {section.title}
            </button>
            {isOpen && <div className="dash-body">{section.content ?? <ListSkeleton rows={3} />}</div>}
          </div>
        );
      })}
    </div>
  );
}
