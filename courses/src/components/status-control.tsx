import type { ProgressStatus } from "@/domain";
import { cn } from "@/lib/cn";

export const statusLabel: Record<ProgressStatus, string> = {
  not_started: "todo",
  in_progress: "wip",
  completed: "done",
};

const options: ProgressStatus[] = ["not_started", "in_progress", "completed"];

export function StatusControl({
  value,
  label,
  pending,
  onChange,
}: {
  value: ProgressStatus;
  label: string;
  pending: boolean;
  onChange: (status: ProgressStatus) => void;
}) {
  return (
    <div className="flex gap-1 rounded-md bg-muted p-1" role="group" aria-label={`Progress for ${label}`}>
      {options.map((status) => {
        const selected = value === status;
        return (
          <button
            key={status}
            type="button"
            aria-pressed={selected}
            disabled={pending}
            onClick={() => {
              if (!selected) onChange(status);
            }}
            className={cn(
              "flex-1 rounded px-2 py-1.5 font-mono text-[11px]",
              selected && status === "not_started" && "bg-panel text-foreground shadow-sm",
              selected && status === "in_progress" && "bg-amber-500 text-amber-950 shadow-sm",
              selected && status === "completed" && "bg-primary text-primary-foreground shadow-sm",
              !selected && "text-muted-foreground hover:bg-panel/70 hover:text-foreground",
              pending && "opacity-60",
            )}
          >
            {statusLabel[status]}
          </button>
        );
      })}
    </div>
  );
}

export function StatusBadge({ status }: { status: ProgressStatus }) {
  return (
    <span
      className={cn(
        "inline-flex rounded border px-2 py-0.5 font-mono text-[11px]",
        status === "not_started" && "border-border bg-muted text-muted-foreground",
        status === "in_progress" && "border-amber-500/30 bg-amber-500/15 text-amber-700 dark:text-amber-300",
        status === "completed" && "border-primary/30 bg-primary/15 text-primary",
      )}
    >
      {statusLabel[status]}
    </span>
  );
}
