import { Mark } from "@/components/mark";
import { AuthScreen } from "@/components/ui";

export function Loading() {
  return (
    <main className="grid min-h-screen place-items-center">
      <p className="caret font-mono text-sm text-muted-foreground">compiling</p>
    </main>
  );
}

export function MissingAccount({ email, detail, onSignOut }: { email?: string; detail: string; onSignOut: () => void }) {
  return (
    <AuthScreen title="account" file="profile.ts">
      <Mark className="mt-4 h-8 w-8 text-primary" />
      <h1 className="mt-4 text-3xl font-semibold tracking-tight">Account not ready</h1>
      <p className="mt-3 text-sm leading-6 text-muted-foreground">
        {email ? `${email} is signed in. ` : ""}
        {detail}
      </p>
      <button className="mt-6 font-mono text-xs font-medium text-primary" onClick={onSignOut} type="button">
        sign out
      </button>
    </AuthScreen>
  );
}
