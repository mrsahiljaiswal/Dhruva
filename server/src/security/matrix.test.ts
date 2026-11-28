import request from "supertest";
import { describe, expect, it } from "vitest";
import { createPlatform, signIn } from "./harness.js";

const KEY = "11111111-1111-4111-8111-111111111111";

type Caller = "anonymous" | "owner" | "otherStudent" | "assignedMentor" | "otherMentor" | "admin" | "inactive";

type Signed = { agent: request.Agent; token: string; id: string };

describe("permission matrix", () => {
  it("asserts every role against private records and writes an audit entry on denial", async () => {
    const platform = await createPlatform();
    const admin = await signIn(platform.app, "admin@example.com");
    const grace = await signIn(platform.app, "grace@example.com");
    const alan = await signIn(platform.app, "alan@example.com");
    const ada = await signIn(platform.app, "ada@example.com");
    const bea = await signIn(platform.app, "bea@example.com");
    const idle = await signIn(platform.app, "idle@example.com");
    await platform.users.update(platform.idle.id, { status: "DEACTIVATED" });

    const created = await admin.agent.post("/api/v1/resources").set("x-csrf-token", admin.token).send({
      title: "Arrays",
      description: "How arrays work",
      type: "ARTICLE",
      content: "Use an index.",
      externalLink: null,
      topic: "Data structures",
      tags: ["arrays"],
      difficulty: "BEGINNER",
      estimatedDurationMin: 25,
      language: null,
      testCases: [],
    });
    expect(created.status).toBe(201);
    const resourceId = created.body.data.id as string;
    expect(
      (
        await admin.agent
          .post(`/api/v1/resources/${resourceId}/publish`)
          .set("x-csrf-token", admin.token)
          .set("if-match", '"0"')
          .send({ visibility: "GLOBAL", targetIds: [] })
      ).status,
    ).toBe(200);
    const assignment = await admin.agent.post("/api/v1/assignments").set("x-csrf-token", admin.token).send({
      title: "Explain arrays",
      description: "Show your work.",
      resourceId,
      targetType: "INDIVIDUAL",
      targetIds: [platform.ada.id],
      branches: [],
      dueDate: "2026-08-20T00:00:00.000Z",
      priority: "NORMAL",
      submissionType: "TEXT",
      language: null,
      testCases: [],
      rubric: [{ criterion: "Correctness", maxPoints: 10 }],
    });
    expect(assignment.status).toBe(201);
    expect(
      (
        await admin.agent
          .post(`/api/v1/assignments/${assignment.body.data.id}/publish`)
          .set("x-csrf-token", admin.token)
          .set("if-match", `"${assignment.body.data.revision}"`)
      ).status,
    ).toBe(200);
    const mine = await ada.agent.get("/api/v1/me/assignments");
    const recipientId = (mine.body.data as { id: string }[])[0]?.id;
    expect(recipientId).toBeTruthy();
    expect((await ada.agent.post(`/api/v1/recipients/${recipientId}/start`).set("x-csrf-token", ada.token)).status).toBe(200);
    const submitted = await ada.agent
      .post(`/api/v1/recipients/${recipientId}/submissions`)
      .set("x-csrf-token", ada.token)
      .set("idempotency-key", KEY)
      .send({ textAnswer: "An array stores values by index." });
    expect(submitted.status).toBe(201);

    const question = await admin.agent.post("/api/v1/questions").set("x-csrf-token", admin.token).send({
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
    });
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
      targetType: "INDIVIDUAL",
      targetIds: [platform.ada.id],
      branches: [],
    });
    expect(
      (
        await admin.agent
          .post(`/api/v1/assessments/${draft.body.data.id}/publish`)
          .set("x-csrf-token", admin.token)
          .set("if-match", '"0"')
      ).status,
    ).toBe(200);
    const attempt = await ada.agent.post(`/api/v1/assessments/${draft.body.data.id}/attempts`).set("x-csrf-token", ada.token);
    expect(attempt.status).toBe(201);
    const attemptId = attempt.body.data.id as string;

    const conversation = await ada.agent.post("/api/v1/conversations").set("x-csrf-token", ada.token).send({
      type: "DIRECT",
      withMentor: true,
    });
    expect(conversation.status).toBe(201);
    const conversationId = conversation.body.data.id as string;
    await ada.agent
      .post(`/api/v1/conversations/${conversationId}/messages`)
      .set("x-csrf-token", ada.token)
      .send({ body: "private check-in" });

    const callers: Record<Exclude<Caller, "anonymous">, Signed> = {
      owner: ada,
      otherStudent: bea,
      assignedMentor: grace,
      otherMentor: alan,
      admin,
      inactive: idle,
    };

    const rows: { name: string; path: string; expect: Record<Caller, number> }[] = [
      {
        name: "another student's submission",
        path: `/api/v1/recipients/${recipientId}/submissions`,
        expect: { anonymous: 401, owner: 200, otherStudent: 403, assignedMentor: 200, otherMentor: 403, admin: 200, inactive: 403 },
      },
      {
        name: "another student's attempt",
        path: `/api/v1/attempts/${attemptId}`,
        expect: { anonymous: 401, owner: 200, otherStudent: 403, assignedMentor: 200, otherMentor: 403, admin: 200, inactive: 403 },
      },
      {
        name: "another student's messages",
        path: `/api/v1/conversations/${conversationId}/messages`,
        expect: { anonymous: 401, owner: 200, otherStudent: 403, assignedMentor: 200, otherMentor: 403, admin: 403, inactive: 403 },
      },
      {
        name: "a student's profile",
        path: `/api/v1/users/${platform.ada.id}`,
        expect: { anonymous: 401, owner: 200, otherStudent: 403, assignedMentor: 200, otherMentor: 403, admin: 200, inactive: 403 },
      },
      {
        name: "a student's assignments",
        path: `/api/v1/students/${platform.ada.id}/assignments`,
        expect: { anonymous: 401, owner: 403, otherStudent: 403, assignedMentor: 200, otherMentor: 403, admin: 200, inactive: 403 },
      },
      {
        name: "a student's progress",
        path: `/api/v1/students/${platform.ada.id}/progress`,
        expect: { anonymous: 401, owner: 403, otherStudent: 403, assignedMentor: 200, otherMentor: 403, admin: 200, inactive: 403 },
      },
      {
        name: "the audit log",
        path: "/api/v1/audit",
        expect: { anonymous: 401, owner: 403, otherStudent: 403, assignedMentor: 403, otherMentor: 403, admin: 200, inactive: 403 },
      },
      {
        name: "platform settings",
        path: "/api/v1/settings",
        expect: { anonymous: 401, owner: 403, otherStudent: 403, assignedMentor: 403, otherMentor: 403, admin: 200, inactive: 403 },
      },
    ];

    for (const row of rows) {
      const before = await platform.auditLog.query({ action: "security.access_denied", page: 1, limit: 1 });
      const anonymous = await request(platform.app).get(row.path);
      expect(anonymous.status, `${row.name} anonymous`).toBe(row.expect.anonymous);
      for (const name of Object.keys(callers) as Exclude<Caller, "anonymous">[]) {
        const response = await callers[name].agent.get(row.path);
        expect(response.status, `${row.name} ${name}`).toBe(row.expect[name]);
        if (name === "inactive") {
          expect(response.body.error.code, `${row.name} inactive`).toBe("ACCOUNT_INACTIVE");
        }
      }
      const after = await platform.auditLog.query({ action: "security.access_denied", page: 1, limit: 1 });
      const denials = Object.values(row.expect).filter((status) => status === 403).length - 1;
      expect(after.total - before.total, `${row.name} audit`).toBe(denials);
    }

    const invite = {
      name: "New Mentor",
      email: "new.mentor@example.com",
      role: "MENTOR",
    };
    const guest = request.agent(platform.app);
    const guestToken = (await guest.get("/api/v1/auth/csrf")).body.data.csrfToken as string;
    expect((await guest.post("/api/v1/users").set("x-csrf-token", guestToken).send(invite)).status).toBe(401);
    for (const name of ["owner", "otherStudent", "assignedMentor", "otherMentor", "inactive"] as const) {
      const before = await platform.auditLog.query({ action: "security.access_denied", actorId: callers[name].id, page: 1, limit: 1 });
      const response = await callers[name].agent.post("/api/v1/users").set("x-csrf-token", callers[name].token).send(invite);
      expect(response.status, `create user ${name}`).toBe(403);
      if (name !== "inactive") {
        const after = await platform.auditLog.query({ action: "security.access_denied", actorId: callers[name].id, page: 1, limit: 1 });
        expect(after.total, `create user ${name} audit`).toBeGreaterThan(before.total);
      }
    }
    expect((await admin.agent.post("/api/v1/users").set("x-csrf-token", admin.token).send(invite)).status).toBe(201);
  });
});
