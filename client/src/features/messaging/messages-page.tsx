import type { ChatMessage, Conversation, MessagingFeatures } from "@dhruva/shared";
import { ArrowLeft, CheckCheck, MessageCirclePlus, SendHorizontal, Users } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState, type FormEvent } from "react";
import { useSearchParams } from "react-router-dom";
import { TerminalArt } from "@/components/art/code-art";
import { ErrorState } from "@/components/states/error-state";
import { Spinner } from "@/components/states/spinner";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { selectClass, textareaClass } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { toast } from "@/components/ui/toast";
import { useAuth } from "@/features/auth/auth-context";
import { emitLive, joinConversation, subscribeLive } from "@/lib/live";
import { clockTime, timeAgo } from "@/lib/time";
import { cn } from "@/lib/utils";
import { NativeSelect } from "@/components/ui/native-select";
import {
  ApiError,
  listConversations,
  listMessages,
  markConversationRead,
  mentorStudents,
  messagingFeatures,
  openConversation,
  sendMessage,
} from "./api";

function titleFor(conversation: Conversation, selfId: string): string {
  if (conversation.title) {
    return conversation.title;
  }
  const others = conversation.participants.filter((person) => person.id !== selfId);
  return others.map((person) => person.name).join(", ") || "Conversation";
}

function subtitleFor(conversation: Conversation, selfId: string): string {
  if (conversation.type === "GROUP") {
    return `${conversation.participants.length} members`;
  }
  const other = conversation.participants.find((person) => person.id !== selfId);
  if (!other) return "";
  return other.role === "MENTOR" ? "Your mentor" : other.role === "STUDENT" ? "Student" : "Administrator";
}

