import type { DiscussionComment, DiscussionThread, ReportTarget, Role } from "@dhruva/shared";
import { CheckCircle2, Flag, Lightbulb, MoreHorizontal, Reply, ShieldAlert, Sparkles, ThumbsUp, UserX, X } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useParams } from "react-router-dom";
import { ErrorState } from "@/components/states/error-state";
import { Spinner } from "@/components/states/spinner";
import { Avatar } from "@/components/ui/avatar";
import { BackLink } from "@/components/ui/back-link";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { toast } from "@/components/ui/toast";
import { useAuth } from "@/features/auth/auth-context";
import { MarkdownBody } from "@/features/resources/markdown-body";
import { libraryBase } from "@/features/resources/labels";
import { timeAgo } from "@/lib/time";
import { cn } from "@/lib/utils";
import {
  ApiError,
  acceptAnswer,
  createComment,
  escalateThread,
  getThread,
  highlightThread,
  react,
  reportContent,
  resolveThread,
} from "./api";
import { StatusPill } from "./forum-page";
import { CATEGORY_LABELS, areaClass } from "./labels";
import { useLiveRefresh } from "@/lib/live";

function canModerate(role: Role | undefined): boolean {
  return role === "MENTOR" || role === "ADMIN";
}

const chip =
  "inline-flex items-center gap-1.5 rounded-full border bg-background px-3 py-1 text-xs font-semibold text-muted-foreground transition-colors hover:border-primary/40 hover:text-primary disabled:opacity-60";

