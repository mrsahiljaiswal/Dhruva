import { expect, request as newRequest, test, type Page } from "@playwright/test";
import { API, PASSWORD, acceptInvite, createCohort, csrf, invite, login, read } from "./api";

async function browserLogin(page: Page, email: string) {
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(PASSWORD);
  await page.getByRole("button", { name: "Sign in" }).click();
}

test("a student completes a learning activity", async ({ page }) => {
  const admin = await newRequest.newContext({ baseURL: API });
  const token = await login(admin, "admin@example.com");
  const cohortId = await createCohort(admin, token, "Acceptance cohort");
  const mentorInvite = await invite(admin, token, {
    name: "Nora",
    email: "nora.acceptance@example.com",
    role: "MENTOR",
  });
  const studentInvite = await invite(admin, token, {
    name: "Ivy",
    email: "ivy.acceptance@example.com",
    role: "STUDENT",
    branch: "CSE",
    cohortId,
  });
  const mentor = await newRequest.newContext({ baseURL: API });
  const student = await newRequest.newContext({ baseURL: API });
  await acceptInvite(mentor, mentorInvite.inviteUrl);
  await acceptInvite(student, studentInvite.inviteUrl);
  const mentorToken = await csrf(mentor);
  const studentToken = await csrf(student);
  expect(
    (
      await admin.post("/api/v1/mentor-assignments", {
        headers: { "x-csrf-token": token },
        data: { mentorId: mentorInvite.id, studentIds: [studentInvite.id] },
      })
    ).status(),
  ).toBe(201);

  const resource = await read<{ data: { id: string } }>(
    await admin.post("/api/v1/resources", {
      headers: { "x-csrf-token": token },
      data: {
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
      },
    }),
    201,
  );
  expect(
    (
      await admin.post(`/api/v1/resources/${resource.data.id}/publish`, {
        headers: { "x-csrf-token": token, "if-match": '"0"' },
        data: { visibility: "GLOBAL", targetIds: [] },
      })
    ).status(),
  ).toBe(200);
  const assignment = await read<{ data: { id: string; revision: number } }>(
    await admin.post("/api/v1/assignments", {
      headers: { "x-csrf-token": token },
      data: {
        title: "Explain arrays for the gate",
        description: "Show your work.",
        resourceId: resource.data.id,
        targetType: "INDIVIDUAL",
        targetIds: [studentInvite.id],
        branches: [],
        dueDate: "2026-08-20T00:00:00.000Z",
        priority: "NORMAL",
        submissionType: "TEXT",
        language: null,
        testCases: [],
        rubric: [{ criterion: "Correctness", maxPoints: 10 }],
      },
    }),
    201,
  );
  expect(
    (
      await admin.post(`/api/v1/assignments/${assignment.data.id}/publish`, {
        headers: { "x-csrf-token": token, "if-match": `"${assignment.data.revision}"` },
      })
    ).status(),
  ).toBe(200);

  const work = await read<{ data: { id: string }[] }>(await student.get("/api/v1/me/assignments"), 200);
  const recipientId = work.data[0]?.id;
  expect(recipientId).toBeTruthy();
  await read(await student.post(`/api/v1/recipients/${recipientId}/start`, { headers: { "x-csrf-token": studentToken } }), 200);
  const submitted = await read<{ data: { revision: { id: string } } }>(
    await student.post(`/api/v1/recipients/${recipientId}/submissions`, {
      headers: { "x-csrf-token": studentToken, "idempotency-key": "11111111-1111-4111-8111-111111111111" },
      data: { textAnswer: "An array stores values by index." },
    }),
    201,
  );
  await read(
    await mentor.post(`/api/v1/submissions/${submitted.data.revision.id}/open`, { headers: { "x-csrf-token": mentorToken } }),
    200,
  );
  await read(
    await mentor.post(`/api/v1/submissions/${submitted.data.revision.id}/review`, {
      headers: { "x-csrf-token": mentorToken },
      data: {
        decision: "APPROVE",
        feedback: "Clear explanation for the pilot gate.",
        score: 8,
        rubricScores: [{ criterion: "Correctness", points: 8 }],
      },
    }),
    200,
  );

  const doubt = await read<{ data: { id: string } }>(
    await student.post(`/api/v1/resources/${resource.data.id}/posts`, {
      headers: { "x-csrf-token": studentToken },
      data: { title: "Why does this loop?", body: "It never ends.", codeSnippet: null },
    }),
    201,
  );
  expect(
    (
      await mentor.post(`/api/v1/posts/${doubt.data.id}/comments`, {
        headers: { "x-csrf-token": mentorToken },
        data: { body: "The index starts at zero." },
      })
    ).status(),
  ).toBe(201);

  const progress = await read<{ data: { completedCount: number; recentFeedback: { feedback: string }[]; activity: { type: string }[] } }>(
    await student.get("/api/v1/me/progress"),
    200,
  );
  expect(progress.data.completedCount).toBe(1);
  expect(progress.data.recentFeedback.map((item) => item.feedback)).toContain("Clear explanation for the pilot gate.");
  expect(progress.data.activity.map((item) => item.type)).toEqual(expect.arrayContaining(["SUBMISSION_MADE", "DOUBT_ASKED"]));
  const adminProgress = await read<{ data: { completedCount: number; recentFeedback: { feedback: string }[] } }>(
    await admin.get(`/api/v1/students/${studentInvite.id}/progress`),
    200,
  );
  expect(adminProgress.data.completedCount).toBe(1);
  expect(adminProgress.data.recentFeedback.map((item) => item.feedback)).toContain("Clear explanation for the pilot gate.");

  await browserLogin(page, "ivy.acceptance@example.com");
  await expect(page.getByRole("heading", { name: "Today" })).toBeVisible();
  await expect(page.getByText("Clear explanation for the pilot gate.")).toBeVisible();

  await page.context().clearCookies();
  await browserLogin(page, "admin@example.com");
  await page.goto("/admin/audit");
  await page.getByRole("button", { name: /^Student:/ }).click();
  await page.getByRole("menuitem", { name: "Ivy" }).click();
  await page.getByRole("button", { name: "Show activity" }).click();
  await expect(page.getByText("Submitted work")).toBeVisible();
  await expect(page.getByText("Asked a doubt")).toBeVisible();
});

