const origin = (process.env.APP_URL ?? "").replace(/\/$/, "");
const roles = [
  ["admin", process.env.SMOKE_ADMIN_EMAIL, process.env.SMOKE_ADMIN_PASSWORD, "/api/v1/analytics/overview"],
  ["mentor", process.env.SMOKE_MENTOR_EMAIL, process.env.SMOKE_MENTOR_PASSWORD, "/api/v1/analytics/mentor"],
  ["student", process.env.SMOKE_STUDENT_EMAIL, process.env.SMOKE_STUDENT_PASSWORD, "/api/v1/me/progress"],
];

function required(name, value) {
  if (!value) {
    throw new Error(`${name} is required.`);
  }
  return value;
}

function jar() {
  const cookies = new Map();
  return {
    store(response) {
      const rows = typeof response.headers.getSetCookie === "function" ? response.headers.getSetCookie() : [];
      for (const row of rows) {
        const pair = row.split(";")[0] ?? "";
        const eq = pair.indexOf("=");
        if (eq > 0) {
          cookies.set(pair.slice(0, eq), pair.slice(eq + 1));
        }
      }
    },
    header() {
      return [...cookies.entries()].map(([name, value]) => `${name}=${value}`).join("; ");
    },
  };
}

async function login(email, password) {
  const cookies = jar();
  const csrf = await fetch(`${origin}/api/v1/auth/csrf`);
  cookies.store(csrf);
  if (!csrf.ok) {
    throw new Error(`CSRF request failed with ${csrf.status}.`);
  }
  const token = (await csrf.json()).data.csrfToken;
  const response = await fetch(`${origin}/api/v1/auth/login`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-csrf-token": token,
      cookie: cookies.header(),
    },
    body: JSON.stringify({ email, password }),
  });
  cookies.store(response);
  if (!response.ok) {
    throw new Error(`Login for ${email} failed with ${response.status}.`);
  }
  const me = await response.json();
  return { cookies, role: me.data.role };
}

async function main() {
  required("APP_URL", origin);
  const ready = await fetch(`${origin}/api/v1/ready`);
  if (!ready.ok) {
    throw new Error(`/api/v1/ready returned ${ready.status}.`);
  }
  const readyBody = await ready.json();
  if (readyBody.data?.status !== "ok") {
    throw new Error("/api/v1/ready is not ok.");
  }
  for (const [label, email, password, dashboard] of roles) {
    const session = await login(required(`SMOKE_${label.toUpperCase()}_EMAIL`, email), required(`SMOKE_${label.toUpperCase()}_PASSWORD`, password));
    const page = await fetch(`${origin}${dashboard}`, { headers: { cookie: session.cookies.header() } });
    if (!page.ok) {
      throw new Error(`${label} dashboard ${dashboard} returned ${page.status}.`);
    }
    process.stdout.write(`${session.role} ${dashboard} ok\n`);
  }
}

main().catch((error) => {
  process.stderr.write(`${error instanceof Error ? error.message : "Smoke login failed."}\n`);
  process.exit(1);
});
