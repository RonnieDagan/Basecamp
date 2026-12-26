"use client";

import { useState } from "react";
import type { Domain, Task, TaskList, TaskStatus } from "@prisma/client";
import { daysUntil, formatDue } from "@/lib/format";
import { parseTask } from "@/lib/records";
import {
  domainColors,
  domainLabels,
  listLabels,
  priorityColors,
  priorityLabels,
  priorityOrder,
  statusLabels,
} from "@/lib/task-labels";
import { useRecordList } from "@/hooks/use-record-list";
import { useStored, useToday } from "@/hooks/use-stored";
import { DateField, Field, NotesField, Options, SelectField } from "@/components/fields";
import { Icon } from "@/components/icons";
import { RecordSheet } from "@/components/sheet";
import { Empty, ViewHeader } from "@/components/ui";
import {
  createTask,
  deleteTask,
  saveTaskOrder,
  setTaskStatus,
  updateTask,
} from "./actions";
import { customOrder, moveBefore } from "./order";

const SORTS = { due: "Due date", priority: "Priority", domain: "Domain", custom: "My order" };
type Sort = keyof typeof SORTS;

const LISTS = Object.keys(listLabels) as TaskList[];

const STATUS_TONES: Record<TaskStatus, string> = {
  NotStarted: "dim",
  InProgress: "amber",
  Blocked: "clay",
  Done: "moss",
};

const dueTime = (t: Task) => t.dueDate?.getTime() ?? Infinity;

function sortTasks(tasks: Task[], sort: Exclude<Sort, "custom">) {
  const byDue = (a: Task, b: Task) => (dueTime(a) === dueTime(b) ? 0 : dueTime(a) - dueTime(b));
  const compare = {
    due: byDue,
    priority: (a: Task, b: Task) => priorityOrder[a.priority] - priorityOrder[b.priority] || byDue(a, b),
    domain: (a: Task, b: Task) => domainLabels[a.domain].localeCompare(domainLabels[b.domain]) || byDue(a, b),
  }[sort];
  return [...tasks].sort(compare);
}

