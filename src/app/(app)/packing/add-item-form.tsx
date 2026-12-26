"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Icon } from "@/components/icons";
import { Field } from "@/components/fields";

type CatalogEntry = { name: string; sizes: string[] };

export function AddItemForm({
  catalog,
  onAdd,
}: {
  catalog: CatalogEntry[];
  onAdd: (productName: string, rows: Array<{ size: string; needed: number }>) => void;
}) {
  const inputId = useId();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [resetKey, setResetKey] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  const trimmed = query.trim();
  const matched = catalog.find((c) => c.name.toLowerCase() === trimmed.toLowerCase()) ?? null;
  const filtered = trimmed
    ? catalog.filter((c) => c.name.toLowerCase().includes(trimmed.toLowerCase()))
    : catalog;

  function choose(name: string) {
    setQuery(name);
    setOpen(false);
  }

  function submit(formData: FormData) {
    const count = (key: string) => Math.round(Number(formData.get(key) ?? 0));
    const rows = matched?.sizes.length
      ? matched.sizes.map((size) => ({ size, needed: count(`size__${size}`) }))
      : [{ size: String(formData.get("size") ?? "").trim(), needed: count("needed") }];
    const wanted = rows.filter((r) => r.size && r.needed > 0);
    const productName = matched?.name ?? trimmed;
    if (!productName || wanted.length === 0) return;

    onAdd(productName, wanted);
    setQuery("");
    setOpen(false);
    setResetKey((k) => k + 1);
  }

  return (
      <form
        key={resetKey}
        className="form packing-add"
        onSubmit={(e) => {
          e.preventDefault();
          submit(new FormData(e.currentTarget));
        }}
      >
        <div className="field combo" ref={containerRef}>
          <label className="field-label" htmlFor={inputId}>
            Product
          </label>
          <input
            id={inputId}
            name="productName"
            required
            placeholder="Search the catalog or type a new product…"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setOpen(true);
            }}
            onFocus={() => setOpen(true)}
            autoComplete="off"
          />
          {open && (
            <div className="combo-popup">
              {filtered.length === 0 ? (
                <div className="combo-empty">
                  No catalog match — this will be added as a one-off product.
                </div>
              ) : (
                filtered.map((c) => (
                  <button
                    type="button"
                    key={c.name}
                    className="combo-option"
                    onClick={() => choose(c.name)}
                  >
                    <span>{c.name}</span>
                    <span className="field-hint">{c.sizes.length > 0 ? c.sizes.join(", ") : "no sizes set"}</span>
                  </button>
                ))
              )}
            </div>
          )}
        </div>

        {matched && matched.sizes.length > 0 ? (
            <div className="size-grid">
              {matched.sizes.map((s) => (
                <Field label={s} key={s}>
                  <input name={`size__${s}`} type="number" inputMode="numeric" min="0" step="1" placeholder="0" />
                </Field>
              ))}
            </div>
        ) : (
          <div className="form-grid">
            <Field label="Size">
              <input name="size" required placeholder="M, or One Size" />
            </Field>
            <Field label="Quantity">
              <input name="needed" type="number" inputMode="numeric" min="1" step="1" required placeholder="1" />
            </Field>
          </div>
        )}

        <div>
          <button type="submit" className="btn ghost">
            <Icon name="plus" size={15} /> Add to list
          </button>
        </div>
      </form>
  );
}
