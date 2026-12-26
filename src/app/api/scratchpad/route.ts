import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";

/**
 * Autosave for scratchpads. A plain endpoint rather than a server action so typing never
 * queues behind other saves, and so the last edit still goes out as the tab closes.
 */
export async function POST(request: Request) {
  // Requiring JSON stops other sites from posting here with a plain form.
  if (!request.headers.get("content-type")?.startsWith("application/json")) {
    return new Response("Expected JSON", { status: 415 });
  }
  const body = await request.json().catch(() => null);
  if (typeof body?.id !== "string" || typeof body?.content !== "string") {
    return new Response("Bad request", { status: 400 });
  }
  const { count } = await prisma.scratchpad.updateMany({
    where: { id: body.id },
    data: { content: body.content },
  });
  if (count === 0) return new Response("Not found", { status: 404 });
  revalidatePath("/dashboard");
  const pad = await prisma.scratchpad.findUnique({ where: { id: body.id }, select: { updatedAt: true } });
  return Response.json({ savedAt: pad?.updatedAt.getTime() ?? 0 });
}
