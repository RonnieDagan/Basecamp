"use client";

import type { CatalogProduct } from "@prisma/client";
import { parseCatalogProduct } from "@/lib/records";
import { useRecordList } from "@/hooks/use-record-list";
import { Field } from "@/components/fields";
import { Icon } from "@/components/icons";
import { RecordSheet } from "@/components/sheet";
import { Empty } from "@/components/ui";
import { createCatalogProduct, deleteCatalogProduct, updateCatalogProduct } from "./actions";

export function CatalogView({ products }: { products: CatalogProduct[] }) {
  const { records, edit, add, sheet } = useRecordList({
    path: "/packing",
    server: products,
    parse: (fd) => {
      const fields = parseCatalogProduct(fd);
      const taken = products.some((p) => p.name === fields?.name && p.id !== fd.get("id"));
      return taken ? null : fields;
    },
    defaults: {},
    invalidMessage: "That product is already in the catalog.",
    create: createCatalogProduct,
    update: updateCatalogProduct,
    remove: deleteCatalogProduct,
  });
  const sorted = [...records].sort((a, b) => a.name.localeCompare(b.name));

  return (
    <details className="card disclosure">
      <summary>
        <Icon name="chevron" size={14} /> Product catalog <span className="count">{records.length}</span>
      </summary>
      {sorted.length === 0 ? (
        <Empty>No products yet. Saved products fill in their sizes when you build a list.</Empty>
      ) : (
        <div className="list flat">
          {sorted.map((p) => (
            <div className="row" key={p.id}>
              <div className="row-main">
                <button type="button" className="row-title" onClick={() => edit(p)}>
                  {p.name}
                </button>
              </div>
              <span className="row-meta">{p.sizes.join(", ") || "No sizes"}</span>
            </div>
          ))}
        </div>
      )}
      <button type="button" className="btn ghost small" onClick={add}>
        <Icon name="plus" size={14} /> Add product
      </button>

      {sheet && (
        <RecordSheet key={sheet.id} title={sheet.isNew ? "New product" : "Edit product"} {...sheet.props}>
          <Field label="Product name">
            <input
              name="name"
              required
              autoFocus={sheet.isNew}
              defaultValue={sheet.draft?.name}
              placeholder="Bear Family Thermal - White"
            />
          </Field>
          <Field label="Sizes" hint="Separate with commas.">
            <input name="sizes" defaultValue={sheet.draft?.sizes.join(", ")} placeholder="XS, S, M, L, XL" />
          </Field>
        </RecordSheet>
      )}
    </details>
  );
}
