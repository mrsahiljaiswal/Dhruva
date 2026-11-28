import type { ChatMessage } from "@dhruva/shared";
import { Bell, FileText, Lock, ShieldAlert } from "lucide-react";
import { useState, type FormEvent } from "react";
import { useSearchParams } from "react-router-dom";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { textareaClass } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { PageHero } from "@/components/ui/page-hero";
import { clockTime } from "@/lib/time";
import { ApiError, breakGlass } from "./api";

const STEPS = [
  { icon: FileText, title: "Write a reason", hint: "It is stored with the read." },
  { icon: Lock, title: "The read is audited", hint: "It shows up in the audit log." },
  { icon: Bell, title: "Another admin is told", hint: "Nobody reads a chat quietly." },
];

export function BreakGlassPage() {
  const [params] = useSearchParams();
  const [conversationId, setConversationId] = useState(params.get("conversation") ?? "");
  const [reason, setReason] = useState("");
  const [messages, setMessages] = useState<ChatMessage[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    try {
      setMessages(await breakGlass(conversationId.trim(), reason.trim()));
    } catch (caught: unknown) {
      setMessages(null);
      setError(caught instanceof ApiError ? caught.message : "The conversation could not be opened.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="space-y-6">
      <PageHero
        kicker="$ sudo --reason cat conversation"
        title="Private conversation"
        description="Opening a conversation you are not part of requires a written reason. The read is audited and another administrator is notified."
      />

      <div className="grid gap-3 sm:grid-cols-3">
        {STEPS.map((step, index) => (
          <div key={step.title} className="flex items-center gap-3 rounded-2xl border bg-card p-4 shadow-card">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
              <step.icon className="h-5 w-5" aria-hidden />
            </span>
            <span>
              <span className="block text-sm font-semibold">
                <span className="mr-1 font-mono text-xs text-muted-foreground">{index + 1}.</span>
                {step.title}
              </span>
              <span className="block text-xs text-muted-foreground">{step.hint}</span>
            </span>
          </div>
        ))}
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        <form className="space-y-4 rounded-2xl border border-amber-200 bg-card p-5 shadow-card" onSubmit={(event) => void submit(event)}>
          <p className="flex items-center gap-2 text-sm font-semibold text-amber-800">
            <ShieldAlert className="h-4 w-4" aria-hidden />
            Use only for a safety or conduct concern
          </p>
          <label className="block space-y-1 text-sm">
            <span>Conversation</span>
            <Input
              aria-label="Conversation id"
              className="font-mono"
              value={conversationId}
              onChange={(event) => setConversationId(event.target.value)}
              placeholder="Conversation id"
            />
          </label>
          <label className="block space-y-1 text-sm">
            <span>Reason</span>
            <textarea
              aria-label="Reason"
              className={textareaClass}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              placeholder="Why this conversation has to be read"
            />
          </label>
          {error ? <p className="text-sm text-destructive">{error}</p> : null}
          <Button type="submit" className="w-full" disabled={saving || !conversationId.trim() || !reason.trim()}>
            {saving ? "Opening…" : "Open with reason"}
          </Button>
        </form>

        <div className="min-h-64 rounded-2xl border bg-card shadow-card">
          <div className="border-b px-5 py-3">
            <p className="font-semibold">Transcript</p>
            <p className="text-xs text-muted-foreground">Read-only. Nothing you do here is visible to the people in the chat.</p>
          </div>
          {messages === null ? (
            <div className="grid h-52 place-items-center px-6 text-center text-sm text-muted-foreground">
              The messages appear here after you open the conversation.
            </div>
          ) : messages.length === 0 ? (
            <div className="grid h-52 place-items-center text-sm text-muted-foreground">This conversation has no messages.</div>
          ) : (
            <ol className="space-y-3 p-5">
              {messages.map((message) => (
                <li key={message.id} className="flex items-start gap-3">
                  <Avatar name={message.senderName} className="h-8 w-8 text-xs" />
                  <div className="min-w-0 rounded-2xl rounded-tl-sm bg-muted/70 px-3.5 py-2 text-sm">
                    <p className="text-xs font-semibold">
                      {message.senderName} <span className="font-normal text-muted-foreground">{clockTime(message.sentAt)}</span>
                    </p>
                    <p className="whitespace-pre-wrap">{message.body}</p>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </div>
      </div>
    </section>
  );
}