export function MessagesPage() {
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const selected = params.get("conversation");
  const [features, setFeatures] = useState<MessagingFeatures | null>(null);
  const [students, setStudents] = useState<{ id: string; name: string }[]>([]);
  const [studentId, setStudentId] = useState("");
  const [conversations, setConversations] = useState<Conversation[] | null>(null);
  const [messages, setMessages] = useState<ChatMessage[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [peerEmail, setPeerEmail] = useState("");
  const [groupEmails, setGroupEmails] = useState("");
  const [groupTitle, setGroupTitle] = useState("");
  const [newChat, setNewChat] = useState(false);
  const [typing, setTyping] = useState(false);
  const [saving, setSaving] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  async function refreshList() {
    const rows = await listConversations();
    setConversations(rows);
    return rows;
  }

  useEffect(() => {
    const controller = new AbortController();
    void Promise.all([messagingFeatures(), listConversations()])
      .then(([flags, rows]) => {
        if (!controller.signal.aborted) {
          setFeatures(flags);
          setConversations(rows);
        }
      })
      .catch((caught: unknown) => {
        if (!controller.signal.aborted) {
          setError(caught instanceof ApiError ? caught.message : "Messages could not be loaded.");
        }
      });
    if (user?.role === "MENTOR") {
      void mentorStudents(user.id)
        .then((rows) => {
          if (!controller.signal.aborted) {
            setStudents(rows);
          }
        })
        .catch(() => undefined);
    }
    return () => controller.abort();
  }, [user?.id, user?.role]);

  useEffect(() => {
    if (!selected) {
      setMessages(null);
      return;
    }
    const controller = new AbortController();
    setMessages(null);
    void listMessages(selected)
      .then((rows) => {
        if (controller.signal.aborted) {
          return;
        }
        setMessages(rows);
        const newest = rows[0];
        if (newest) {
          void markConversationRead(selected, newest.id);
        }
      })
      .catch((caught: unknown) => {
        if (!controller.signal.aborted) {
          setError(caught instanceof ApiError ? caught.message : "That conversation could not be opened.");
        }
      });
    return () => controller.abort();
  }, [selected]);

  useEffect(() => {
    const leave = selected ? joinConversation(selected) : undefined;
    let typingTimer: number | undefined;
    const unsubscribe = subscribeLive((event, payload) => {
      const conversationId = (payload as { conversationId?: string } | null)?.conversationId;
      if (event === "connect" || event === "notification.new") {
        void refreshList().catch(() => undefined);
        if (selected && event === "connect") {
          void listMessages(selected).then(setMessages).catch(() => undefined);
        }
        return;
      }
      if (!selected || conversationId !== selected) {
        if (event === "message.new") void refreshList().catch(() => undefined);
        return;
      }
      if (event === "message.new") {
        void listMessages(selected)
          .then((rows) => {
            setMessages(rows);
            const newest = rows[0];
            if (newest && newest.senderId !== user?.id) void markConversationRead(selected, newest.id);
          })
          .catch(() => undefined);
        void refreshList().catch(() => undefined);
      } else if (event === "message.read") {
        void listMessages(selected).then(setMessages).catch(() => undefined);
      } else if (event === "typing") {
        const typist = (payload as { userId?: string }).userId;
        if (typist && typist !== user?.id) {
          setTyping(true);
          window.clearTimeout(typingTimer);
          typingTimer = window.setTimeout(() => setTyping(false), 2000);
        }
      }
    });
    return () => {
      window.clearTimeout(typingTimer);
      unsubscribe();
      leave?.();
    };
  }, [selected, user?.id]);

  useLayoutEffect(() => {
    const box = scrollRef.current;
    if (box) {
      box.scrollTop = box.scrollHeight;
    }
  }, [messages, typing]);

  async function choose(body: unknown) {
    setSaving(true);
    try {
      const conversation = await openConversation(body);
      await refreshList();
      setNewChat(false);
      setParams({ conversation: conversation.id });
    } catch (caught: unknown) {
      toast.error(caught instanceof ApiError ? caught.message : "That conversation could not be opened.");
    } finally {
      setSaving(false);
    }
  }

  async function submit(event?: FormEvent) {
    event?.preventDefault();
    const text = draft.trim();
    if (!selected || !text) {
      return;
    }
    setSaving(true);
    setDraft("");
    try {
      const sent = await sendMessage(selected, text);
      setMessages((rows) => [sent, ...(rows ?? []).filter((row) => row.id !== sent.id)]);
      setMessages(await listMessages(selected));
      await refreshList();
    } catch (caught: unknown) {
      setDraft(text);
      toast.error(caught instanceof ApiError ? caught.message : "The message could not be sent.");
    } finally {
      setSaving(false);
    }
  }

  if (error && !conversations) {
    return <ErrorState title="Messages could not be opened" description={error} />;
  }
  if (!conversations || !features || !user) {
    return <Spinner />;
  }

  const current = conversations.find((conversation) => conversation.id === selected) ?? null;
  const ordered = messages ? [...messages].reverse() : [];
  const canStartOthers = (features.studentDirectMessages && user.role === "STUDENT") || (features.groupChat && user.role !== "ADMIN");

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="font-mono text-xs text-primary">{"socket.on('message')"}</p>
          <h1 className="text-4xl">Messages</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {user?.role === "STUDENT"
              ? "Talk to your mentor any time. New messages appear live."
              : "Check in with your students. New messages appear live."}
          </p>
        </div>
      </div>

      <div className="grid h-[calc(100vh-15rem)] min-h-[30rem] overflow-hidden rounded-3xl border bg-card shadow-card md:grid-cols-[18rem_1fr]">
        <aside className={cn("flex min-h-0 flex-col border-r bg-muted/30", current && "hidden md:flex")}>
          <div className="space-y-2 border-b p-4">
            {user.role === "STUDENT" ? (
              <Button type="button" className="w-full" disabled={saving} onClick={() => void choose({ type: "DIRECT", withMentor: true })}>
                Message your mentor
              </Button>
            ) : null}
            {user.role === "MENTOR" ? (
              <form
                className="space-y-2"
                onSubmit={(event) => {
                  event.preventDefault();
                  if (studentId) {
                    void choose({ type: "DIRECT", participantId: studentId });
                  }
                }}
              >
                <NativeSelect aria-label="Assigned student" className={selectClass} value={studentId} onChange={(event) => setStudentId(event.target.value)}>
                  <option value="">Choose a student</option>
                  {students.map((student) => (
                    <option key={student.id} value={student.id}>
                      {student.name}
                    </option>
                  ))}
                </NativeSelect>
                <Button type="submit" className="w-full" disabled={saving || !studentId}>
                  Message student
                </Button>
              </form>
            ) : null}
            {canStartOthers ? (
              <Button type="button" variant="outline" className="w-full" onClick={() => setNewChat(true)}>
                <MessageCirclePlus className="h-4 w-4" aria-hidden />
                New chat
              </Button>
            ) : null}
          </div>
          <ul className="min-h-0 flex-1 space-y-1 overflow-y-auto p-2">
            {conversations.length === 0 ? (
              <li className="px-3 py-8 text-center text-sm text-muted-foreground">No conversations yet</li>
            ) : null}
            {conversations.map((conversation) => {
              const name = titleFor(conversation, user.id);
              const active = conversation.id === selected;
              return (
                <li key={conversation.id}>
                  <button
                    type="button"
                    aria-label={name}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left transition-colors",
                      active ? "bg-primary/10" : "hover:bg-background",
                    )}
                    onClick={() => setParams({ conversation: conversation.id })}
                  >
                    {conversation.type === "GROUP" ? (
                      <span aria-hidden className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-primary/10 text-primary">
                        <Users className="h-4 w-4" />
                      </span>
                    ) : (
                      <Avatar name={name} className="h-10 w-10" />
                    )}
                    <span className="min-w-0 flex-1">
                      <span className={cn("block truncate text-sm", active ? "font-bold text-primary" : "font-semibold")}>{name}</span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {conversation.lastMessageAt ? timeAgo(conversation.lastMessageAt) : subtitleFor(conversation, user.id)}
                      </span>
                    </span>
                    {conversation.unreadCount > 0 ? (
                      <span className="grid h-5 min-w-5 place-items-center rounded-full bg-primary px-1.5 text-[11px] font-bold text-primary-foreground">
                        {conversation.unreadCount}
                      </span>
                    ) : null}
                  </button>
                </li>
              );
            })}
          </ul>
        </aside>

        <div className={cn("flex min-h-0 flex-col", !current && "hidden md:flex")}>
          {!current ? (
            <div className="grid flex-1 place-items-center p-8 text-center">
              <div>
                <TerminalArt className="mx-auto mb-4 h-20 w-32" />
                <p className="font-serif text-xl font-semibold">Pick a conversation</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {user?.role === "STUDENT"
                    ? "Or start one with your mentor. No question is too small."
                    : "Or choose a student above and say hello. A quick check-in goes a long way."}
                </p>
              </div>
            </div>
          ) : (
            <>
              <header className="flex items-center gap-3 border-b px-4 py-3">
                <Button type="button" variant="ghost" size="icon" className="md:hidden" aria-label="Back to conversations" onClick={() => setParams({})}>
                  <ArrowLeft className="h-4 w-4" />
                </Button>
                <Avatar name={titleFor(current, user.id)} className="h-10 w-10" />
                <div className="min-w-0">
                  <h2 className="truncate font-sans text-base font-bold tracking-normal">{titleFor(current, user.id)}</h2>
                  <p className="text-xs text-muted-foreground">{typing ? "typing…" : subtitleFor(current, user.id)}</p>
                </div>
              </header>
              <div ref={scrollRef} className="min-h-0 flex-1 space-y-3 overflow-y-auto bg-[radial-gradient(hsl(var(--ink)/0.08)_1px,transparent_1px)] px-4 py-5 [background-size:18px_18px]">
                {!messages ? <Spinner /> : null}
                {messages && ordered.length === 0 ? (
                  <p className="py-10 text-center text-sm text-muted-foreground">Say hello. Your first message starts the conversation.</p>
                ) : null}
                {ordered.map((message) => {
                  const mine = message.senderId === user.id;
                  const read = mine && message.readBy.some((receipt) => receipt.userId !== user.id);
                  return (
                    <div key={message.id} className={cn("animate-rise flex items-end gap-2", mine ? "justify-end" : "justify-start")}>
                      {!mine ? <Avatar name={message.senderName} className="h-7 w-7 text-[10px]" /> : null}
                      <div className={cn("max-w-[75%] space-y-1", mine && "items-end text-right")}>
                        {!mine && current.type === "GROUP" ? <p className="px-1 text-xs font-semibold text-muted-foreground">{message.senderName}</p> : null}
                        <p
                          className={cn(
                            "whitespace-pre-wrap break-words rounded-2xl px-4 py-2.5 text-left text-sm leading-relaxed shadow-sm",
                            mine ? "rounded-br-md bg-primary text-primary-foreground" : "rounded-bl-md border bg-card",
                          )}
                        >
                          {message.body}
                        </p>
                        <p className="flex items-center justify-end gap-1 px-1 text-[11px] text-muted-foreground">
                          {clockTime(message.sentAt)}
                          {read ? (
                            <span className="inline-flex items-center gap-0.5 text-primary">
                              <CheckCheck className="h-3.5 w-3.5" aria-hidden />
                              Read
                            </span>
                          ) : null}
                        </p>
                      </div>
                    </div>
                  );
                })}
                {typing ? (
                  <div className="flex items-center gap-1 px-2" aria-label="Someone is typing">
                    {[0, 1, 2].map((dot) => (
                      <span key={dot} className="h-2 w-2 animate-bounce rounded-full bg-primary/50" style={{ animationDelay: `${dot * 150}ms` }} />
                    ))}
                  </div>
                ) : null}
              </div>
              {current.writable ? (
                <form className="flex items-end gap-2 border-t bg-card p-3" onSubmit={(event) => void submit(event)}>
                  <Input
                    aria-label="Message"
                    className="h-12 rounded-full px-5"
                    placeholder="Write a message…"
                    value={draft}
                    autoComplete="off"
                    onChange={(event) => {
                      setDraft(event.target.value);
                      if (selected) {
                        emitLive("conversation.typing", { conversationId: selected });
                      }
                    }}
                  />
                  <Button type="submit" size="icon" className="h-12 w-12 shrink-0 rounded-full" aria-label="Send" disabled={saving || !draft.trim()}>
                    <SendHorizontal className="h-5 w-5" />
                  </Button>
                </form>
              ) : (
                <p className="border-t p-4 text-center text-sm text-muted-foreground">This conversation is closed to new messages.</p>
              )}
            </>
          )}
        </div>
      </div>

      <Dialog open={newChat} onOpenChange={setNewChat}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Start a chat</DialogTitle>
            <p className="text-sm text-muted-foreground">Message a classmate, or start a study group.</p>
          </DialogHeader>
          <div className="space-y-6">
            {features.studentDirectMessages && user.role === "STUDENT" ? (
              <form
                className="space-y-2"
                onSubmit={(event) => {
                  event.preventDefault();
                  void choose({ type: "DIRECT", email: peerEmail });
                }}
              >
                <p className="text-sm font-semibold">One classmate</p>
                <Input aria-label="Student email" value={peerEmail} onChange={(event) => setPeerEmail(event.target.value)} placeholder="classmate@college.edu" />
                <Button type="submit" variant="outline" className="w-full" disabled={saving}>
                  Message a student
                </Button>
              </form>
            ) : null}
            {features.groupChat && user.role !== "ADMIN" ? (
              <form
                className="space-y-2"
                onSubmit={(event) => {
                  event.preventDefault();
                  const emails = groupEmails.split(",").map((item) => item.trim()).filter(Boolean);
                  void choose({ type: "GROUP", emails, title: groupTitle || undefined });
                }}
              >
                <p className="text-sm font-semibold">Study group</p>
                <Input aria-label="Group title" value={groupTitle} onChange={(event) => setGroupTitle(event.target.value)} placeholder="DSA night owls" />
                <textarea
                  aria-label="Group emails"
                  className={cn(textareaClass, "min-h-20")}
                  value={groupEmails}
                  onChange={(event) => setGroupEmails(event.target.value)}
                  placeholder="Emails, separated by commas"
                />
                <Button type="submit" variant="outline" className="w-full" disabled={saving}>
                  Start a group
                </Button>
              </form>
            ) : null}
          </div>
        </DialogContent>
      </Dialog>
    </section>
  );
}
