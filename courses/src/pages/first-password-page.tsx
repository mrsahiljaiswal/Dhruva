import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/auth/auth-context";
import { Mark } from "@/components/mark";
import { AuthScreen, Button, Notice, TextField } from "@/components/ui";

export function FirstPasswordPage() {
  const { person, updatePassword, signOut } = useAuth();
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (password !== confirm) {
      setError("Those passwords do not match.");
      return;
    }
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
    <AuthScreen title="first sign-in" file="password.sh">
      <Mark className="mt-4 h-8 w-8 text-primary" />
      <h1 className="mt-4 text-3xl font-semibold tracking-tight">Choose your password</h1>
      <p className="mt-3 text-sm leading-6 text-muted-foreground">
        This account was created for you. Replace the password you were given before you continue.
      </p>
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
          {pending ? "saving…" : "save password"}
        </Button>
        <button className="font-mono text-xs font-medium text-primary" type="button" onClick={() => void signOut()}>
          sign out
        </button>
      </form>
    </AuthScreen>
  );
}
