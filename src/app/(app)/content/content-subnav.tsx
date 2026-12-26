"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/content", label: "Calendar" },
  { href: "/content/inspo", label: "Ideas & Photo Inspo" },
];

export function ContentSubNav() {
  const pathname = usePathname();
  return (
    <nav className="subnav" aria-label="Content">
      {TABS.map((tab) => (
        <Link key={tab.href} href={tab.href} aria-current={pathname === tab.href ? "page" : undefined}>
          {tab.label}
        </Link>
      ))}
    </nav>
  );
}
