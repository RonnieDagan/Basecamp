"use client";

import { useState } from "react";
import type { Platform, Post, PostStatus } from "@prisma/client";
import { platformColors, platformLabels, statusLabels, typeLabels } from "@/lib/content-labels";
import { formatDay, isoDay } from "@/lib/format";
import { parsePost } from "@/lib/records";
import { useRecordList } from "@/hooks/use-record-list";
import { useToday } from "@/hooks/use-stored";
import { buildCells, DOW_LABELS, MONTH_NAMES } from "@/components/date-picker";
import { DateField, Field, NotesField, Options, SelectField } from "@/components/fields";
import { FileDrop, FileGallery, uploadForm } from "@/components/file-gallery";
import { Icon } from "@/components/icons";
import { RecordSheet } from "@/components/sheet";
import { Empty, ViewHeader } from "@/components/ui";
import {
  createPost,
  deletePost,
  deletePostImage,
  setPostStatus,
  updatePost,
  uploadPostImage,
} from "./actions";

/** Days in a row, ending today, with something posted. */
function countStreak(posts: Post[], today: string) {
  const posted = new Set(posts.filter((p) => p.status === "Posted").map((p) => isoDay(p.date)));
  const cursor = new Date(today);
  let streak = 0;
  while (posted.has(isoDay(cursor))) {
    streak++;
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }
  return streak;
}