export function ThreadPage() {
  const { postId = "" } = useParams();
  const { user } = useAuth();
  const [thread, setThread] = useState<DiscussionThread | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [denied, setDenied] = useState(false);
  const [reply, setReply] = useState("");
  const [replyTo, setReplyTo] = useState<DiscussionComment | null>(null);
  const [escalating, setEscalating] = useState(false);
  const [reason, setReason] = useState("");
  const [reportTarget, setReportTarget] = useState<{ type: ReportTarget; id: string; label: string } | null>(null);
  const [reportReason, setReportReason] = useState("");
  const [posting, setPosting] = useState(false);
  const replyRef = useRef<HTMLTextAreaElement>(null);

  function load() {
    setError(null);
    setDenied(false);
    return getThread(postId)
      .then(setThread)
      .catch((caught: unknown) => {
        if (caught instanceof ApiError && caught.status === 403) {
          setDenied(true);
          return;
        }
        setError(caught instanceof Error ? caught.message : "The thread could not be opened.");
      });
  }

  useLiveRefresh(() => {
    void getThread(postId).then(setThread).catch(() => undefined);
  });

  useEffect(() => {
    setThread(null);
    void load();
    // The post id is the only input. load closes over the latest helpers.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [postId]);

  async function run(action: () => Promise<void>, success?: string) {
    try {
      await action();
      await load();
      if (success) {
        toast.success(success);
      }
    } catch (caught: unknown) {
      toast.error(caught instanceof Error ? caught.message : "That could not be saved.");
    }
  }

  if (denied) {
    return <ErrorState title="This thread is not for you" description="It belongs to a reading you cannot open." />;
  }
  if (error && !thread) {
    return <ErrorState title="This thread could not be opened" description={error} />;
  }
  if (!thread || !user) {
    return <Spinner />;
  }

  const opened = thread;
  const moderate = canModerate(user.role);
  const canAccept = moderate || user.id === opened.authorId;
  const topLevel = opened.comments.filter((comment) => !comment.parentCommentId);
  const repliesTo = (id: string) => opened.comments.filter((comment) => comment.parentCommentId === id);

  const commentBlock = (comment: DiscussionComment, nested: boolean) => (
    <li key={comment.id} className={cn("animate-rise", nested ? "ml-6 border-l-2 border-primary/15 pl-4 sm:ml-12" : "space-y-3")}>
      <div
        className={cn(
          "rounded-2xl border bg-card p-4 shadow-card",
          comment.accepted && "border-emerald-300 bg-emerald-50/50 ring-1 ring-emerald-200",
        )}
      >
        <div className="flex items-center gap-3">
          <Avatar name={comment.authorName} />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold">{comment.authorName}</p>
            <p className="text-xs text-muted-foreground">{timeAgo(comment.createdAt)}</p>
          </div>
          {comment.accepted ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-800">
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden />
              Accepted answer
            </span>
          ) : null}
        </div>
        <div className="mt-3 pl-12">
          <MarkdownBody source={comment.body} />
          <div className="mt-3 flex flex-wrap gap-1.5">
            <button type="button" className={chip} onClick={() => void run(() => react("COMMENT", comment.id, "HELPFUL"))}>
              <Lightbulb className="h-3.5 w-3.5" aria-hidden />
              Helpful{comment.helpfulCount > 0 ? ` ${comment.helpfulCount}` : ""}
            </button>
            <button type="button" className={chip} onClick={() => void run(() => react("COMMENT", comment.id, "LIKE"))}>
              <ThumbsUp className="h-3.5 w-3.5" aria-hidden />
              Like{comment.likeCount > 0 ? ` ${comment.likeCount}` : ""}
            </button>
            {canAccept && !comment.accepted ? (
              <button
                type="button"
                className={cn(chip, "hover:border-emerald-400 hover:text-emerald-700")}
                onClick={() => void run(() => acceptAnswer(opened.id, comment.id), "Marked as the accepted answer.")}
              >
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden />
                Accept
              </button>
            ) : null}
            {!nested ? (
              <button
                type="button"
                className={chip}
                onClick={() => {
                  setReplyTo(comment);
                  replyRef.current?.focus();
                  replyRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
                }}
              >
                <Reply className="h-3.5 w-3.5" aria-hidden />
                Reply
              </button>
            ) : null}
            <button
              type="button"
              className={cn(chip, "hover:border-rose-300 hover:text-rose-700")}
              onClick={() => {
                setReportTarget({ type: "COMMENT", id: comment.id, label: "this reply" });
                setReportReason("");
              }}
            >
              <Flag className="h-3.5 w-3.5" aria-hidden />
              Report
            </button>
          </div>
        </div>
      </div>
      {repliesTo(comment.id).length > 0 ? <ul className="mt-3 space-y-3">{repliesTo(comment.id).map((child) => commentBlock(child, true))}</ul> : null}
    </li>
  );

  return (
    <article className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center gap-2">
        <BackLink to="/forum" label="Back to forum" />
        {thread.resourceId ? <BackLink to={`${libraryBase(user.role)}/${thread.resourceId}`} label="Back to the reading" /> : null}
      </div>

      <section className="rounded-3xl border bg-card p-6 shadow-card sm:p-8">
        <div className="flex items-start gap-4">
          <Avatar name={thread.authorName} className="h-11 w-11 text-sm" />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <span className="font-semibold text-foreground/80">{thread.authorName}</span>
              <span>·</span>
              <span>{timeAgo(thread.createdAt)}</span>
              <span className="rounded-full bg-secondary px-2 py-0.5 font-medium text-secondary-foreground">
                {thread.category ? CATEGORY_LABELS[thread.category] : "Resource doubt"}
              </span>
              <StatusPill post={thread} />
              {thread.highlighted ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 font-semibold text-amber-800">
                  <Sparkles className="h-3 w-3" aria-hidden />
                  Highlighted
                </span>
              ) : null}
            </div>
            <h1 className="mt-2 text-3xl sm:text-4xl">{thread.title}</h1>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button type="button" variant="ghost" size="icon" aria-label="More actions">
                <MoreHorizontal className="h-5 w-5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem
                onSelect={() => {
                  setReportTarget({ type: "POST", id: thread.id, label: "this question" });
                  setReportReason("");
                }}
              >
                <Flag aria-hidden />
                Report
              </DropdownMenuItem>
              <DropdownMenuItem
                onSelect={() => {
                  setReportTarget({ type: "USER", id: thread.authorId, label: thread.authorName });
                  setReportReason("");
                }}
              >
                <UserX aria-hidden />
                Report author
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        <div className="mt-5 space-y-4">
          <MarkdownBody source={thread.body} />
          {thread.codeSnippet ? (
            <div className="overflow-hidden rounded-2xl border border-white/10 bg-[hsl(var(--ink-deep))]">
              <div className="flex items-center gap-1.5 border-b border-white/10 px-4 py-2">
                <span className="h-2.5 w-2.5 rounded-full bg-rose-400/80" />
                <span className="h-2.5 w-2.5 rounded-full bg-amber-300/80" />
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/80" />
                <span className="ml-2 font-mono text-[11px] text-white/45">snippet</span>
              </div>
              <pre className="overflow-x-auto whitespace-pre-wrap p-4 font-mono text-[13px] leading-6 text-emerald-200">{thread.codeSnippet}</pre>
            </div>
          ) : null}
        </div>

        <div className="mt-5 flex flex-wrap gap-2 border-t pt-4">
          <button type="button" className={chip} onClick={() => void run(() => react("POST", thread.id, "HELPFUL"))}>
            <Lightbulb className="h-3.5 w-3.5" aria-hidden />
            Helpful{thread.helpfulCount > 0 ? ` ${thread.helpfulCount}` : ""}
          </button>
          <button type="button" className={chip} onClick={() => void run(() => react("POST", thread.id, "LIKE"))}>
            <ThumbsUp className="h-3.5 w-3.5" aria-hidden />
            Like{thread.likeCount > 0 ? ` ${thread.likeCount}` : ""}
          </button>
          {moderate ? (
            <>
              <button
                type="button"
                className={chip}
                onClick={() => void run(() => resolveThread(thread.id), "Marked as resolved.")}
                disabled={thread.status === "RESOLVED"}
              >
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden />
                {thread.status === "RESOLVED" ? "Resolved" : "Mark resolved"}
              </button>
              <button
                type="button"
                className={chip}
                aria-pressed={thread.highlighted}
                onClick={() => void run(() => highlightThread(thread.id))}
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden />
                {thread.highlighted ? "Highlighted" : "Highlight"}
              </button>
              <button type="button" className={cn(chip, "hover:border-rose-300 hover:text-rose-700")} onClick={() => setEscalating(true)}>
                <ShieldAlert className="h-3.5 w-3.5" aria-hidden />
                Escalate
              </button>
            </>
          ) : null}
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-2xl">
          Replies <span className="font-sans text-base font-medium text-muted-foreground">({opened.comments.length})</span>
        </h2>
        {topLevel.length === 0 ? (
          <p className="rounded-2xl border border-dashed px-4 py-6 text-center text-sm text-muted-foreground">
            No replies yet. Be the first to help.
          </p>
        ) : null}
        <ul className="space-y-4">{topLevel.map((comment) => commentBlock(comment, false))}</ul>

        <form
          className="sticky bottom-4 rounded-2xl border bg-card/95 p-4 shadow-[0_20px_50px_-25px_hsl(var(--ink)/0.5)] backdrop-blur"
          onSubmit={(event) => {
            event.preventDefault();
            const parent = replyTo?.id ?? null;
            setPosting(true);
            void run(async () => {
              await createComment(thread.id, reply, parent);
              setReply("");
              setReplyTo(null);
            }, "Reply posted.").finally(() => setPosting(false));
          }}
        >
          {replyTo ? (
            <div className="mb-2 flex items-center gap-2 text-xs">
              <span className="rounded-full bg-primary/10 px-2.5 py-1 font-semibold text-primary">Replying to {replyTo.authorName}</span>
              <button type="button" className="inline-flex items-center gap-1 text-muted-foreground hover:text-foreground" onClick={() => setReplyTo(null)}>
                <X className="h-3 w-3" aria-hidden />
                Reply to the post
              </button>
            </div>
          ) : null}
          <div className="flex items-start gap-3">
            <Avatar name={user.name} className="mt-1 hidden sm:grid" />
            <label className="flex-1 text-sm">
              <span className="sr-only">{replyTo ? "Reply one level down" : "Reply"}</span>
              <textarea
                ref={replyRef}
                className={cn(areaClass, "min-h-20")}
                value={reply}
                placeholder="Share what worked for you, or ask a follow-up…"
                onChange={(event) => setReply(event.target.value)}
                required
              />
            </label>
          </div>
          <div className="mt-2 flex justify-end">
            <Button type="submit" disabled={posting || !reply.trim()}>
              Post reply
            </Button>
          </div>
        </form>
      </section>

      <Dialog open={Boolean(reportTarget)} onOpenChange={(value) => (!value ? setReportTarget(null) : undefined)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Report {reportTarget?.label}</DialogTitle>
            <p className="text-sm text-muted-foreground">An administrator reviews every report.</p>
          </DialogHeader>
          <form
            className="space-y-4"
            onSubmit={(event: FormEvent) => {
              event.preventDefault();
              const target = reportTarget;
              if (!target) return;
              void run(async () => {
                await reportContent(target.type, target.id, reportReason);
                setReportTarget(null);
                setReportReason("");
              }, "The report was filed.");
            }}
          >
            <label className="block space-y-1.5 text-sm font-medium">
              Why are you reporting this?
              <textarea className={areaClass} value={reportReason} onChange={(event) => setReportReason(event.target.value)} required />
            </label>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="ghost" onClick={() => setReportTarget(null)}>
                Cancel
              </Button>
              <Button type="submit" variant="destructive">
                File report
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={escalating} onOpenChange={setEscalating}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Escalate this thread</DialogTitle>
            <p className="text-sm text-muted-foreground">An administrator will pick it up from the moderation queue.</p>
          </DialogHeader>
          <form
            className="space-y-4"
            onSubmit={(event) => {
              event.preventDefault();
              void run(async () => {
                await escalateThread(thread.id, reason);
                setReason("");
                setEscalating(false);
              }, "The escalation was filed for an administrator.");
            }}
          >
            <label className="block space-y-1.5 text-sm font-medium">
              Escalate to an administrator
              <textarea className={areaClass} value={reason} onChange={(event) => setReason(event.target.value)} required />
            </label>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="ghost" onClick={() => setEscalating(false)}>
                Cancel
              </Button>
              <Button type="submit">Send escalation</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </article>
  );
}
