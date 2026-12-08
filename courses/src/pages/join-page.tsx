import { useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useAuth } from "@/auth/auth-context";
import { Mark } from "@/components/mark";
import { Loading } from "@/components/states";
import { AuthScreen, Button, Notice, TextField } from "@/components/ui";
import { acceptInvite } from "@/data/course";

export function JoinPage() {
  const { token } = useParams();
  const { ready, configured, signIn } = useAuth();
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  if (!ready) return <Loading />;

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (!token) {
      setError("This invite link is invalid or has expired. Ask for a new one.");
      return;
    }
    if (password !== confirm) {
      setError("Those passwords do not match.");
      return;
    }
    setPending(true);
    setError(null);
    try {
      const email = await acceptInvite(token, password);
      const failure = await signIn(email, password);
      if (failure) {
        setError(failure);
        setPending(false);
        return;
      }
      navigate("/cohorts", { replace: true });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not accept that invite.");
      setPending(false);
    }
  }

  return (
    <AuthScreen title="invite" file="join.sh">
      <Mark className="mt-4 h-8 w-8 text-primary" />
      <h1 className="mt-4 text-3xl font-semibold tracking-tight">Set your password</h1>
      <p className="mt-3 text-sm leading-6 text-muted-foreground">
        This link was shared with you. Choose a password, then the courses open.
      </p>
      {configured ? (
        <form className="mt-8 space-y-4" onSubmit={onSubmit}>
          <TextField
            label="Password"
            name="password"
            type="password"
            autoComplete="new-password"
            minLength={8}
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
          <TextField
            label="Confirm password"
            name="confirm"
            type="password"
            autoComplete="new-password"
            minLength={8}
            required
            value={confirm}
            onChange={(event) => setConfirm(event.target.value)}
          />
          {error ? <Notice tone="error">{error}</Notice> : null}
          <Button className="w-full" type="submit" disabled={pending}>
            {pending ? "joining…" : "join"}
          </Button>
        </form>
      ) : (
        <div className="mt-6 space-y-4">
          <Notice>Connect Supabase before this invite link can create a session.</Notice>
          <Link className="font-mono text-xs font-medium text-primary" to="/login">
            back to sign in
          </Link>
        </div>
      )}
    </AuthScreen>
  );
}
