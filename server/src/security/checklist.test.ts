import { createServer } from "node:http";
import type { Server as HttpServer } from "node:http";
import type { AddressInfo } from "node:net";
import { stripHtml } from "../modules/resources/markdown.js";
import { hashPassword } from "../modules/auth/passwords.js";
import { AuthService } from "../modules/auth/service.js";
import { createMemoryTokenRepository } from "../modules/auth/tokens.js";
import { registerAuditSubscriber, type AuditRecord } from "../modules/audit/subscriber.js";
import { createMemoryUserRepository } from "../modules/users/repository.js";
import { createAssessmentService } from "../modules/assessments/service.js";
import { codeExecutionOff } from "../modules/submissions/runner.js";
import request from "supertest";
import { io as ioClient } from "socket.io-client";
import { pino } from "pino";
import type { RequestHandler } from "express";
import { describe, expect, it } from "vitest";
import { createApp } from "../app.js";
import { EventBus } from "../events/bus.js";
import type { MessagingService } from "../modules/messaging/service.js";
import { attachRealtime } from "../realtime/socket.js";
import { PASSWORD, createPlatform, signIn } from "./harness.js";

const logger = pino({ level: "silent" });

const article = {
  title: "Arrays",
  description: "How arrays work",
  type: "ARTICLE",
  content: "# Arrays\n\n<script>alert(1)</script><b>Use</b> an index.",
  externalLink: null,
  topic: "Data structures",
  tags: ["arrays"],
  difficulty: "BEGINNER",
  estimatedDurationMin: 25,
  language: null,
  testCases: [],
};

const mcq = {
  type: "MCQ",
  prompt: "What is 2 + 2?",
  options: [
    { id: "a", text: "3" },
    { id: "b", text: "4" },
  ],
  answerKey: { optionIds: ["b"], text: null },
  marks: 2,
  topic: "Arithmetic",
  difficulty: "BEGINNER",
  language: null,
  testCases: [],
};

function authApp(options?: { loginLimit?: { limit: number; windowMs: number }; resetLimit?: { limit: number; windowMs: number } }) {
  const users = createMemoryUserRepository();
  const records: AuditRecord[] = [];
  const bus = new EventBus(logger);
  registerAuditSubscriber(bus, {
    async write(record) {
      records.push(record);
    },
  });
  const service = new AuthService({
    users,
    tokens: createMemoryTokenRepository(),
    mailer: { async send() {} },
    bus,
    logger,
    appBaseUrl: "http://localhost:5173",
    passwordRounds: 4,
  });
  const app = createApp({
    clientOrigin: "http://localhost:5173",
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
    },
  });
  return { app, users, records };
}

async function csrf(agent: request.Agent) {
  const response = await agent.get("/api/v1/auth/csrf");
  return response.body.data.csrfToken as string;
}

