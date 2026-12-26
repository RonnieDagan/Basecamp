import { postImages } from "@/lib/files";
import { prisma } from "@/lib/prisma";
import { ContentView } from "./content-view";

export async function ContentSection() {
  const [posts, images] = await Promise.all([
    prisma.post.findMany({ orderBy: { date: "desc" }, omit: { imageUrl: true } }),
    postImages(),
  ]);
  return <ContentView posts={posts.map((p) => ({ ...p, imageUrl: images.get(p.id) ?? null }))} />;
}
