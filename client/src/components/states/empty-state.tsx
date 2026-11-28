import type { ReactNode } from "react";
import { TerminalArt } from "@/components/art/code-art";

export function EmptyState({ title, description, action }: { title: string; description: string; action?: ReactNode }) {
  return (
    <div className="rounded-2xl border border-dashed bg-card/70 px-8 py-10 text-center shadow-card">
      <TerminalArt className="mx-auto mb-5 h-20 w-32" />
      <h2 className="text-xl font-semibold">{title}</h2>
      <p className="mx-auto mt-2 max-w-sm text-sm text-muted-foreground">{description}</p>
      {action ? <div className="mt-5 flex justify-center">{action}</div> : null}
    </div>
  );
}
