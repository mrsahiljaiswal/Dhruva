import { expect, type APIRequestContext, type APIResponse } from "@playwright/test";

export const API = process.env.E2E_API_ORIGIN ?? "http://127.0.0.1:4010";
export const PASSWORD = "Correct1";

export async function read<T>(response: APIResponse, status: number): Promise<T> {
  const text = await response.text();
  if (response.status() !== status) {
    throw new Error(`${response.status()} ${text}`);
  }
  return text ? (JSON.parse(text) as T) : (undefined as T);
}

export async function csrf(api: APIRequestContext): Promise<string> {
  const body = await read<{ data: { csrfToken: string } }>(await api.get("/api/v1/auth/csrf"), 200);
  return body.data.csrfToken;
}

export async function login(api: APIRequestContext, email: string, password = PASSWORD): Promise<string> {
  const token = await csrf(api);
  await read(await api.post("/api/v1/auth/login", { headers: { "x-csrf-token": token }, data: { email, password } }), 200);
  return token;
}

export async function invite(
  admin: APIRequestContext,
  token: string,
  input: { name: string; email: string; role: "MENTOR" | "STUDENT"; branch?: "CSE"; cohortId?: string },
): Promise<{ id: string; inviteUrl: string }> {
  const created = await read<{ data: { id: string }; inviteUrl: string }>(
    await admin.post("/api/v1/users", { headers: { "x-csrf-token": token }, data: input }),
    201,
  );
  if (!created.inviteUrl) {
    throw new Error("Invite did not return a link.");
  }
  return { id: created.data.id, inviteUrl: created.inviteUrl };
}

export async function acceptInvite(api: APIRequestContext, inviteUrl: string): Promise<void> {
  const inviteToken = new URL(inviteUrl).searchParams.get("token");
  expect(inviteToken).toBeTruthy();
  const token = await csrf(api);
  await read(
    await api.post("/api/v1/auth/accept-invite", {
      headers: { "x-csrf-token": token },
      data: { token: inviteToken, password: PASSWORD },
    }),
    200,
  );
}

export async function createCohort(admin: APIRequestContext, token: string, name: string): Promise<string> {
  const created = await read<{ data: { id: string } }>(
    await admin.post("/api/v1/cohorts", {
      headers: { "x-csrf-token": token },
      data: {
        name,
        academicYear: "2026-27",
        startDate: "2026-08-01",
        endDate: "2027-05-31",
      },
    }),
    201,
  );
  return created.data.id;
}
