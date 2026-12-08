import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, TextareaHTMLAttributes } from "react";
import { ThemeToggle } from "@/components/theme-toggle";
import { cn } from "@/lib/cn";

export function Button({
  variant = "primary",
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "subtle" | "ghost" }) {
  return (
    <button
      className={cn(
        "inline-flex shrink-0 items-center justify-center whitespace-nowrap rounded-md px-3.5 py-2 font-mono text-xs font-medium transition disabled:cursor-not-allowed disabled:opacity-50",
        variant === "primary" && "bg-primary text-primary-foreground hover:brightness-110",
        variant === "subtle" && "border border-border bg-panel text-foreground hover:border-primary/40 hover:bg-muted",
        variant === "ghost" && "text-muted-foreground hover:bg-muted hover:text-foreground",
        className,
      )}
      {...props}
    />
  );
}

export function TextField({ label, ...props }: { label: string } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="block">
      <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted-foreground">{label}</span>
      <input
        className="mt-1.5 w-full rounded-md border border-border bg-background px-3 py-2.5 font-mono text-sm text-foreground outline-none ring-primary/25 placeholder:text-muted-foreground focus:border-primary focus:ring-4"
        {...props}
      />
    </label>
  );
}

export function TextArea({ label, ...props }: { label: string } & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <label className="block">
      <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted-foreground">{label}</span>
      <textarea
        className="mt-1.5 w-full rounded-md border border-border bg-background px-3 py-2.5 font-mono text-sm text-foreground outline-none ring-primary/25 focus:border-primary focus:ring-4"
        {...props}
      />
    </label>
  );
}

export function Notice({ tone = "info", children }: { tone?: "info" | "error" | "ok"; children: ReactNode }) {
  return (
    <p
      className={cn(
        "rounded-md border px-3 py-2 font-mono text-xs leading-5",
        tone === "error" && "border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-300",
        tone === "ok" && "border-primary/30 bg-primary/10 text-primary",
        tone === "info" && "border-border bg-muted text-muted-foreground",
      )}
      role={tone === "error" ? "alert" : "status"}
    >
      {children}
    </p>
  );
}

export function WindowDots() {
  return (
    <span className="flex shrink-0 gap-1.5" aria-hidden>
      <span className="h-2.5 w-2.5 rounded-full bg-[#ff5f57]" />
      <span className="h-2.5 w-2.5 rounded-full bg-[#febc2e]" />
      <span className="h-2.5 w-2.5 rounded-full bg-[#28c840]" />
    </span>
  );
}

export function Frame({
  title,
  children,
  className,
  tone = "panel",
}: {
  title: string;
  children: ReactNode;
  className?: string;
  tone?: "panel" | "editor";
}) {
  const editor = tone === "editor";
  return (
    <section
      className={cn(
        "flex flex-col overflow-hidden rounded-lg border",
        editor
          ? "border-white/10 bg-[#121826] text-[#e8eef8] shadow-[0_24px_50px_-32px_rgba(0,0,0,0.75)]"
          : "border-border bg-panel text-foreground",
        className,
      )}
    >
      <div className={cn("flex min-h-0 flex-1", editor && "bg-[#121826]")}>
        {editor ? <span className="w-1 shrink-0 bg-emerald-400/80" aria-hidden /> : null}
        <div className="flex min-w-0 flex-1 flex-col">
          <div
            className={cn(
              "flex items-center gap-3 border-b px-3 py-2",
              editor ? "border-white/10 bg-black/30" : "border-border bg-muted/80",
            )}
          >
            <WindowDots />
            <span className={cn("min-w-0 truncate font-mono text-[11px]", editor ? "text-white/55" : "text-muted-foreground")}>
              {title}
            </span>
          </div>
          <div className="flex min-h-0 flex-1 flex-col">{children}</div>
        </div>
      </div>
    </section>
  );
}

export function AuthScreen({ title, file, children }: { title: string; file: string; children: ReactNode }) {
  return (
    <main className="mx-auto grid min-h-screen max-w-5xl items-center gap-6 px-4 py-16 lg:grid-cols-2">
      <div className="fixed right-4 top-4 z-30">
        <ThemeToggle />
      </div>
      <Frame tone="editor" title="session.ts" className="hidden lg:block">
        <pre className="overflow-x-auto p-6 font-mono text-[13px] leading-7 text-white/75">
          <span className="text-white/35">{"// dhruva learn\n\n"}</span>
          <span className="text-violet-300">const</span>
          {" path = "}
          <span className="text-emerald-300">"fundamentals"</span>
          {";\n\n"}
          <span className="text-sky-300">function</span>
          {" practice() {\n"}
          {"  pickOneLanguage();\n"}
          {"  typeEveryProgram();\n"}
          {"  dryRunOnPaper();\n}\n"}
        </pre>
      </Frame>
      <Frame title={file}>
        <div className="p-6 sm:p-8">
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-primary">{title}</p>
          {children}
        </div>
      </Frame>
    </main>
  );
}
