import { hashPassword } from "../modules/auth/passwords.js";
import { AuthService } from "../modules/auth/service.js";
import { createMemoryTokenRepository } from "../modules/auth/tokens.js";
import { createMemoryAuditLogRepository, type AuditLogRepository } from "../modules/audit/repository.js";
import { registerAuditSubscriber } from "../modules/audit/subscriber.js";
import { createMemoryAssessmentRepository, type AssessmentRepository } from "../modules/assessments/repository.js";
import { createMemoryCohortRepository, type CohortRepository } from "../modules/cohorts/repository.js";
import { createMemoryLearningPathRepository } from "../modules/learning/paths.js";
import { createMemoryWorkRepository } from "../modules/learning/work.js";
import { createMemoryAssignmentRepository, type AssignmentRepository } from "../modules/mentors/assignments.js";
import { createMemoryNotificationRepository, type NotificationRepository } from "../modules/notifications/repository.js";
import { createMemoryPreferenceRepository } from "../modules/notifications/preferences.js";
import { registerNotificationSubscriber } from "../modules/notifications/subscriber.js";
import { createMemoryResourceRepository } from "../modules/resources/repository.js";
import { createMemoryUploadRepository } from "../modules/resources/uploads.js";
import { createMemoryUserRepository, type UserRecord, type UserRepository } from "../modules/users/repository.js";
import request from "supertest";
import { pino } from "pino";
import type { Express } from "express";
import { createApp } from "../app.js";
import { EventBus } from "../events/bus.js";
import { createMemoryObjectStorage } from "../platform/storage.js";
import { createDeliveryBridge, type DeliveryBridge } from "../realtime/delivery.js";

const logger = pino({ level: "silent" });

export const PASSWORD = "Correct1";

export type Platform = {
  app: Express;
  users: UserRepository;
  cohorts: CohortRepository;
  mentorAssignments: AssignmentRepository;
  assessments: AssessmentRepository;
  notifications: NotificationRepository;
  auditLog: AuditLogRepository;
  storage: ReturnType<typeof createMemoryObjectStorage>;
  delivery: DeliveryBridge;
  bus: EventBus;
  now: () => Date;
  setClock: (value: Date) => void;
  cohortId: string;
  admin: UserRecord;
  secondAdmin: UserRecord;
  grace: UserRecord;
  alan: UserRecord;
  ada: UserRecord;
  bea: UserRecord;
  idle: UserRecord;
};