test("unauthorized access is denied and audited", async ({ page }) => {
  const admin = await newRequest.newContext({ baseURL: API });
  const token = await login(admin, "admin@example.com");
  const cohortId = await createCohort(admin, token, "Cross-assigned cohort");
  const mentorAInvite = await invite(admin, token, { name: "Mentor A", email: "mentor.a.cross@example.com", role: "MENTOR" });
  const mentorBInvite = await invite(admin, token, { name: "Mentor B", email: "mentor.b.cross@example.com", role: "MENTOR" });
  const studentAInvite = await invite(admin, token, {
    name: "Student A",
    email: "student.a.cross@example.com",
    role: "STUDENT",
    branch: "CSE",
    cohortId,
  });
  const studentBInvite = await invite(admin, token, {
    name: "Student B",
    email: "student.b.cross@example.com",
    role: "STUDENT",
    branch: "CSE",
    cohortId,
  });
  const mentorA = await newRequest.newContext({ baseURL: API });
  const mentorB = await newRequest.newContext({ baseURL: API });
  const studentA = await newRequest.newContext({ baseURL: API });
  const studentB = await newRequest.newContext({ baseURL: API });
  await acceptInvite(mentorA, mentorAInvite.inviteUrl);
  await acceptInvite(mentorB, mentorBInvite.inviteUrl);
  await acceptInvite(studentA, studentAInvite.inviteUrl);
  await acceptInvite(studentB, studentBInvite.inviteUrl);
  const studentBToken = await csrf(studentB);
  expect(
    (
      await admin.post("/api/v1/mentor-assignments", {
        headers: { "x-csrf-token": token },
        data: { mentorId: mentorAInvite.id, studentIds: [studentAInvite.id] },
      })
    ).status(),
  ).toBe(201);
  expect(
    (
      await admin.post("/api/v1/mentor-assignments", {
        headers: { "x-csrf-token": token },
        data: { mentorId: mentorBInvite.id, studentIds: [studentBInvite.id] },
      })
    ).status(),
  ).toBe(201);

  const assignment = await read<{ data: { id: string; revision: number } }>(
    await admin.post("/api/v1/assignments", {
      headers: { "x-csrf-token": token },
      data: {
        title: "Private lab notes",
        description: "Show your work.",
        resourceId: null,
        targetType: "INDIVIDUAL",
        targetIds: [studentBInvite.id],
        branches: [],
        dueDate: "2026-08-20T00:00:00.000Z",
        priority: "NORMAL",
        submissionType: "TEXT",
        language: null,
        testCases: [],
        rubric: [{ criterion: "Correctness", maxPoints: 10 }],
      },
    }),
    201,
  );
  expect(
    (
      await admin.post(`/api/v1/assignments/${assignment.data.id}/publish`, {
        headers: { "x-csrf-token": token, "if-match": `"${assignment.data.revision}"` },
      })
    ).status(),
  ).toBe(200);
  const work = await read<{ data: { id: string }[] }>(await studentB.get("/api/v1/me/assignments"), 200);
  const recipientId = work.data[0]?.id;
  await read(await studentB.post(`/api/v1/recipients/${recipientId}/start`, { headers: { "x-csrf-token": studentBToken } }), 200);
  await read(
    await studentB.post(`/api/v1/recipients/${recipientId}/submissions`, {
      headers: { "x-csrf-token": studentBToken, "idempotency-key": "22222222-2222-4222-8222-222222222222" },
      data: { textAnswer: "These notes stay with my mentor." },
    }),
    201,
  );
  const conversation = await read<{ data: { id: string } }>(
    await studentB.post("/api/v1/conversations", {
      headers: { "x-csrf-token": studentBToken },
      data: { type: "DIRECT", withMentor: true },
    }),
    201,
  );

  const privatePaths = [
    `/api/v1/users/${studentBInvite.id}`,
    `/api/v1/students/${studentBInvite.id}/assignments`,
    `/api/v1/students/${studentBInvite.id}/plan`,
    `/api/v1/students/${studentBInvite.id}/progress`,
    `/api/v1/recipients/${recipientId}/submissions`,
    `/api/v1/conversations/${conversation.data.id}/messages`,
  ];
  for (const path of privatePaths) {
    const denied = await mentorA.get(path);
    expect(denied.status(), path).toBe(403);
    expect(await denied.text()).not.toContain("These notes stay with my mentor.");
  }
  const ownWork = await studentA.get(`/api/v1/students/${studentBInvite.id}/assignments`);
  expect(ownWork.status()).toBe(403);

  const audit = await read<{ data: { action: string; subjectId: string | null }[]; total: number }>(
    await admin.get("/api/v1/audit", { params: { action: "security.access_denied", subjectId: studentBInvite.id, limit: "50" } }),
    200,
  );
  expect(audit.total).toBeGreaterThan(0);
  expect(audit.data.every((row) => row.action === "security.access_denied")).toBe(true);

  await browserLogin(page, "mentor.a.cross@example.com");
  await page.goto(`/mentor/students/${studentBInvite.id}/assignments`);
  await expect(page.getByText("Assignments unavailable")).toBeVisible();
  await expect(page.getByText("Private lab notes")).toHaveCount(0);

  await page.context().clearCookies();
  await browserLogin(page, "admin@example.com");
  await page.goto("/admin/audit");
  await page.getByLabel("Action").fill("security.access_denied");
  await page.getByRole("button", { name: "Search" }).click();
  await expect(page.getByRole("cell", { name: "security.access_denied" }).first()).toBeVisible();
});

test("smoke login loads each role dashboard", async ({ page }) => {
  await browserLogin(page, "admin@example.com");
  await expect(page.getByRole("heading", { name: "Admin dashboard" })).toBeVisible();
  await page.context().clearCookies();
  await browserLogin(page, "grace@example.com");
  await expect(page.getByRole("heading", { name: "Mentor dashboard" })).toBeVisible();
  await page.context().clearCookies();
  await browserLogin(page, "ada@example.com");
  await expect(page.getByRole("heading", { name: "Today" })).toBeVisible();
});