export function TasksView({ tasks }: { tasks: Task[] }) {
  const today = useToday();
  const { records, run, edit, add, sheet } = useRecordList({
    path: "/tasks",
    server: tasks,
    parse: parseTask,
    defaults: { order: null },
    create: createTask,
    update: updateTask,
    remove: deleteTask,
  });

  const [domain, setDomain] = useState<Domain | "all">("all");
  const [storedSort, setSort] = useStored("wandern:task-sort");
  const sort: Sort =
    storedSort && Object.hasOwn(SORTS, storedSort)
      ? (storedSort as Sort)
      : tasks.some((t) => t.order !== null)
        ? "custom"
        : "due";
  /** The list shown on small screens, and the one new tasks go to. */
  const [current, setCurrent] = useState<TaskList>("Wandern");
  const [showDone, setShowDone] = useState<Partial<Record<TaskList, boolean>>>({});

  // Kept whole (hidden tasks included) so dragging in a filtered list never scrambles the rest.
  const fullOrder = customOrder(records);
  const visible = (sort === "custom" ? fullOrder : sortTasks(records, sort)).filter(
    (t) => domain === "all" || t.domain === domain
  );
  const openIn = (list: TaskList) => visible.filter((t) => t.list === list && t.status !== "Done");

  function setStatus(task: Task, status: TaskStatus) {
    run({ type: "update", id: task.id, patch: { status } }, () => setTaskStatus(task.id, status));
  }

  function move(id: string, list: TaskList, beforeId: string | null) {
    const before = fullOrder.map((t) => t.id);
    const ids = moveBefore(before, id, beforeId);
    const changesList = records.some((t) => t.id === id && t.list !== list);
    if (!changesList && ids.every((x, i) => x === before[i])) return;
    const saving = saveTaskOrder(ids, changesList ? { id, list } : undefined);
    const position = new Map(ids.map((x, i) => [x, i + 1]));
    for (const t of records) {
      const patch = { order: position.get(t.id), ...(t.id === id && { list }) };
      void run({ type: "update", id: t.id, patch }, () => saving);
    }
  }

  const drag = useRowDrag(move);

  function moveByKey(task: Task, delta: -1 | 1) {
    const rows = openIn(task.list);
    const index = rows.findIndex((t) => t.id === task.id);
    const target = rows[delta === -1 ? index - 1 : index + 2];
    if (delta === -1 && !target) return;
    move(task.id, task.list, target?.id ?? null);
  }

  function taskRow(task: Task) {
    const isDone = task.status === "Done";
    const late = !isDone && task.dueDate && daysUntil(task.dueDate, today) < 0;
    return (
      <div key={task.id} data-row-id={isDone ? undefined : task.id} className={`row${isDone ? " done" : ""}${drag.className(task.id)}`}>
        {sort === "custom" && !isDone && (
          <button
            type="button"
            className="drag-handle"
            aria-label={`Move ${task.title}. Drag, or use the up and down arrow keys.`}
            {...drag.handle(task.id)}
            onKeyDown={(e) => {
              if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
              e.preventDefault();
              moveByKey(task, e.key === "ArrowUp" ? -1 : 1);
            }}
          >
            ⠿
          </button>
        )}
        <button
          type="button"
          className="check"
          role="checkbox"
          aria-checked={isDone}
          aria-label={`Done: ${task.title}`}
          onClick={() => setStatus(task, isDone ? "NotStarted" : "Done")}
        >
          <Icon name="check" size={13} />
        </button>
        <div className="row-main">
          <button type="button" className="row-title" onClick={() => edit(task)}>
            {task.title}
          </button>
          {task.description && <span className="row-note">{task.description}</span>}
          <div className="task-meta">
            {(task.priority === "Urgent" || task.priority === "High") && !isDone && (
              <span style={{ color: priorityColors[task.priority] }}>{priorityLabels[task.priority]}</span>
            )}
            <span>
              <span className="dot" style={{ background: domainColors[task.domain] }} />
              {domainLabels[task.domain]}
            </span>
            {task.dueDate && <span className={late ? "late" : undefined}>{formatDue(task.dueDate, today)}</span>}
          </div>
        </div>
        <select
          className={`pill pill-${STATUS_TONES[task.status]}`}
          aria-label={`Status of ${task.title}`}
          value={task.status}
          onChange={(e) => setStatus(task, e.target.value as TaskStatus)}
        >
          <Options labels={statusLabels} />
        </select>
      </div>
    );
  }

  return (
    <section>
      <ViewHeader title="Tasks" addLabel="Add task" onAdd={add} />

      <div className="toolbar">
        <select aria-label="Filter by domain" value={domain} onChange={(e) => setDomain(e.target.value as Domain | "all")}>
          <option value="all">All domains</option>
          <Options labels={domainLabels} />
        </select>
        <label className="inline-select">
          Sort by
          <select value={sort} onChange={(e) => setSort(e.target.value)}>
            <Options labels={SORTS} />
          </select>
        </label>
      </div>

      <div className="tabs task-tabs">
        {LISTS.map((list) => (
          <button key={list} type="button" aria-pressed={current === list} onClick={() => setCurrent(list)}>
            {listLabels[list]}
            <span className="count">{openIn(list).length}</span>
          </button>
        ))}
      </div>

      <div className="task-lists">
        {LISTS.map((list) => {
          const open = openIn(list);
          const done = visible.filter((t) => t.list === list && t.status === "Done");
          return (
            <section
              key={list}
              className={`task-list${current === list ? " current" : ""}`}
              data-list={list}
              aria-label={`${listLabels[list]} tasks`}
            >
              <header>
                <h2>{listLabels[list]}</h2>
                <span className="count">{open.length}</span>
                <button
                  type="button"
                  className="btn ghost small"
                  aria-label={`Add ${listLabels[list]} task`}
                  onClick={() => {
                    setCurrent(list);
                    add();
                  }}
                >
                  <Icon name="plus" size={14} /> Add
                </button>
              </header>
              {open.length === 0 && (
                <Empty>
                  {records.some((t) => t.list === list) ? "Nothing open here. Nice work." : "No tasks here yet."}
                </Empty>
              )}
              <div className="list">
                {open.map(taskRow)}
                {drag.active && <div data-row-id="" className={`drop-end${drag.className(`end:${list}`)}`} />}
              </div>
              {done.length > 0 && (
                <div className="group">
                  <button
                    type="button"
                    className="group-toggle"
                    aria-expanded={!!showDone[list]}
                    onClick={() => setShowDone((s) => ({ ...s, [list]: !s[list] }))}
                  >
                    <Icon name="chevron" size={14} /> Done <span className="count">{done.length}</span>
                  </button>
                  {showDone[list] && <div className="list">{done.map(taskRow)}</div>}
                </div>
              )}
            </section>
          );
        })}
      </div>

      {sheet && (
        <RecordSheet key={sheet.id} title={sheet.isNew ? "New task" : "Edit task"} {...sheet.props}>
          <Field label="Title">
            <input
              name="title"
              required
              autoFocus={sheet.isNew}
              defaultValue={sheet.draft?.title}
              placeholder="Confirm quote with manufacturer"
            />
          </Field>
          <div className="form-grid">
            <SelectField label="List" name="list" labels={listLabels} defaultValue={sheet.draft?.list ?? current} />
            <DateField label="Due date" name="dueDate" defaultValue={sheet.draft?.dueDate} />
            <SelectField label="Priority" name="priority" labels={priorityLabels} defaultValue={sheet.draft?.priority ?? "Medium"} />
            <SelectField
              label="Domain"
              name="domain"
              labels={domainLabels}
              defaultValue={sheet.draft?.domain ?? (domain === "all" ? "General" : domain)}
            />
            <SelectField label="Status" name="status" labels={statusLabels} defaultValue={sheet.draft?.status ?? "NotStarted"} />
          </div>
          <NotesField
            label="Description"
            name="description"
            defaultValue={sheet.draft?.description}
            placeholder="Details, links or context"
          />
        </RecordSheet>
      )}
    </section>
  );
}

