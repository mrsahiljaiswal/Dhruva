import { zodResolver } from "@hookform/resolvers/zod";
import {
  acceptInviteSchema,
  changePasswordSchema,
  forgotPasswordSchema,
  loginSchema,
  resetPasswordSchema,
} from "@dhruva/shared";
import type { ReactNode } from "react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Link, Navigate, useSearchParams } from "react-router-dom";
import { ErrorState } from "@/components/states/error-state";
import { CircuitLines, CodeWindow, DhruvaMark } from "@/components/art/code-art";
import { Spinner } from "@/components/states/spinner";
import { ThemeToggle } from "@/components/theme-toggle";
import { BackLink } from "@/components/ui/back-link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { homeFor } from "@/features/auth/home";
import { useAuth } from "@/features/auth/auth-context";

function AuthScreen({ title, children }: { title: string; children: ReactNode }) {
  const { ready, unreachable } = useAuth();
  if (!ready) {
    return (
      <main className="p-6">
        <Spinner />
      </main>
    );
  }
  if (unreachable) {
    return (
      <main className="p-6">
        <ErrorState title="API unreachable" description="The server is not responding. Start it, then refresh this page." />
      </main>
    );
  }
  return (
    <main className="grid min-h-screen lg:grid-cols-[1.1fr_0.9fr]">
      <section className="bg-grid-dark relative hidden overflow-hidden bg-[hsl(var(--ink))] text-white lg:flex lg:flex-col lg:justify-between lg:p-12">
        <CircuitLines className="pointer-events-none absolute -right-16 bottom-0 w-[520px] text-violet-300/20" />
        <div className="absolute -left-24 top-1/3 h-72 w-72 rounded-full bg-violet-500/25 blur-3xl" />
        <div className="relative flex items-center gap-3">
          <DhruvaMark className="h-10 w-10 text-violet-200" />
          <div>
            <p className="font-serif text-3xl leading-none">Dhruva</p>
            <p className="mt-1 font-mono text-xs text-white/60">learn.build.ship()</p>
          </div>
        </div>
        <div className="relative max-w-lg">
          <p className="font-mono text-sm text-emerald-300">$ git checkout -b first-year</p>
          <h1 className="mt-3 font-serif text-5xl leading-tight">
            Every great engineer started with <span className="text-amber-300">Hello, World.</span>
          </h1>
          <p className="mt-4 text-base leading-relaxed text-white/75">
            Daily practice, real assignments, quizzes, and a mentor who reviews your code.
          </p>
          <div className="relative mt-8">
            <CodeWindow className="max-w-md" />
            <span className="drift absolute -right-4 -top-5 rounded-full border border-white/15 bg-white/10 px-3 py-1 font-mono text-xs text-emerald-300 backdrop-blur">
              ✓ 200 OK
            </span>
            <span
              className="drift absolute -bottom-4 right-10 rounded-full border border-white/15 bg-white/10 px-3 py-1 font-mono text-xs text-sky-300 backdrop-blur"
              style={{ animationDelay: "1.5s" }}
            >
              O(log n)
            </span>
          </div>
        </div>
        <p className="relative font-mono text-xs text-white/45">// invite only. your college sends the link.</p>
      </section>
      <section className="relative flex items-center justify-center p-6">
        <ThemeToggle className="absolute right-4 top-4" />
        <Card className="w-full max-w-md">
          <CardHeader>
            <p className="flex items-center gap-2 text-sm font-semibold text-primary lg:hidden">
              <DhruvaMark className="h-6 w-6" />
              Dhruva
            </p>
            <p className="font-mono text-xs text-muted-foreground">{"> authenticate --role you"}</p>
            <CardTitle className="font-serif text-3xl">{title}</CardTitle>
          </CardHeader>
          <CardContent>{children}</CardContent>
        </Card>
      </section>
    </main>
  );
}

function Field({ label, error, children }: { label: string; error?: string; children: ReactNode }) {
  return (
    <label className="block space-y-1 text-sm">
      <span>{label}</span>
      {children}
      {error ? <span className="text-destructive">{error}</span> : null}
    </label>
  );
}

export function LoginPage() {
  const { user, login } = useAuth();
  const [message, setMessage] = useState<string | null>(null);
  const form = useForm({ resolver: zodResolver(loginSchema), defaultValues: { email: "", password: "" } });

  if (user) {
    return <Navigate to={homeFor(user.role)} replace />;
  }

  return (
    <AuthScreen title="Sign in">
      <form
        className="space-y-4"
        onSubmit={form.handleSubmit(async (values) => {
          setMessage(null);
          try {
            await login(values.email, values.password);
          } catch (error) {
            setMessage(error instanceof Error ? error.message : "Sign in failed.");
          }
        })}
      >
        <Field label="Email" error={form.formState.errors.email?.message}>
          <Input type="email" autoComplete="username" {...form.register("email")} />
        </Field>
        <Field label="Password" error={form.formState.errors.password?.message}>
          <Input type="password" autoComplete="current-password" {...form.register("password")} />
        </Field>
        {message ? <p role="alert">{message}</p> : null}
        <Button type="submit" className="w-full">
          Sign in
        </Button>
        <p className="text-sm">
          <Link className="font-medium text-primary" to="/forgot-password">
            Forgot password
          </Link>
        </p>
      </form>
    </AuthScreen>
  );
}

