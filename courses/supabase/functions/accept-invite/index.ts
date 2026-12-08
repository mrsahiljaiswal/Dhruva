import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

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

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (request.method !== "POST") return json({ error: "Use POST." }, 405);

  const url = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !serviceKey) return json({ error: "Supabase is not configured for this function." }, 500);

  let payload: { token?: string; password?: string };
  try {
    payload = await request.json();
  } catch {
    return json({ error: "Send the invite token and a password." }, 400);
  }

  const token = payload.token?.trim() ?? "";
  const password = payload.password ?? "";
  if (token.length < 20 || token.length > 80) return json({ error: "This invite link is invalid or has expired. Ask for a new one." }, 400);
  if (password.length < 8 || password.length > 72) return json({ error: "Use a password of at least 8 characters." }, 400);

  const admin = createClient(url, serviceKey, { auth: { autoRefreshToken: false, persistSession: false } });
  const { data: invite, error: inviteError } = await admin
    .from("student_invites")
    .select("token, user_id, email, expires_at, used_at")
    .eq("token", token)
    .maybeSingle();
  if (inviteError) {
    const missing = /student_invites|schema cache|relation/i.test(inviteError.message);
    return json({ error: missing ? "Invite links are not set up yet. Run the latest courses/supabase/schema.sql." : inviteError.message }, 400);
  }
  if (!invite || invite.used_at || new Date(invite.expires_at).getTime() < Date.now()) {
    return json({ error: "This invite link is invalid or has expired. Ask for a new one." }, 400);
  }

  const { error: passwordError } = await admin.auth.admin.updateUserById(invite.user_id, { password });
  if (passwordError) return json({ error: passwordError.message }, 400);

  const { error: profileError } = await admin.from("profiles").update({ must_change_password: false }).eq("id", invite.user_id);
  if (profileError) return json({ error: profileError.message }, 400);

  const { error: usedError } = await admin.from("student_invites").update({ used_at: new Date().toISOString() }).eq("token", token);
  if (usedError) return json({ error: usedError.message }, 400);

  return json({ email: invite.email });
});
