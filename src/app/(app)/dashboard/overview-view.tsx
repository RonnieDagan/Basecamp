"use client";

import { useState } from "react";
import Link from "next/link";
import type { Counts } from "@/lib/counts";
import { daysUntil, formatDue } from "@/lib/format";
import type { TabSlug } from "@/lib/nav";
import { useToday } from "@/hooks/use-stored";
import { Icon } from "@/components/icons";

export type AttentionItem = {
  id: string;
  kind: Extract<TabSlug, "tasks" | "finance" | "cases" | "shipments" | "timelines">;
  title: string;
  date?: Date | null;
  why?: string;
};

const SHOWN = 6;

export function OverviewView({ counts, items }: { counts: Counts; items: AttentionItem[] }) {
  const today = useToday();
  const [showAll, setShowAll] = useState(false);

  const days = (item: AttentionItem) => (item.date ? daysUntil(item.date, today) : 0);
  const overdueTasks = items.filter((i) => i.kind === "tasks" && days(i) < 0).length;
  // Tasks due by tomorrow, money due within a week, and anything flagged or escalated.
  const attention = items
    .filter((i) => days(i) <= (i.kind === "finance" ? 7 : 1))
    .sort((a, b) => days(a) - days(b));
  const visible = showAll ? attention : attention.slice(0, SHOWN);

  const stats = [
    { href: "/tasks", label: "Open tasks", value: counts.tasks },
    { href: "/tasks", label: "Overdue tasks", value: overdueTasks, warn: overdueTasks > 0 },
    { href: "/cases", label: "Open cases", value: counts.cases },
    { href: "/shipments", label: "Shipments", value: counts.shipments },
  ];

  return (
    <section>
      <div className="view-head">
        <h1>
          {new Date(today).toLocaleDateString("en-US", {
            weekday: "long",
            month: "long",
            day: "numeric",
            timeZone: "UTC",
          })}
        </h1>
      </div>

      <div className="stats">
        {stats.map((s) => (
          <Link key={s.label} href={s.href} className={`stat${s.warn ? " warn" : ""}`}>
            <span className="stat-n">{s.value}</span>
            <span className="stat-l">{s.label}</span>
          </Link>
        ))}
      </div>

      <h2 className="group-title">Needs attention</h2>
      {attention.length === 0 ? (
        <p className="all-clear">Nothing overdue, flagged or escalated.</p>
      ) : (
        <div className="list">
          {visible.map((item) => (
            <Link key={item.kind + item.id} href={`/${item.kind}`} className="row attention">
              <Icon name={item.kind} size={16} />
              <span className="row-main">{item.title}</span>
              <span className={`row-date${item.why || days(item) < 0 ? " late" : ""}`}>
                {item.why ?? (item.date && formatDue(item.date, today))}
              </span>
            </Link>
          ))}
          {attention.length > SHOWN && (
            <button type="button" className="row show-more" onClick={() => setShowAll(!showAll)}>
              {showAll ? "Show fewer" : `Show ${attention.length - SHOWN} more`}
            </button>
          )}
        </div>
      )}
    </section>
  );
}