/** Pointer-based dragging, so it works with a mouse and a finger. Rows can go to either list. */
function useRowDrag(onMove: (id: string, list: TaskList, beforeId: string | null) => void) {
  const [active, setActive] = useState<string | null>(null);
  /** Where the dragged row would land: above `beforeId`, or at the end of `list`. */
  const [target, setTarget] = useState<{ list: TaskList; beforeId: string | null } | null>(null);
  const targetKey = target && (target.beforeId ?? `end:${target.list}`);

  function finish(commit: boolean) {
    if (commit && active !== null && target && target.beforeId !== active) {
      onMove(active, target.list, target.beforeId);
    }
    setActive(null);
    setTarget(null);
  }

  function track(handle: Element, x: number, y: number) {
    const own = handle.closest<HTMLElement>(".task-list");
    const lists = [...(own?.parentElement?.querySelectorAll<HTMLElement>(".task-list") ?? [])];
    const over = lists.find((el) => {
      const box = el.getBoundingClientRect();
      return x >= box.left && x <= box.right;
    });
    const list = over ?? own;
    if (!list) return;
    const next = [...list.querySelectorAll<HTMLElement>("[data-row-id]")].find((el) => {
      const box = el.getBoundingClientRect();
      return y < box.top + box.height / 2;
    });
    setTarget({ list: list.dataset.list as TaskList, beforeId: next?.dataset.rowId || null });
  }

  return {
    active,
    className: (id: string) => (id === active ? " dragging" : active !== null && id === targetKey ? " drop-target" : ""),
    handle: (id: string) => ({
      onPointerDown: (e: React.PointerEvent) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        setActive(id);
      },
      onPointerMove: (e: React.PointerEvent) => {
        if (active !== null) track(e.currentTarget, e.clientX, e.clientY);
      },
      onPointerUp: () => finish(true),
      onPointerCancel: () => finish(false),
    }),
  };
}