export async function createPlatform(options?: {
  clientOrigin?: string;
  loginLimit?: { limit: number; windowMs: number };
  resetLimit?: { limit: number; windowMs: number };
  tickingClock?: boolean;
}): Promise<Platform> {
  let clock = new Date("2026-08-01T12:00:00.000Z");
  let setAt = Date.now();
  const now = () => (options?.tickingClock ? new Date(clock.getTime() + (Date.now() - setAt)) : clock);
  const users = createMemoryUserRepository();
  const cohorts = createMemoryCohortRepository();
  const mentorAssignments = createMemoryAssignmentRepository();
  const assessments = createMemoryAssessmentRepository();
  const notifications = createMemoryNotificationRepository();
  const auditLog = createMemoryAuditLogRepository();
  const storage = createMemoryObjectStorage(now);
  const delivery = createDeliveryBridge();
  const bus = new EventBus(logger);
  registerAuditSubscriber(bus, auditLog);
  registerNotificationSubscriber(bus, {
    users,
    notifications,
    preferences: createMemoryPreferenceRepository(),
    delivery,
    logger,
    now,
  });
  const service = new AuthService({
    users,
    tokens: createMemoryTokenRepository(),
    mailer: { async send() {} },
    bus,
    logger,
    appBaseUrl: options?.clientOrigin ?? "http://localhost:5173",
    passwordRounds: 4,
    exposeInviteLinks: true,
    now,
  });
  const app = createApp({
    clientOrigin: options?.clientOrigin ?? "http://localhost:5173",
    isDbReady: () => true,
    logger,
    eventBus: bus,
    auth: {
      service,
      users,
      sessionSecret: "test-session-secret",
      secureCookies: false,
      loginLimit: options?.loginLimit,
      resetLimit: options?.resetLimit,
      directory: { cohorts, assignments: mentorAssignments },
    },
    resources: {
      repository: createMemoryResourceRepository(),
      uploads: createMemoryUploadRepository(),
      storage,
    },
    learning: {
      paths: createMemoryLearningPathRepository(),
      work: createMemoryWorkRepository(),
      assessments,
      now,
      runner: {
        mode: "manual",
        async run() {
          return { status: "pending_review", cases: [] };
        },
      },
    },
    messaging: {
      notifications,
      preferences: createMemoryPreferenceRepository(),
      delivery,
      now,
    },
    audit: { log: auditLog },
  });
  const cohort = await cohorts.create({
    name: "2026 First Year",
    academicYear: "2026-27",
    startDate: new Date("2026-08-01T00:00:00.000Z"),
    endDate: new Date("2027-05-31T00:00:00.000Z"),
  });
  const admin = await person(users, { name: "Admin", email: "admin@example.com", role: "ADMIN" });
  const secondAdmin = await person(users, { name: "Mina", email: "mina@example.com", role: "ADMIN" });
  const grace = await person(users, { name: "Grace", email: "grace@example.com", role: "MENTOR" });
  const alan = await person(users, { name: "Alan", email: "alan@example.com", role: "MENTOR" });
  const ada = await person(users, { name: "Ada", email: "ada@example.com", role: "STUDENT", cohortId: cohort.id });
  const bea = await person(users, { name: "Bea", email: "bea@example.com", role: "STUDENT", cohortId: cohort.id });
  const idle = await person(users, { name: "Idle", email: "idle@example.com", role: "STUDENT", cohortId: cohort.id });
  await mentorAssignments.create({
    mentorId: grace.id,
    studentId: ada.id,
    assignedBy: admin.id,
    status: "ACTIVE",
    startDate: new Date("2026-08-01T00:00:00.000Z"),
    endDate: null,
    endReason: null,
  });
  await mentorAssignments.create({
    mentorId: alan.id,
    studentId: bea.id,
    assignedBy: admin.id,
    status: "ACTIVE",
    startDate: new Date("2026-08-01T00:00:00.000Z"),
    endDate: null,
    endReason: null,
  });
  return {
    app,
    users,
    cohorts,
    mentorAssignments,
    assessments,
    notifications,
    auditLog,
    storage,
    delivery,
    bus,
    now,
    setClock: (value) => {
      clock = value;
      setAt = Date.now();
    },
    cohortId: cohort.id,
    admin,
    secondAdmin,
    grace,
    alan,
    ada,
    bea,
    idle,
  };
}

async function person(
  users: UserRepository,
  input: { name: string; email: string; role: "ADMIN" | "MENTOR" | "STUDENT"; cohortId?: string },
) {
  return users.create({
    name: input.name,
    email: input.email,
    passwordHash: await hashPassword(PASSWORD, 4),
    role: input.role,
    branch: input.role === "STUDENT" ? "CSE" : null,
    cohortId: input.cohortId ?? null,
    status: "ACTIVE",
    capabilities: { canCreateResources: false, canCreateAssessments: false, canGradeAssessments: false },
    invitedAt: null,
    activatedAt: new Date(),
  });
}

export async function signIn(app: Express, email: string, password = PASSWORD) {
  const agent = request.agent(app);
  const csrf = await agent.get("/api/v1/auth/csrf");
  const token = csrf.body.data.csrfToken as string;
  const response = await agent.post("/api/v1/auth/login").set("x-csrf-token", token).send({ email, password });
  if (response.status !== 200) {
    throw new Error(`Sign-in failed for ${email}: ${response.status} ${JSON.stringify(response.body)}`);
  }
  return { agent, token, id: response.body.data.id as string };
}
