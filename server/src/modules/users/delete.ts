import type { EventBus } from "../../events/bus.js";
import { AppError } from "../../middleware/errors.js";
import type { AuthService } from "../auth/service.js";
import type { AssignmentRepository } from "../mentors/assignments.js";
import type { UserRepository } from "./repository.js";

export async function deleteAccount(input: {
  users: UserRepository;
  assignments: AssignmentRepository;
  auth: AuthService;
  bus: EventBus;
  actorId: string;
  userId: string;
  requestId?: string | null;
  revokeSessions?: (userId: string) => Promise<void>;
}): Promise<void> {
  if (input.actorId === input.userId) {
    throw new AppError(400, "VALIDATION_ERROR", "You cannot delete your own account.");
  }
  const current = await input.users.findById(input.userId);
  if (!current) {
    throw new AppError(404, "NOT_FOUND", "That person was not found.");
  }
  if (current.role !== "MENTOR" && current.role !== "STUDENT") {
    throw new AppError(400, "VALIDATION_ERROR", "Only a mentor or a student can be deleted. Deactivate an administrator instead.");
  }
  await input.assignments.release(current.id);
  await input.auth.discardTokens(current.id);
  const removed = await input.users.delete(current.id);
  if (!removed) {
    throw new AppError(404, "NOT_FOUND", "That person was not found.");
  }
  await input.bus.emit({
    action: "user.deleted",
    actorId: input.actorId,
    subjectType: "User",
    subjectId: current.id,
    before: { email: current.email, role: current.role, name: current.name },
    requestId: input.requestId ?? null,
  });
  await input.revokeSessions?.(current.id);
}