export function ForgotPasswordPage() {
  const { forgotPassword } = useAuth();
  const [done, setDone] = useState(false);
  const form = useForm({ resolver: zodResolver(forgotPasswordSchema), defaultValues: { email: "" } });

  return (
    <AuthScreen title="Forgot password">
      {done ? (
        <p>If that account can sign in, a reset link is on its way.</p>
      ) : (
        <form
          className="space-y-4"
          onSubmit={form.handleSubmit(async (values) => {
            await forgotPassword(values.email);
            setDone(true);
          })}
        >
          <Field label="Email" error={form.formState.errors.email?.message}>
            <Input type="email" {...form.register("email")} />
          </Field>
          <Button type="submit">Send reset link</Button>
        </form>
      )}
    </AuthScreen>
  );
}

export function ResetPasswordPage() {
  const { resetPassword } = useAuth();
  const [params] = useSearchParams();
  const [done, setDone] = useState(false);
  const token = params.get("token") ?? "";
  const form = useForm({ resolver: zodResolver(resetPasswordSchema), defaultValues: { token, password: "" } });

  return (
    <AuthScreen title="Choose a new password">
      {done ? (
        <p>
          Password updated. <Link to="/login">Sign in</Link>
        </p>
      ) : (
        <form
          className="space-y-4"
          onSubmit={form.handleSubmit(async (values) => {
            await resetPassword(values.token, values.password);
            setDone(true);
          })}
        >
          <Field label="New password" error={form.formState.errors.password?.message}>
            <Input type="password" autoComplete="new-password" {...form.register("password")} />
          </Field>
          <Button type="submit">Update password</Button>
        </form>
      )}
    </AuthScreen>
  );
}

export function AcceptInvitePage() {
  const { user, acceptInvite } = useAuth();
  const [params] = useSearchParams();
  const [message, setMessage] = useState<string | null>(null);
  const token = params.get("token") ?? "";
  const form = useForm({ resolver: zodResolver(acceptInviteSchema), defaultValues: { token, password: "" } });

  if (user) {
    return <Navigate to={homeFor(user.role)} replace />;
  }

  return (
    <AuthScreen title="Create your password">
      <form
        className="space-y-4"
        onSubmit={form.handleSubmit(async (values) => {
          setMessage(null);
          try {
            await acceptInvite(values.token, values.password);
          } catch (error) {
            setMessage(error instanceof Error ? error.message : "This link is invalid or has expired.");
          }
        })}
      >
        <Field label="Password" error={form.formState.errors.password?.message}>
          <Input type="password" autoComplete="new-password" {...form.register("password")} />
        </Field>
        {message ? <p role="alert">{message}</p> : null}
        <Button type="submit">Create password</Button>
      </form>
    </AuthScreen>
  );
}

export function ChangePasswordPage() {
  const { changePassword } = useAuth();
  const [message, setMessage] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const form = useForm({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { currentPassword: "", newPassword: "" },
  });

  return (
    <section className="mx-auto max-w-md space-y-5">
      <BackLink to="/" label="Back to dashboard" />
      <div>
        <p className="font-mono text-xs text-primary">$ passwd</p>
        <h1 className="mt-1 text-4xl">Change password</h1>
      </div>
      {done ? (
        <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">Password updated.</p>
      ) : (
        <form
          className="space-y-4 rounded-2xl border bg-card p-6 shadow-card"
          onSubmit={form.handleSubmit(async (values) => {
            setMessage(null);
            try {
              await changePassword(values.currentPassword, values.newPassword);
              setDone(true);
            } catch (error) {
              setMessage(error instanceof Error ? error.message : "Could not change the password.");
            }
          })}
        >
          <Field label="Current password" error={form.formState.errors.currentPassword?.message}>
            <Input type="password" autoComplete="current-password" {...form.register("currentPassword")} />
          </Field>
          <Field label="New password" error={form.formState.errors.newPassword?.message}>
            <Input type="password" autoComplete="new-password" {...form.register("newPassword")} />
          </Field>
          {message ? <p role="alert">{message}</p> : null}
          <Button type="submit">Save password</Button>
        </form>
      )}
    </section>
  );
}
