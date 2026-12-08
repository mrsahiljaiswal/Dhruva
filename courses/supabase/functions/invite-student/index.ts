import { createClient, type SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, "Content-Type": "application/json" },
  });
}

const languagePattern = /^(cpp|java|python)$/;

function randomToken() {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  return [...bytes].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

async function issueLink(admin: SupabaseClient, userId: string, email: string) {
  const token = randomToken();
  const expiresAt = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString();
  const now = new Date().toISOString();
  const { error: retireError } = await admin.from("student_invites").update({ used_at: now }).eq("user_id", userId).is("used_at", null);
  if (retireError) {
    const missing = /student_invites|schema cache|relation/i.test(retireError.message);
    throw new Error(missing ? "Run the latest courses/supabase/schema.sql, then copy the invite link again." : retireError.message);
  }
  const { error } = await admin.from("student_invites").insert({ token, user_id: userId, email, expires_at: expiresAt });
  if (error) {
    const missing = /student_invites|schema cache|relation/i.test(error.message);
    throw new Error(missing ? "Run the latest courses/supabase/schema.sql, then copy the invite link again." : error.message);
  }
  return token;
}

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (request.method !== "POST") return json({ error: "Use POST." }, 405);

  const url = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !anonKey || !serviceKey) return json({ error: "Supabase is not configured for this function." }, 500);

  const header = request.headers.get("Authorization");
  if (!header) return json({ error: "Sign in again." }, 401);

  const caller = createClient(url, anonKey, {
    global: { headers: { Authorization: header } },
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { data: userData, error: userError } = await caller.auth.getUser();
  if (userError || !userData.user) return json({ error: "Sign in again." }, 401);

  const { data: profile, error: profileError } = await caller.from("profiles").select("role").eq("id", userData.user.id).maybeSingle();
  if (profileError) return json({ error: profileError.message }, 400);
  if (profile?.role !== "admin") return json({ error: "Only an admin can invite a student." }, 403);

  let payload: { mode?: string; email?: string; fullName?: string; password?: string; track?: string | null; userId?: string };
  try {
    payload = await request.json();
  } catch {
    return json({ error: "Send the student details." }, 400);
  }

  const admin = createClient(url, serviceKey, { auth: { autoRefreshToken: false, persistSession: false } });

  try {
    if (payload.mode === "link") {
      const userId = payload.userId ?? "";
      const { data: student, error: studentError } = await admin.from("profiles").select("id, email, role").eq("id", userId).maybeSingle();
      if (studentError) return json({ error: studentError.message }, 400);
      if (!student || student.role !== "student") return json({ error: "That student is not on the roster." }, 404);
      const token = await issueLink(admin, student.id, student.email);
      return json({ id: student.id, email: student.email, token });
    }

    const email = payload.email?.trim().toLowerCase() ?? "";
    const fullName = payload.fullName?.trim() ?? "";
    const password = payload.password ?? "";
    const track = payload.track ?? null;
    if (!email.includes("@") || email.length > 180) return json({ error: "Enter a valid email." }, 400);
    if (fullName.length < 1 || fullName.length > 80) return json({ error: "Enter a name." }, 400);
    if (password.length < 8 || password.length > 72) return json({ error: "Use a password of at least 8 characters." }, 400);
    if (track !== null && !languagePattern.test(track)) return json({ error: "Choose C++, Java, or Python, or leave the language open." }, 400);

    const { data: created, error: createError } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name: fullName },
    });
    if (createError || !created.user) {
      const message = createError?.message ?? "Could not create the account.";
      const status = /already|registered|exists/i.test(message) ? 409 : 400;
      return json({ error: status === 409 ? "That email already has an account. Copy a fresh invite link from their row." : message }, status);
    }

    const { error: updateError } = await admin
      .from("profiles")
      .update({
        full_name: fullName,
        assigned_track: track,
        must_change_password: true,
        has_signed_in: false,
      })
      .eq("id", created.user.id);
    if (updateError) {
      const missing = /must_change_password|has_signed_in|schema cache|column/i.test(updateError.message);
      return json(
        {
          error: missing
            ? "The account was created, but the profile columns are missing. Run the latest courses/supabase/schema.sql."
            : updateError.message,
        },
        400,
      );
    }

    const token = await issueLink(admin, created.user.id, email);
    return json({ id: created.user.id, email, token });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not create the invite link.";
    return json({ error: message }, 400);
  }
});
