import { TaskStatus } from "@prisma/client";

/**
 * Calculates percentage of completed tasks (status == DO).
 * Returns 0 if total non-deleted tasks is 0.
 */
export function calculateProgressPercentage(
  tasks: { status: TaskStatus }[],
): number {
  if (!tasks || tasks.length === 0) return 0;
  const doneTasks = tasks.filter((t) => t.status === TaskStatus.DO).length;
  return Math.round((doneTasks / tasks.length) * 100);
}

/**
 * Calculates total project members (1 Creator + internal members count + client members count).
 */
export function calculateTotalMembers(
  internalCount: number,
  clientCount: number,
  includeCreator: boolean = true,
): number {
  return (includeCreator ? 1 : 0) + (internalCount || 0) + (clientCount || 0);
}
