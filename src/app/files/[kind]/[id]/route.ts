import { prisma } from "@/lib/prisma";

type Stored = { url: string | null; filename: string | null };

async function findFile(kind: string, id: string): Promise<Stored | null> {
  switch (kind) {
    case "techpack": {
      const f = await prisma.techpackImage.findUnique({ where: { id } });
      return f && { url: f.blobUrl, filename: f.filename };
    }
    case "attachment": {
      const f = await prisma.attachment.findUnique({ where: { id } });
      return f && { url: f.blobUrl, filename: f.filename };
    }
    case "inspo": {
      const f = await prisma.inspoItem.findUnique({ where: { id } });
      return f && f.type !== "Link" ? { url: f.url, filename: f.filename } : null;
    }
    case "post": {
      const f = await prisma.post.findUnique({ where: { id } });
      return f && { url: f.imageUrl, filename: f.imageFilename };
    }
    default:
      return null;
  }
}

/** Serves files stored in the database. Sits behind the same password gate as every page. */
export async function GET(_request: Request, ctx: RouteContext<"/files/[kind]/[id]">) {
  const { kind, id } = await ctx.params;
  const file = await findFile(kind, id);
  if (!file?.url) return new Response("Not found", { status: 404 });
  if (!file.url.startsWith("data:")) return Response.redirect(file.url);

  const comma = file.url.indexOf(",");
  const mimeType = file.url.slice(5, comma).split(";")[0] || "application/octet-stream";
  const inline = /^(image|video)\//.test(mimeType);
  const name = encodeURIComponent(file.filename || "file");

  return new Response(Buffer.from(file.url.slice(comma + 1), "base64"), {
    headers: {
      "Content-Type": mimeType,
      "Content-Disposition": `${inline ? "inline" : "attachment"}; filename*=UTF-8''${name}`,
      "Cache-Control": "private, max-age=31536000, immutable",
      // An uploaded SVG or HTML file must never run scripts as part of the app.
      "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; sandbox",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