describe("security checklist", () => {
  it("strips HTML from markdown before it is stored", () => {
    expect(stripHtml("<script>alert(1)</script>Hello")).toBe("Hello");
    expect(stripHtml("<b>Hi</b>")).toBe("Hi");
    expect(stripHtml("javascript:alert(1)")).toBe("alert(1)");
  });

  it("rejects a wrong password and an inactive account", async () => {
    const { app, users } = authApp();
    await users.create({
      name: "Ada",
      email: "ada@example.com",
      passwordHash: await hashPassword(PASSWORD, 4),
      role: "STUDENT",
      branch: "CSE",
      cohortId: null,
      status: "ACTIVE",
      capabilities: { canCreateResources: false, canCreateAssessments: false, canGradeAssessments: false },
      invitedAt: null,
      activatedAt: new Date(),
    });
    const agent = request.agent(app);
    const token = await csrf(agent);
    const wrong = await agent.post("/api/v1/auth/login").set("x-csrf-token", token).send({
      email: "ada@example.com",
      password: "wrong-password",
    });
    expect(wrong.status).toBe(401);
    expect(wrong.body.error.code).toBe("UNAUTHENTICATED");

    const user = await users.findByEmail("ada@example.com");
    await users.update(user!.id, { status: "DEACTIVATED" });
    const inactive = await agent.post("/api/v1/auth/login").set("x-csrf-token", token).send({
      email: "ada@example.com",
      password: PASSWORD,
    });
    expect(inactive.status).toBe(403);
    expect(inactive.body.error.code).toBe("ACCOUNT_INACTIVE");
  });

  it("rotates the session on login and revokes the other session on password change", async () => {
    const { app, users } = authApp();
    await users.create({
      name: "Ada",
      email: "ada@example.com",
      passwordHash: await hashPassword(PASSWORD, 4),
      role: "STUDENT",
      branch: "CSE",
      cohortId: null,
      status: "ACTIVE",
      capabilities: { canCreateResources: false, canCreateAssessments: false, canGradeAssessments: false },
      invitedAt: null,
      activatedAt: new Date(),
    });
    const first = request.agent(app);
    const token = await csrf(first);
    const login = await first.post("/api/v1/auth/login").set("x-csrf-token", token).send({
      email: "ada@example.com",
      password: PASSWORD,
    });
    const firstCookie = login.headers["set-cookie"]?.[0];
    const again = await first.post("/api/v1/auth/login").set("x-csrf-token", token).send({
      email: "ada@example.com",
      password: PASSWORD,
    });
    expect(again.headers["set-cookie"]?.[0]).not.toBe(firstCookie);

    const other = request.agent(app);
    const otherToken = await csrf(other);
    expect(
      (
        await other.post("/api/v1/auth/login").set("x-csrf-token", otherToken).send({
          email: "ada@example.com",
          password: PASSWORD,
        })
      ).status,
    ).toBe(200);
    const changed = await first.post("/api/v1/auth/change-password").set("x-csrf-token", token).send({
      currentPassword: PASSWORD,
      newPassword: "Correct2",
    });
    expect(changed.status).toBe(204);
    expect((await first.get("/api/v1/auth/me")).status).toBe(200);
    expect((await other.get("/api/v1/auth/me")).status).toBe(401);
  });

  it("revokes every session when an account is deactivated", async () => {
    const platform = await createPlatform();
    const ada = await signIn(platform.app, "ada@example.com");
    const admin = await signIn(platform.app, "admin@example.com");
    const deactivated = await admin.agent.post(`/api/v1/users/${ada.id}/deactivate`).set("x-csrf-token", admin.token);
    expect(deactivated.status).toBe(200);
    expect(deactivated.body.data.status).toBe("DEACTIVATED");
    const after = await ada.agent.get("/api/v1/auth/me");
    expect(after.status).toBe(401);
  });

  it("locks login and caps password reset requests", async () => {
    const { app } = authApp({
      loginLimit: { limit: 2, windowMs: 60_000 },
      resetLimit: { limit: 2, windowMs: 60_000 },
    });
    const login = request.agent(app);
    const loginToken = await csrf(login);
    const attempt = () =>
      login.post("/api/v1/auth/login").set("x-csrf-token", loginToken).send({ email: "ada@example.com", password: "nope" });
    expect((await attempt()).status).toBe(401);
    expect((await attempt()).status).toBe(401);
    const locked = await attempt();
    expect(locked.status).toBe(429);
    expect(locked.body.error.code).toBe("RATE_LIMITED");

    const reset = request.agent(app);
    const resetToken = await csrf(reset);
    const forgot = () =>
      reset.post("/api/v1/auth/forgot-password").set("x-csrf-token", resetToken).send({ email: "ada@example.com" });
    expect((await forgot()).status).toBe(202);
    expect((await forgot()).status).toBe(202);
    const capped = await forgot();
    expect(capped.status).toBe(429);
    expect(capped.body.error.code).toBe("RATE_LIMITED");
  });

  it("rejects a state-changing request that omits the CSRF header", async () => {
    const platform = await createPlatform();
    const ada = await signIn(platform.app, "ada@example.com");
    const missing = await ada.agent.post("/api/v1/auth/change-password").send({
      currentPassword: PASSWORD,
      newPassword: "Correct2",
    });
    expect(missing.status).toBe(403);
    expect(missing.body.error.code).toBe("FORBIDDEN");
    const mismatched = await ada.agent
      .post("/api/v1/auth/change-password")
      .set("x-csrf-token", "not-the-cookie")
      .send({ currentPassword: PASSWORD, newPassword: "Correct2" });
    expect(mismatched.status).toBe(403);
  });

  it("strips HTML on write and refuses query objects", async () => {
    const platform = await createPlatform();
    const admin = await signIn(platform.app, "admin@example.com");
    const ada = await signIn(platform.app, "ada@example.com");
    const created = await admin.agent.post("/api/v1/resources").set("x-csrf-token", admin.token).send(article);
    expect(created.status).toBe(201);
    expect(created.body.data.content).toBe("# Arrays\n\nUse an index.");
    expect(created.body.data.content).not.toContain("<");

    const operators = await ada.agent.get("/api/v1/forum/posts").query({ q: { $ne: "" } });
    expect(operators.status).toBe(400);
    expect(operators.body.error.code).toBe("VALIDATION_ERROR");
    const resourceOperators = await ada.agent.get("/api/v1/resources").query({ topic: { $gt: "" } });
    expect(resourceOperators.status).toBe(400);
    expect(resourceOperators.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("checks upload type, size, declared type, and that the key was uploaded", async () => {
    const platform = await createPlatform();
    const admin = await signIn(platform.app, "admin@example.com");
    const created = await admin.agent.post("/api/v1/resources").set("x-csrf-token", admin.token).send({
      ...article,
      content: "Plain notes.",
    });
    const published = await admin.agent
      .post(`/api/v1/resources/${created.body.data.id}/publish`)
      .set("x-csrf-token", admin.token)
      .set("if-match", '"0"')
      .send({ visibility: "GLOBAL", targetIds: [] });
    expect(published.status).toBe(200);

    const svg = await admin.agent.post("/api/v1/uploads").set("x-csrf-token", admin.token).send({
      fileName: "notes.svg",
      mimeType: "image/svg+xml",
      sizeBytes: 100,
    });
    expect(svg.status).toBe(400);
    const huge = await admin.agent.post("/api/v1/uploads").set("x-csrf-token", admin.token).send({
      fileName: "notes.pdf",
      mimeType: "application/pdf",
      sizeBytes: 20 * 1024 * 1024 + 1,
    });
    expect(huge.status).toBe(400);

    const slot = await admin.agent.post("/api/v1/uploads").set("x-csrf-token", admin.token).send({
      fileName: "notes.pdf",
      mimeType: "application/pdf",
      sizeBytes: 1200,
    });
    expect(slot.status).toBe(201);
    const missing = await admin.agent
      .post(`/api/v1/resources/${created.body.data.id}/attachments`)
      .set("x-csrf-token", admin.token)
      .set("if-match", '"1"')
      .send({ storageKey: "never-uploaded" });
    expect(missing.status).toBe(422);

    platform.storage.complete(slot.body.data.storageKey as string, { sizeBytes: 50 });
    const mismatch = await admin.agent
      .post(`/api/v1/resources/${created.body.data.id}/attachments`)
      .set("x-csrf-token", admin.token)
      .set("if-match", '"1"')
      .send({ storageKey: slot.body.data.storageKey });
    expect(mismatch.status).toBe(422);
  });

  it("rejects a socket join for a conversation the user is not in and audits it", async () => {
    const platform = await createPlatform();
    const httpServer: HttpServer = createServer(platform.app);
    const realtime = attachRealtime(httpServer, {
      clientOrigin: "http://localhost:5173",
      session: platform.app.locals.session as RequestHandler,
      users: platform.users,
      messaging: platform.app.locals.messaging as MessagingService,
      bridge: platform.delivery,
    });
    await new Promise<void>((resolve) => {
      httpServer.listen(0, "127.0.0.1", () => resolve());
    });
    try {
      const ada = await signIn(platform.app, "ada@example.com");
      const opened = await ada.agent.post("/api/v1/conversations").set("x-csrf-token", ada.token).send({
        type: "DIRECT",
        withMentor: true,
      });
      expect(opened.status).toBe(201);
      const beaAgent = request.agent(platform.app);
      const beaCsrf = await beaAgent.get("/api/v1/auth/csrf");
      const beaToken = beaCsrf.body.data.csrfToken as string;
      const beaLogin = await beaAgent.post("/api/v1/auth/login").set("x-csrf-token", beaToken).send({
        email: "bea@example.com",
        password: PASSWORD,
      });
      expect(beaLogin.status).toBe(200);
      const header = [beaCsrf, beaLogin]
        .flatMap((response) => {
          const raw = response.headers["set-cookie"];
          const list = Array.isArray(raw) ? raw : raw ? [raw] : [];
          return list.map((row) => row.split(";")[0] ?? "").filter(Boolean);
        })
        .join("; ");
      const port = (httpServer.address() as AddressInfo).port;
      const socket = ioClient(`http://127.0.0.1:${port}`, {
        extraHeaders: { cookie: header },
        reconnection: false,
        timeout: 3000,
      });
      const join = await new Promise<{ ok: boolean }>((resolve, reject) => {
        socket.on("connect", () => {
          socket.emit("conversation.join", { conversationId: opened.body.data.id }, (result: { ok: boolean }) => resolve(result));
        });
        socket.on("connect_error", reject);
      });
      expect(join.ok).toBe(false);
      socket.close();
      const audit = await platform.auditLog.query({
        action: "security.access_denied",
        actorId: platform.bea.id,
        page: 1,
        limit: 20,
      });
      expect(audit.rows.some((row) => row.subjectId === opened.body.data.id)).toBe(true);
    } finally {
      await realtime.close();
    }
  });

  it("hides answer keys, holds the attempt limit under concurrent starts, and finalizes an abandoned attempt", async () => {
    const platform = await createPlatform();
    const admin = await signIn(platform.app, "admin@example.com");
    const question = await admin.agent.post("/api/v1/questions").set("x-csrf-token", admin.token).send(mcq);
    expect(question.status).toBe(201);
    const draft = await admin.agent.post("/api/v1/assessments").set("x-csrf-token", admin.token).send({
      title: "Weekly quiz",
      description: "Answer every part.",
      questionIds: [question.body.data.id],
      durationMin: 30,
      passingMarks: 1,
      attemptsAllowed: 1,
      availableFrom: "2026-08-01T00:00:00.000Z",
      availableUntil: "2026-08-02T00:00:00.000Z",
      answersReleaseAt: "2026-08-03T00:00:00.000Z",
      targetType: "COHORT",
      targetIds: [platform.cohortId],
      branches: [],
    });
    expect(draft.status).toBe(201);
    const published = await admin.agent
      .post(`/api/v1/assessments/${draft.body.data.id}/publish`)
      .set("x-csrf-token", admin.token)
      .set("if-match", '"0"');
    expect(published.status).toBe(200);

    const ada = await signIn(platform.app, "ada@example.com");
    const paper = await ada.agent.get("/api/v1/assessments");
    expect(paper.status).toBe(200);
    expect(JSON.stringify(paper.body)).not.toContain("answerKey");
    expect(JSON.stringify(paper.body)).toContain(draft.body.data.id);

    const other = await signIn(platform.app, "ada@example.com");
    const [first, second] = await Promise.all([
      ada.agent.post(`/api/v1/assessments/${draft.body.data.id}/attempts`).set("x-csrf-token", ada.token),
      other.agent.post(`/api/v1/assessments/${draft.body.data.id}/attempts`).set("x-csrf-token", other.token),
    ]);
    const statuses = [first.status, second.status].sort();
    expect(statuses).toEqual([201, 422]);
    const started = first.status === 201 ? first : second;
    expect(JSON.stringify(started.body)).not.toContain("answerKey");
    const stored = await platform.assessments.listForStudent(draft.body.data.id as string, platform.ada.id);
    expect(stored).toHaveLength(1);

    platform.setClock(new Date("2026-08-01T12:31:00.000Z"));
    const service = createAssessmentService({
      users: platform.users,
      cohorts: platform.cohorts,
      mentorAssignments: platform.mentorAssignments,
      assessments: platform.assessments,
      bus: platform.bus,
      runner: { mode: "manual", async run() { return { status: "pending_review", cases: [] }; } },
      execution: codeExecutionOff,
      now: platform.now,
    });
    expect(await service.expireDue()).toEqual([stored[0]?.id]);
    const expired = await ada.agent.get(`/api/v1/attempts/${stored[0]?.id}`);
    expect(expired.status).toBe(200);
    expect(expired.body.data.status).toBe("EXPIRED");
    expect(JSON.stringify(expired.body)).not.toContain("answerKey");
  });

  it("requires a reason for break-glass, then audits it and notifies the other admin", async () => {
    const platform = await createPlatform();
    const ada = await signIn(platform.app, "ada@example.com");
    const opened = await ada.agent.post("/api/v1/conversations").set("x-csrf-token", ada.token).send({
      type: "DIRECT",
      withMentor: true,
    });
    expect(opened.status).toBe(201);
    await ada.agent
      .post(`/api/v1/conversations/${opened.body.data.id}/messages`)
      .set("x-csrf-token", ada.token)
      .send({ body: "private check-in" });

    const admin = await signIn(platform.app, "admin@example.com");
    const missing = await admin.agent
      .post(`/api/v1/conversations/${opened.body.data.id}/break-glass`)
      .set("x-csrf-token", admin.token)
      .send({});
    expect(missing.status).toBe(400);
    const blank = await admin.agent
      .post(`/api/v1/conversations/${opened.body.data.id}/break-glass`)
      .set("x-csrf-token", admin.token)
      .send({ reason: "   " });
    expect(blank.status).toBe(400);

    const openedGlass = await admin.agent
      .post(`/api/v1/conversations/${opened.body.data.id}/break-glass`)
      .set("x-csrf-token", admin.token)
      .send({ reason: "A report cannot be decided from the quoted message." });
    expect(openedGlass.status).toBe(200);
    expect(openedGlass.body.data[0].body).toBe("private check-in");
    const audit = await platform.auditLog.query({ action: "security.break_glass", page: 1, limit: 10 });
    expect(audit.rows).toContainEqual(
      expect.objectContaining({
        actorId: admin.id,
        subjectId: opened.body.data.id,
        reason: "A report cannot be decided from the quoted message.",
      }),
    );
    const notice = await platform.notifications.listForUser(platform.secondAdmin.id, 10);
    expect(notice.rows.map((row) => row.type)).toContain("BREAK_GLASS");
    const actorNotice = await platform.notifications.listForUser(admin.id, 10);
    expect(actorNotice.rows.some((row) => row.type === "BREAK_GLASS")).toBe(false);
  });
});
