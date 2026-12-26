import { prisma } from "@/lib/prisma";
import { ScratchpadsView } from "./scratchpads-view";

// Early scratchpads were saved as plain text. Turn their line breaks into markup so they
// don't collapse into one long line in the rich text editor.
const LOOKS_LIKE_HTML = /<[a-z][\s\S]*>/i;

function toHtml(content: string) {
  if (LOOKS_LIKE_HTML.test(content)) return content;
  const escaped = content.replace(/&(?!\w+;)/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  return escaped
    .split(/\r\n|\r|\n/)
    .map((line) => `<div>${line || "<br>"}</div>`)
    .join("");
}

export async function ScratchpadSection() {
  const pads = await prisma.scratchpad.findMany({ orderBy: { createdAt: "asc" } });
  return <ScratchpadsView pads={pads.map((p) => ({ ...p, content: p.content ? toHtml(p.content) : "" }))} />;
}
