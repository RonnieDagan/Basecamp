"use client";

import { useEffect, useState } from "react";
import Link, { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";
import { logout } from "@/app/actions";
import { parseTabOrder, TAB_ORDER_COOKIE, TABS, writeCookie, type TabSlug } from "@/lib/nav";
import { Icon } from "./icons";
import { Sheet } from "./sheet";

const LEGACY_ORDER_KEY = "wandern:tab-order";

const ADD_ITEMS: Array<{ href: string; label: string; icon: TabSlug }> = [
  { href: "/tasks?new=1", label: "Task", icon: "tasks" },
  { href: "/shipments?new=1", label: "Shipment", icon: "shipments" },
  { href: "/timelines?new=1", label: "Timeline", icon: "timelines" },
  { href: "/cases?new=1", label: "Case", icon: "cases" },
  { href: "/content?new=1", label: "Post", icon: "content" },
  { href: "/content/inspo?new=1", label: "Inspo folder", icon: "content" },
  { href: "/techpacks?new=1", label: "Techpack", icon: "techpacks" },
  { href: "/finance?new=1", label: "Finance item", icon: "finance" },
];

type DragProps = Pick<
  React.ComponentProps<"a">,
  "draggable" | "onDragStart" | "onDragOver" | "onDragLeave" | "onDrop" | "onDragEnd"
>;

/** Marks the clicked tab while its page is on the way; globals.css highlights the tab and fades the old page. */
function Pending() {
  return useLinkStatus().pending ? <span className="nav-pending" /> : null;
}

function TabLink({
  slug,
  active,
  badge,
  className = "",
  onClick,
  ...drag
}: {
  slug: TabSlug;
  active: boolean;
  badge?: React.ReactNode;
  className?: string;
  onClick?: () => void;
} & DragProps) {
  // Fetch the whole page as soon as the pointer or finger is on the link, before the click.
  const [intent, setIntent] = useState(false);
  const warm = () => setIntent(true);
  return (
    <Link
      href={`/${slug}`}
      prefetch={intent ? true : null}
      onMouseEnter={warm}
      onTouchStart={warm}
      onFocus={warm}
      onClick={onClick}
      aria-current={active ? "page" : undefined}
      className={`nav-link ${className}`}
      {...drag}
    >
      <Icon name={slug} />
      <span className="nav-label">{TABS.find((t) => t.slug === slug)?.label}</span>
      {badge}
      <Pending />
    </Link>
  );
}

export function Nav({
  initialOrder,
  hasSavedOrder,
  badges,
}: {
  initialOrder: TabSlug[];
  hasSavedOrder: boolean;
  badges: Partial<Record<TabSlug, React.ReactNode>>;
}) {
  const pathname = usePathname();
  const [order, setOrder] = useState(initialOrder);
  const [dragged, setDragged] = useState<TabSlug | null>(null);
  const [over, setOver] = useState<TabSlug | null>(null);
  const [panel, setPanel] = useState<"add" | "more" | null>(null);

  function saveOrder(next: TabSlug[]) {
    setOrder(next);
    writeCookie(TAB_ORDER_COOKIE, next);
  }

  // Carry over an order saved by the previous version of the app.
  useEffect(() => {
    if (hasSavedOrder) return;
    const legacy = localStorage.getItem(LEGACY_ORDER_KEY);
    if (!legacy) return;
    const next = parseTabOrder(legacy.replace(/["[\]/]/g, "").replaceAll(",", "."));
    writeCookie(TAB_ORDER_COOKIE, next);
    localStorage.removeItem(LEGACY_ORDER_KEY);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time migration
    setOrder(next);
  }, [hasSavedOrder]);

  function drop(target: TabSlug) {
    if (dragged && dragged !== target) {
      const next = order.filter((s) => s !== dragged);
      next.splice(order.indexOf(target), 0, dragged);
      saveOrder(next);
    }
    setDragged(null);
    setOver(null);
  }

  const isActive = (slug: TabSlug) => pathname === `/${slug}` || pathname.startsWith(`/${slug}/`);
  const inBar = order.slice(0, 3);

  return (
    <>
      <nav className="sidebar" aria-label="Main">
        <div className="brand">Wandern Ops</div>
        <button type="button" className="btn add-btn" onClick={() => setPanel("add")}>
          <Icon name="plus" size={15} /> Add
        </button>
        <div className="nav-list">
          {order.map((slug) => (
            <TabLink
              key={slug}
              slug={slug}
              active={isActive(slug)}
              badge={badges[slug]}
              className={over === slug && dragged !== slug ? "drag-over" : ""}
              draggable
              onDragStart={() => setDragged(slug)}
              onDragOver={(e) => {
                e.preventDefault();
                setOver(slug);
              }}
              onDragLeave={() => setOver((s) => (s === slug ? null : s))}
              onDrop={(e) => {
                e.preventDefault();
                drop(slug);
              }}
              onDragEnd={() => {
                setDragged(null);
                setOver(null);
              }}
            />
          ))}
        </div>
        <p className="nav-hint">Drag to reorder. The top one opens first.</p>
        <form action={logout}>
          <button type="submit" className="nav-link">
            <Icon name="logout" />
            Log out
          </button>
        </form>
      </nav>

      <nav className="bottombar" aria-label="Main">
        {inBar.slice(0, 2).map((slug) => (
          <TabLink key={slug} slug={slug} active={isActive(slug)} />
        ))}
        <button type="button" className="nav-link bar-add" onClick={() => setPanel("add")} aria-label="Add">
          <Icon name="plus" size={22} />
        </button>
        {inBar.slice(2).map((slug) => (
          <TabLink key={slug} slug={slug} active={isActive(slug)} />
        ))}
        <button
          type="button"
          className="nav-link"
          aria-current={inBar.some(isActive) ? undefined : "page"}
          onClick={() => setPanel("more")}
        >
          <Icon name="more" />
          <span className="nav-label">More</span>
        </button>
      </nav>

      {panel === "add" && (
        <Sheet title="Add" onClose={() => setPanel(null)}>
          <div className="menu-grid">
            {ADD_ITEMS.map((item) => (
              <Link key={item.href} href={item.href} className="menu-item" onClick={() => setPanel(null)}>
                <Icon name={item.icon} size={20} />
                {item.label}
              </Link>
            ))}
          </div>
        </Sheet>
      )}

      {panel === "more" && (
        <Sheet title="Menu" onClose={() => setPanel(null)}>
          <div className="nav-list">
            {order.map((slug) => (
              <TabLink
                key={slug}
                slug={slug}
                active={isActive(slug)}
                badge={badges[slug]}
                onClick={() => setPanel(null)}
              />
            ))}
          </div>
          <form action={logout}>
            <button type="submit" className="nav-link">
              <Icon name="logout" />
              Log out
            </button>
          </form>
        </Sheet>
      )}
    </>
  );
}
