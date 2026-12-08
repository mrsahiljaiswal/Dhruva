import { useEffect, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/auth/auth-context";
import { Mark } from "@/components/mark";
import { Loading } from "@/components/states";
import { AuthScreen, Button, Notice, TextField } from "@/components/ui";

export function LoginPage() {
  const { ready, configured, person, recovery, signIn, requestPasswordReset, enterPreview } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState<"sign-in" | "reset">("sign-in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    if (person && !recovery) {
      navigate(person.role === "admin" ? "/admin" : "/cohorts", { replace: true });
    }
  }, [person, recovery, navigate]);

  if (!ready) return <Loading />;

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setNotice(null);
    setPending(true);
    const failure = mode === "sign-in" ? await signIn(email, password) : await requestPasswordReset(email);
    setPending(false);
    if (failure) {
      setError(failure);
      return;
    }
    if (mode === "reset") setNotice("If that account exists, a reset link is on its way.");
  }

  return (
    <AuthScreen title={mode === "sign-in" ? "sign in" : "reset"} file={mode === "sign-in" ? "sign-in.sh" : "reset.sh"}>
      <div className="mt-4 flex items-center gap-3">
        <Mark className="h-8 w-8 text-primary" />
        <h1 className="text-3xl font-semibold tracking-tight">Dhruva</h1>
      </div>
      <p className="mt-2 font-mono text-xs leading-5 text-muted-foreground">cohorts and topics for people with an account</p>

      {configured ? (
        <form className="mt-8 space-y-4" onSubmit={onSubmit}>
          <TextField
            label="Email"
            name="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
          {mode === "sign-in" ? (
            <TextField
              label="Password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          ) : null}
          {error ? <Notice tone="error">{error}</Notice> : null}
          {notice ? <Notice tone="ok">{notice}</Notice> : null}
          <Button className="w-full" type="submit" disabled={pending}>
            {pending ? "please wait…" : mode === "sign-in" ? "sign in" : "send reset link"}
          </Button>
          <button
            className="font-mono text-xs font-medium text-primary"
            type="button"
            onClick={() => {
              setMode(mode === "sign-in" ? "reset" : "sign-in");
              setError(null);
              setNotice(null);
            }}
          >
            {mode === "sign-in" ? "forgot password?" : "back to sign in"}
          </button>
        </form>
      ) : (
        <div className="mt-8 space-y-4">
          <Notice>
            Add your Supabase project URL and anon key to <span className="text-foreground">courses/.env</span>, then restart the app. The SQL for tables and access rules is in{" "}
            <span className="text-foreground">courses/supabase/schema.sql</span>.
          </Notice>
          <div className="flex flex-col gap-2">
            <Button type="button" onClick={() => enterPreview("student")}>
              preview as a student
            </Button>
            <Button variant="subtle" type="button" onClick={() => enterPreview("admin")}>
              preview as admin
            </Button>
          </div>
        </div>
      )}
    </AuthScreen>
  );
}
