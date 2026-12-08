import { useState, type FormEvent } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "@/auth/auth-context";
import { Mark } from "@/components/mark";
import { Loading } from "@/components/states";
import { AuthScreen, Button, Notice, TextField } from "@/components/ui";

export function ResetPasswordPage() {
  const { ready, configured, person, recovery, signedIn, updatePassword } = useAuth();
  const navigate = useNavigate();
  const [fromEmail] = useState(() => window.location.hash.includes("type=recovery"));
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  if (!ready) return <Loading />;
  if (!configured) return <Navigate to="/login" replace />;

  const canSetPassword = recovery || fromEmail || signedIn;

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(null);
    const failure = await updatePassword(password);
    setPending(false);
    if (failure) {
      setError(failure);
      return;
    }
    navigate(person?.role === "admin" ? "/admin" : "/cohorts", { replace: true });
  }

  return (
    <AuthScreen title="password" file="reset.sh">
      <Mark className="mt-4 h-8 w-8 text-primary" />
      <h1 className="mt-4 text-3xl font-semibold tracking-tight">Choose a password</h1>
      {canSetPassword ? (
        <form className="mt-8 space-y-4" onSubmit={onSubmit}>
          <TextField
            label="New password"
            name="password"
            type="password"
            autoComplete="new-password"
            minLength={8}
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
          {error ? <Notice tone="error">{error}</Notice> : null}
          <Button className="w-full" type="submit" disabled={pending}>
            {pending ? "saving…" : "save password"}
          </Button>
        </form>
      ) : (
        <div className="mt-6 space-y-4">
          <p className="text-sm leading-6 text-muted-foreground">Open the reset link from your email on this device.</p>
          <Link className="font-mono text-xs font-medium text-primary" to="/login">
            back to sign in
          </Link>
        </div>
      )}
    </AuthScreen>
  );
}
