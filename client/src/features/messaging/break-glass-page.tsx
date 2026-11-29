import type { ChatMessage, Conversation } from "@dhruva/shared";
import { Bell, FileText, Lock, ShieldAlert, Users } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { useSearchParams } from "react-router-dom";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { selectClass, textareaClass } from "@/components/ui/field";
import { NativeSelect } from "@/components/ui/native-select";
import { PageHero } from "@/components/ui/page-hero";
import { useAuth, type Person } from "@/features/auth/auth-context";
import { clockTime, timeAgo } from "@/lib/time";
import { ApiError, breakGlass, conversationsOf } from "./api";

const STEPS = [
  { icon: FileText, title: "Write a reason", hint: "It is stored with the read." },
  { icon: Lock, title: "The read is audited", hint: "It shows up in the audit log." },
  { icon: Bell, title: "Another admin is told", hint: "Nobody reads a chat quietly." },
];

function chatName(conversation: Conversation) {
  if (conversation.title) return conversation.title;
  return conversation.participants.map((person) => person.name).join(" and ") || "Conversation";
}

export function BreakGlassPage() {
  const { user, listPeople } = useAuth();
  const [params] = useSearchParams();
  const linked = params.get("conversation");
  const [conversationId, setConversationId] = useState(linked ?? "");
  const [people, setPeople] = useState<Person[]>([]);
  const [personId, setPersonId] = useState("");
  const [chats, setChats] = useState<Conversation[] | null>(null);
  const [reason, setReason] = useState("");
  const [messages, setMessages] = useState<ChatMessage[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    void listPeople()
      .then((rows) => setPeople(rows.filter((person) => person.id !== user?.id && person.role !== "ADMIN")))
      .catch(() => setPeople([]));
  }, [listPeople, user?.id]);

  useEffect(() => {
    if (!personId) {
      setChats(null);
      return;
    }
    setChats(null);
    setConversationId("");
    void conversationsOf(personId)
      .then(setChats)
      .catch((caught: unknown) => setError(caught instanceof ApiError ? caught.message : "Their conversations could not be listed."));
  }, [personId]);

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
          {linked && !personId ? (
            <p className="rounded-xl bg-muted/70 px-3 py-2 text-sm">The conversation from your notification is selected. Pick a person below to choose a different one.</p>
          ) : null}
          <label className="block space-y-1 text-sm">
            <span>Person</span>
            <NativeSelect aria-label="Person" className={selectClass} value={personId} onChange={(event) => setPersonId(event.target.value)}>
              <option value="">Choose a student or mentor</option>
              {people.map((person) => (
                <option key={person.id} value={person.id}>
                  {person.name} ({person.role === "MENTOR" ? "mentor" : "student"})
                </option>
              ))}
            </NativeSelect>
          </label>
          {personId ? (
            <fieldset className="space-y-2 text-sm">
              <legend className="mb-1">Conversation</legend>
              {chats === null ? <p className="text-muted-foreground">Loading their conversations…</p> : null}
              {chats && chats.length === 0 ? <p className="text-muted-foreground">This person has no conversations.</p> : null}
              {chats?.map((chat) => (
                <label
                  key={chat.id}
                  className="flex cursor-pointer items-center gap-3 rounded-xl border bg-background px-3 py-2.5 transition-colors hover:border-primary/40 has-[:checked]:border-primary has-[:checked]:bg-primary/5"
                >
                  <input
                    type="radio"
                    name="conversation"
                    className="sr-only"
                    checked={conversationId === chat.id}
                    onChange={() => setConversationId(chat.id)}
                  />
                  {chat.type === "GROUP" ? (
                    <span aria-hidden className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-primary/10 text-primary">
                      <Users className="h-4 w-4" />
                    </span>
                  ) : (
                    <Avatar name={chatName(chat)} className="h-8 w-8 text-xs" />
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{chatName(chat)}</span>
                    <span className="block text-xs text-muted-foreground">
                      {chat.type === "GROUP" ? `Group of ${chat.participants.length}` : "Direct chat"}
                      {chat.lastMessageAt ? ` · last message ${timeAgo(chat.lastMessageAt)}` : " · no messages yet"}
                    </span>
                  </span>
                </label>
              ))}
            </fieldset>
          ) : null}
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
