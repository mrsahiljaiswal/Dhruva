import { DEFAULT_SUPPORT_THRESHOLDS, type SupportThresholds } from "@dhruva/shared";
import { AlertTriangle, MessageCircle, Siren, Users } from "lucide-react";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { ErrorState } from "@/components/states/error-state";
import { Spinner } from "@/components/states/spinner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PageHero } from "@/components/ui/page-hero";
import { toast } from "@/components/ui/toast";
import { ApiError, loadSettings, saveSettings } from "@/features/messaging/api";
import { cn } from "@/lib/utils";

type ThresholdKey = keyof SupportThresholds;

function Switch({
  checked,
  onChange,
  icon,
  title,
  hint,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
  icon: ReactNode;
  title: string;
  hint: string;
}) {
  return (
    <label className="flex cursor-pointer items-center gap-4 rounded-2xl border bg-card p-4 shadow-card transition-colors hover:border-primary/40">
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">{title}</span>
        <span className="block text-xs text-muted-foreground">{hint}</span>
      </span>
      <input type="checkbox" className="peer sr-only" checked={checked} onChange={(event) => onChange(event.target.checked)} />
      <span
        aria-hidden
        className={cn(
          "relative h-6 w-11 shrink-0 rounded-full transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-ring",
          checked ? "bg-primary" : "bg-muted-foreground/30",
        )}
      >
        <span className={cn("absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all", checked ? "left-[22px]" : "left-0.5")} />
      </span>
    </label>
  );
}

const GROUPS: { title: string; icon: ReactNode; tone: string; fields: [ThresholdKey, string, string][] }[] = [
  {
    title: "Needs attention",
    icon: <AlertTriangle className="h-4 w-4" aria-hidden />,
    tone: "bg-amber-100 text-amber-800",
    fields: [
      ["attentionCompletionPct", "Attention below this completion %", "%"],
      ["attentionAverageScore", "Attention below this assessment %", "%"],
      ["attentionOverdueCount", "Attention at this many overdue", "tasks"],
    ],
  },
  {
    title: "Needs intervention",
    icon: <Siren className="h-4 w-4" aria-hidden />,
    tone: "bg-rose-100 text-rose-800",
    fields: [
      ["interventionCompletionPct", "Intervention below this completion %", "%"],
      ["interventionAverageScore", "Intervention below this assessment %", "%"],
      ["interventionOverdueCount", "Intervention at this many overdue", "tasks"],
    ],
  },
];

export function SettingsPage() {
  const [studentDirectMessages, setStudentDirectMessages] = useState(false);
  const [groupChat, setGroupChat] = useState(false);
  const [supportThresholds, setSupportThresholds] = useState<SupportThresholds>({ ...DEFAULT_SUPPORT_THRESHOLDS });
  const [etag, setEtag] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    void loadSettings()
      .then((result) => {
        setStudentDirectMessages(result.settings.studentDirectMessages);
        setGroupChat(result.settings.groupChat);
        setSupportThresholds(result.settings.supportThresholds);
        setEtag(result.etag);
      })
      .catch((caught: unknown) => {
        setError(caught instanceof ApiError ? caught.message : "Settings could not be loaded.");
      });
  }, []);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!etag) {
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const next = await saveSettings(etag, { studentDirectMessages, groupChat, supportThresholds });
      setEtag(`"${next.version}"`);
      toast.success("Settings saved.");
    } catch (caught: unknown) {
      setError(caught instanceof ApiError ? caught.message : "Settings could not be saved.");
    } finally {
      setSaving(false);
    }
  }

  if (error && !etag) {
    return <ErrorState title="Settings could not be opened" description={error} />;
  }
  if (!etag) {
    return <Spinner />;
  }

  function field(key: ThresholdKey, label: string, unit: string) {
    return (
      <label key={key} className="block space-y-1 text-sm">
        <span>{label}</span>
        <span className="relative block">
          <Input
            type="number"
            className="pr-14 font-mono"
            value={supportThresholds[key]}
            onChange={(event) => {
              const value = Number(event.target.value);
              if (Number.isFinite(value)) {
                setSupportThresholds((current) => ({ ...current, [key]: value }));
              }
            }}
          />
          <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">{unit}</span>
        </span>
      </label>
    );
  }

  return (
    <section className="space-y-6">
      <PageHero
        kicker="$ vim /etc/dhruva.conf"
        title="Platform settings"
        description="Student-to-student messages and group chats stay off until you turn them on. Support thresholds only change the labels mentors and admins see."
      />
      <form className="space-y-6" onSubmit={(event) => void submit(event)}>
        <div className="space-y-3">
          <h2 className="text-xl">Messaging</h2>
          <div className="grid gap-3 md:grid-cols-2">
            <Switch
              checked={studentDirectMessages}
              onChange={setStudentDirectMessages}
              icon={<MessageCircle className="h-5 w-5" aria-hidden />}
              title="Students can message each other"
              hint="Direct messages between students in the same cohort"
            />
            <Switch
              checked={groupChat}
              onChange={setGroupChat}
              icon={<Users className="h-5 w-5" aria-hidden />}
              title="Group chats are on"
              hint="Mentors can start a group with several students"
            />
          </div>
        </div>

        <fieldset className="space-y-3">
          <legend className="text-xl font-serif font-semibold">Support thresholds</legend>
          <div className="grid gap-4 md:grid-cols-2">
            {GROUPS.map((group) => (
              <div key={group.title} className="space-y-3 rounded-2xl border bg-card p-5 shadow-card">
                <p className="flex items-center gap-2 font-semibold">
                  <span className={`grid h-7 w-7 place-items-center rounded-lg ${group.tone}`}>{group.icon}</span>
                  {group.title}
                </p>
                {group.fields.map(([key, label, unit]) => field(key, label, unit))}
              </div>
            ))}
          </div>
          <div className="max-w-sm rounded-2xl border bg-card p-5 shadow-card">{field("inactiveDays", "Days without activity", "days")}</div>
        </fieldset>

        {error ? <p className="text-sm text-destructive">{error}</p> : null}
        <div className="sticky bottom-4 flex justify-end">
          <Button type="submit" disabled={saving} className="shadow-lg">
            {saving ? "Saving…" : "Save settings"}
          </Button>
        </div>
      </form>
    </section>
  );
}
