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

const handlePattern = /^[A-Za-z0-9][A-Za-z0-9_.-]{0,59}$/;

function cleanHandle(value: string | undefined) {
  if (!value) return null;
  let decoded = value;
  try {
    decoded = decodeURIComponent(value);
  } catch {
    return null;
  }
  const name = decoded.trim();
  return handlePattern.test(name) ? name : null;
}

function usernameFrom(raw: string | null, site: "leetcode" | "gfg" | "hackerrank") {
  if (!raw) return null;
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return null;
  }
  const host = url.hostname.replace(/^www\./, "");
  const parts = url.pathname.split("/").filter(Boolean);
  if (site === "leetcode") {
    if (!host.endsWith("leetcode.com")) return null;
    const skip = new Set(["problems", "problemset", "contest", "contests", "discuss", "explore", "tag", "company", "studyplan", "premium", "accounts", "store"]);
    if (parts[0] === "u") return cleanHandle(parts[1]);
    if (parts[0] && !skip.has(parts[0])) return cleanHandle(parts[0]);
    return null;
  }
  if (site === "gfg") {
    if (!host.endsWith("geeksforgeeks.org")) return null;
    const marker = parts.findIndex((part) => part === "user" || part === "profile");
    return cleanHandle(marker >= 0 ? parts[marker + 1] : parts[0]);
  }
  if (!host.endsWith("hackerrank.com")) return null;
  const skip = new Set(["domains", "challenges", "dashboard", "rest", "auth", "contests", "skills", "interview", "community", "settings", "apply", "jobs", "leaderboard", "onboarding"]);
  if (parts[0] === "profile") return cleanHandle(parts[1]);
  if (parts[0] && !skip.has(parts[0])) return cleanHandle(parts[0]);
  return null;
}

async function leetcodeSolved(username: string) {
  const response = await fetch("https://leetcode.com/graphql", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Referer: "https://leetcode.com",
      "User-Agent": "Mozilla/5.0",
    },
    body: JSON.stringify({
      query:
        "query userProblemsSolved($username: String!) { matchedUser(username: $username) { submitStatsGlobal { acSubmissionNum { difficulty count } } } }",
      variables: { username },
    }),
    signal: AbortSignal.timeout(12000),
  });
  if (!response.ok) throw new Error(`LeetCode answered ${response.status}.`);
  const body = await response.json();
  const rows = body?.data?.matchedUser?.submitStatsGlobal?.acSubmissionNum;
  if (!Array.isArray(rows)) throw new Error("That LeetCode profile was not found.");
  const all = rows.find((row: { difficulty?: string; count?: number }) => row?.difficulty === "All");
  if (typeof all?.count !== "number") throw new Error("LeetCode did not return a solved count.");
  return all.count;
}

async function gfgSolved(username: string) {
  const response = await fetch(`https://gfg-stats.tashif.codes/${encodeURIComponent(username)}`, {
    headers: { Accept: "application/json", "User-Agent": "Mozilla/5.0" },
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw new Error(`GeeksforGeeks answered ${response.status}.`);
  const body = await response.json();
  const count = body?.data?.totalSolved ?? body?.totalProblemsSolved;
  if (body?.status !== "success" || typeof count !== "number") throw new Error("That GeeksforGeeks profile was not found.");
  return count;
}

async function hackerrankSolved(username: string) {
  const response = await fetch(`https://www.hackerrank.com/rest/hackers/${encodeURIComponent(username)}/badges`, {
    headers: { Accept: "application/json", "User-Agent": "Mozilla/5.0" },
    signal: AbortSignal.timeout(12000),
  });
  if (response.status === 404) throw new Error("That HackerRank profile was not found.");
  if (!response.ok) throw new Error(`HackerRank answered ${response.status}.`);
  const body = await response.json();
  if (body?.error) throw new Error("That HackerRank profile was not found.");
  const models = body?.models;
  if (!Array.isArray(models)) throw new Error("HackerRank did not return a solved count.");
  return models.reduce((sum: number, badge: { solved?: number }) => sum + (typeof badge?.solved === "number" ? badge.solved : 0), 0);
}

type ProfileLinks = {
  leetcode_url: string | null;
  gfg_url: string | null;
  hackerrank_url: string | null;
  leetcode_solved: number | null;
  gfg_solved: number | null;
  hackerrank_solved: number | null;
};

async function oneCount(label: string, url: string | null, site: "leetcode" | "gfg" | "hackerrank", previous: number | null, notes: string[]) {
  if (!url) return null;
  const username = usernameFrom(url, site);
  if (!username) {
    notes.push(`Could not read a ${label} username from that link.`);
    return previous;
  }
  try {
    const count = site === "leetcode" ? await leetcodeSolved(username) : site === "gfg" ? await gfgSolved(username) : await hackerrankSolved(username);
    if (!Number.isFinite(count) || count < 0) throw new Error(`${label} returned a count that does not look right.`);
    return Math.min(Math.round(count), 100000);
  } catch (error) {
    notes.push(error instanceof Error ? error.message : `Could not load ${label}.`);
    return previous;
  }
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

  const { data: callerProfile, error: profileError } = await caller.from("profiles").select("role").eq("id", userData.user.id).maybeSingle();
  if (profileError) return json({ error: profileError.message }, 400);

  let requested: string | undefined;
  try {
    const payload = await request.json();
    if (payload && typeof payload.userId === "string") requested = payload.userId;
  } catch {
    requested = undefined;
  }
  const targetId = requested || userData.user.id;
  if (targetId !== userData.user.id && callerProfile?.role !== "admin") {
    return json({ error: "Only an admin can refresh another student." }, 403);
  }

  const admin = createClient(url, serviceKey, { auth: { autoRefreshToken: false, persistSession: false } });
  const { data: target, error: targetError } = await admin
    .from("profiles")
    .select("leetcode_url, gfg_url, hackerrank_url, leetcode_solved, gfg_solved, hackerrank_solved")
    .eq("id", targetId)
    .maybeSingle();
  if (targetError) return json({ error: targetError.message }, 400);
  if (!target) return json({ error: "That profile was not found." }, 404);

  const links = target as ProfileLinks;
  const notes: string[] = [];
  const [leetcode, gfg, hackerrank] = await Promise.all([
    oneCount("LeetCode", links.leetcode_url, "leetcode", links.leetcode_solved, notes),
    oneCount("GeeksforGeeks", links.gfg_url, "gfg", links.gfg_solved, notes),
    oneCount("HackerRank", links.hackerrank_url, "hackerrank", links.hackerrank_solved, notes),
  ]);

  const { error: updateError } = await admin
    .from("profiles")
    .update({
      leetcode_solved: leetcode,
      gfg_solved: gfg,
      hackerrank_solved: hackerrank,
      stats_checked_at: new Date().toISOString(),
    })
    .eq("id", targetId);
  if (updateError) return json({ error: updateError.message }, 400);

  return json({ leetcode, gfg, hackerrank, notes });
});