export function ContentView({ posts }: { posts: Post[] }) {
  const today = useToday();
  const { records, run, edit, add, sheet } = useRecordList({
    path: "/content",
    server: posts,
    parse: parsePost,
    defaults: { imageUrl: null, imageFilename: null },
    invalidMessage: "Pick a date for this post first.",
    create: createPost,
    update: updatePost,
    remove: deletePost,
  });
  const [day, setDay] = useState<string | null>(null);
  const [platform, setPlatform] = useState<Platform | "all">("all");
  const [status, setStatus] = useState<PostStatus | "all">("all");

  const filtered = records.filter(
    (p) => (platform === "all" || p.platform === platform) && (status === "all" || p.status === status)
  );
  const visible = filtered
    .filter((p) => !day || isoDay(p.date) === day)
    .sort((a, b) => b.date.getTime() - a.date.getTime());

  const stats = [
    {
      label: "Posts this month",
      value: records.filter((p) => p.status === "Posted" && isoDay(p.date).slice(0, 7) === today.slice(0, 7)).length,
    },
    { label: "Day streak", value: countStreak(records, today) },
    { label: "Idea backlog", value: records.filter((p) => p.status === "Idea" || p.status === "Scripted").length },
  ];

  const open = records.find((p) => p.id === sheet?.id);

  return (
    <section>
      <ViewHeader title="Content calendar" addLabel="Add post" onAdd={add} />

      <div className="stats three">
        {stats.map((s) => (
          <div className="stat" key={s.label}>
            <span className="stat-n">{s.value}</span>
            <span className="stat-l">{s.label}</span>
          </div>
        ))}
      </div>

      <div className="content-layout">
        <Month posts={filtered} today={today} day={day} onPick={(iso) => setDay(iso === day ? null : iso)} />

        <div>
          <div className="toolbar">
            <select aria-label="Filter by platform" value={platform} onChange={(e) => setPlatform(e.target.value as Platform | "all")}>
              <option value="all">All platforms</option>
              <Options labels={platformLabels} />
            </select>
            <select aria-label="Filter by status" value={status} onChange={(e) => setStatus(e.target.value as PostStatus | "all")}>
              <option value="all">All statuses</option>
              <Options labels={statusLabels} />
            </select>
            {day && (
              <button type="button" className="btn ghost small" onClick={() => setDay(null)}>
                {formatDay(new Date(day), today)} <Icon name="close" size={13} />
              </button>
            )}
          </div>

          {visible.length === 0 ? (
            <Empty>{records.length === 0 ? "No posts yet." : "No posts match these filters."}</Empty>
          ) : (
            <div className="list">
              {visible.map((p) => (
                <div className="row" key={p.id}>
                  {p.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img className="row-thumb" src={p.imageUrl} alt="" loading="lazy" decoding="async" />
                  ) : (
                    <span className="row-thumb empty-thumb" style={{ color: platformColors[p.platform] }}>
                      <Icon name="image" size={16} />
                    </span>
                  )}
                  <div className="row-main stacked">
                    <button type="button" className="row-title" onClick={() => edit(p)}>
                      {typeLabels[p.type]}
                      {p.product && `, ${p.product}`}
                    </button>
                    <span className="row-note">
                      <span className="dot" style={{ background: platformColors[p.platform] }} />{" "}
                      {[platformLabels[p.platform], p.partner, p.notes].filter(Boolean).join(" · ")}
                    </span>
                  </div>
                  <span className="row-date">{formatDay(p.date, today)}</span>
                  <select
                    className={`pill pill-${p.status === "Posted" ? "moss" : p.status === "Scheduled" ? "amber" : "dim"}`}
                    aria-label={`Status of ${typeLabels[p.type]}, ${formatDay(p.date, today)}`}
                    value={p.status}
                    onChange={(e) => {
                      const next = e.target.value as PostStatus;
                      run({ type: "update", id: p.id, patch: { status: next } }, () => setPostStatus(p.id, next));
                    }}
                  >
                    <Options labels={statusLabels} />
                  </select>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {sheet && (
        <RecordSheet
          key={sheet.id}
          title={sheet.isNew ? "New post" : "Edit post"}
          {...sheet.props}
          before={
            !sheet.isNew && (
              <div className="sheet-files single">
                <FileGallery
                  files={
                    open?.imageUrl
                      ? [
                          {
                            id: open.id,
                            parentId: open.id,
                            url: open.imageUrl,
                            filename: open.imageFilename ?? "Image",
                            mimeType: "image/*",
                            size: null,
                          },
                        ]
                      : []
                  }
                  onDelete={() =>
                    run({ type: "update", id: sheet.id, patch: { imageUrl: null, imageFilename: null } }, () =>
                      deletePostImage(sheet.id)
                    )
                  }
                />
                <FileDrop
                  accept="image/*"
                  multiple={false}
                  label={open?.imageUrl ? "Replace image" : "Add image"}
                  upload={(list) => uploadPostImage(uploadForm(sheet.id, list))}
                />
              </div>
            )
          }
        >
          <div className="form-grid">
            <SelectField label="Platform" name="platform" labels={platformLabels} defaultValue={sheet.draft?.platform ?? "Instagram"} />
            <SelectField label="Type" name="type" labels={typeLabels} defaultValue={sheet.draft?.type ?? "Reel"} />
            <DateField label="Date" name="date" defaultValue={sheet.draft?.date ?? new Date(day ?? today)} />
            <SelectField label="Status" name="status" labels={statusLabels} defaultValue={sheet.draft?.status ?? "Idea"} />
            <Field label="Linked product">
              <input name="product" defaultValue={sheet.draft?.product ?? ""} placeholder="Trailhead hat" />
            </Field>
            <Field label="UGC partner">
              <input name="partner" defaultValue={sheet.draft?.partner ?? ""} placeholder="Creator handle" />
            </Field>
          </div>
          <NotesField
            label="Idea / caption"
            defaultValue={sheet.draft?.notes}
            placeholder="Hook, caption draft or shot list"
          />
          {sheet.isNew && <p className="field-hint">You can add an image once it&apos;s saved.</p>}
        </RecordSheet>
      )}
    </section>
  );
}

function Month({
  posts,
  today,
  day,
  onPick,
}: {
  posts: Post[];
  today: string;
  day: string | null;
  onPick: (iso: string) => void;
}) {
  const [offset, setOffset] = useState(0);
  const first = new Date(Number(today.slice(0, 4)), Number(today.slice(5, 7)) - 1 + offset, 1);

  const byDay = new Map<string, Post[]>();
  for (const p of posts) {
    const iso = isoDay(p.date);
    byDay.set(iso, [...(byDay.get(iso) ?? []), p]);
  }

  return (
    <div className="card month">
      <div className="cal-head">
        <button type="button" className="icon-btn small" onClick={() => setOffset(offset - 1)} aria-label="Previous month">
          <Icon name="back" size={16} />
        </button>
        <span>
          {MONTH_NAMES[first.getMonth()]} {first.getFullYear()}
        </span>
        <button type="button" className="icon-btn small" onClick={() => setOffset(offset + 1)} aria-label="Next month">
          <Icon name="chevron" size={16} />
        </button>
      </div>
      <div className="cal-grid">
        {DOW_LABELS.map((d, i) => (
          <div key={i} className="cal-dow">
            {d}
          </div>
        ))}
        {buildCells(first.getFullYear(), first.getMonth()).map((cell, i) => {
          const { iso } = cell;
          if (!iso) {
            return (
              <div key={i} className="cal-day other">
                {cell.label}
              </div>
            );
          }
          const dayPosts = byDay.get(iso) ?? [];
          return (
            <button
              key={i}
              type="button"
              className={`cal-day${iso === today ? " today" : ""}${iso === day ? " selected" : ""}`}
              aria-pressed={iso === day}
              aria-label={`${formatDay(new Date(iso), today)}, ${dayPosts.length} posts`}
              onClick={() => onPick(iso)}
            >
              {cell.label}
              {dayPosts.length > 0 && (
                <span className="pips">
                  {dayPosts.slice(0, 3).map((p) => (
                    <span key={p.id} className="pip" style={{ background: platformColors[p.platform] }} />
                  ))}
                </span>
              )}
            </button>
          );
        })}
      </div>
      <div className="legend">
        {(Object.keys(platformLabels) as Platform[]).map((p) => (
          <span key={p}>
            <span className="dot" style={{ background: platformColors[p] }} /> {platformLabels[p]}
          </span>
        ))}
      </div>
    </div>
  );
}
