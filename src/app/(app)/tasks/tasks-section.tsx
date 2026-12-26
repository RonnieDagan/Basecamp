import { prisma } from "@/lib/prisma";
import { TasksView } from "./tasks-view";

export async function TasksSection() {
  return <TasksView tasks={await prisma.task.findMany({ orderBy: { createdAt: "desc" } })} />;
}
