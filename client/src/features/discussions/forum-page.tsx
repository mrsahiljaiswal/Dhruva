import type { DiscussionCategory, DiscussionFilter, DiscussionPost } from "@dhruva/shared";
import { DISCUSSION_CATEGORIES } from "@dhruva/shared";
import { Code2, MessageSquare, PenSquare, Search, Sparkles } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { CircuitLines } from "@/components/art/code-art";
import { EmptyState } from "@/components/states/empty-state";
import { ErrorState } from "@/components/states/error-state";
import { Spinner } from "@/components/states/spinner";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { heroButton } from "@/components/ui/page-hero";
import { toast } from "@/components/ui/toast";
import { timeAgo } from "@/lib/time";
import { cn } from "@/lib/utils";
import { NativeSelect } from "@/components/ui/native-select";
import { ApiError, createForumPost, listForumPosts } from "./api";
import { CATEGORY_LABELS, areaClass, codeAreaClass, fieldClass } from "./labels";
import { useLiveRefresh } from "@/lib/live";

const FILTERS: { id: "" | Extract<DiscussionFilter, "UNANSWERED" | "RESOLVED">; label: string }[] = [
  { id: "", label: "All" },
  { id: "UNANSWERED", label: "Unanswered" },
  { id: "RESOLVED", label: "Resolved" },
];

export function StatusPill({ post }: { post: Pick<DiscussionPost, "status" | "acceptedCommentId"> }) {
  if (post.status === "RESOLVED") {
    return <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">Resolved</span>;
  }
  if (post.acceptedCommentId) {
    return <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary">Answered</span>;
  }
  return <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-800">Unanswered</span>;
}

export function PostCard({ post, fresh }: { post: DiscussionPost; fresh?: boolean }) {
  return (
    <li
      className={cn(
        "animate-rise rounded-2xl border bg-card p-5 shadow-card transition-all hover:-translate-y-0.5 hover:border-primary/30",
        fresh && "ring-2 ring-primary/50",
      )}
    >
      <div className="flex gap-4">
        <Avatar name={post.authorName} className="h-10 w-10" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <span className="font-semibold text-foreground/80">{post.authorName}</span>
            <span>·</span>
            <span>{timeAgo(post.createdAt)}</span>
            {post.category ? (
              <span className="rounded-full bg-secondary px-2 py-0.5 font-medium text-secondary-foreground">{CATEGORY_LABELS[post.category]}</span>
            ) : null}
            {post.highlighted ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 font-semibold text-amber-800">
                <Sparkles className="h-3 w-3" aria-hidden />
                Highlighted
              </span>
            ) : null}
          </div>
          <Link to={`/forum/${post.id}`} className="mt-1.5 block font-serif text-lg font-semibold leading-snug hover:text-primary">
            {post.title}
          </Link>
          <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{post.body}</p>
          <div className="mt-3 flex flex-wrap items-center gap-3 text-xs">
            <StatusPill post={post} />
            <span className="inline-flex items-center gap-1 text-muted-foreground">
              <MessageSquare className="h-3.5 w-3.5" aria-hidden />
              {post.replyCount} {post.replyCount === 1 ? "reply" : "replies"}
            </span>
            {post.codeSnippet ? (
              <span className="inline-flex items-center gap-1 font-mono text-muted-foreground">
                <Code2 className="h-3.5 w-3.5" aria-hidden />
                has code
              </span>
            ) : null}
          </div>
        </div>
      </div>
    </li>
  );
}

export function ForumPage() {
  const [posts, setPosts] = useState<DiscussionPost[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [category, setCategory] = useState<DiscussionCategory | "">("");
  const [status, setStatus] = useState<"" | "UNANSWERED" | "RESOLVED">("");
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [composing, setComposing] = useState(false);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [postCategory, setPostCategory] = useState<DiscussionCategory>("GENERAL");
  const [code, setCode] = useState("");
  const [saving, setSaving] = useState(false);
  const [freshId, setFreshId] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  useLiveRefresh(() => setRefreshKey((key) => key + 1));

  useEffect(() => {
    const controller = new AbortController();
    setError(null);
    void listForumPosts({
      q: query || undefined,
      category: category || undefined,
      status: status || undefined,
    })
      .then((result) => {
        if (!controller.signal.aborted) {
          setPosts(result.data);
        }
      })
      .catch((caught: unknown) => {
        if (!controller.signal.aborted) {
          setError(caught instanceof ApiError ? caught.message : "The forum could not be loaded.");
        }
      });
    return () => controller.abort();
  }, [category, query, status, refreshKey]);

  async function publish(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const created = await createForumPost({
        title,
        body,
        category: postCategory,
        codeSnippet: code.trim() ? code : null,
      });
      setTitle("");
      setBody("");
      setCode("");
      setComposing(false);
      setFreshId(created.id);
      setStatus("");
      setPosts((rows) => [created, ...(rows ?? []).filter((row) => row.id !== created.id)]);
      toast.success("Your question is live on the forum.");
    } catch (caught: unknown) {
      toast.error(caught instanceof ApiError ? caught.message : "The post could not be published.");
    } finally {
      setSaving(false);
    }
  }

  if (error && !posts) {
    return <ErrorState title="The forum could not be opened" description={error} />;
  }
  if (!posts) {
    return <Spinner />;
  }

  return (
    <section className="mx-auto max-w-3xl space-y-6">
      <header className="bg-grid-dark relative overflow-hidden rounded-3xl bg-[hsl(var(--ink))] px-6 py-7 text-white shadow-card sm:px-8">
        <CircuitLines className="pointer-events-none absolute -right-10 -top-6 w-80 text-[hsl(var(--glow)/0.15)]" />
        <div className="relative flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-mono text-xs text-emerald-300">$ git push origin question</p>
            <h1 className="mt-2 text-4xl">Forum</h1>
            <p className="mt-2 max-w-md text-sm text-white/75">
              Ask anything, help someone else, and learn out loud. Every good engineer asks questions.
            </p>
          </div>
          <Button type="button" className={heroButton} onClick={() => setComposing(true)}>
            <PenSquare className="h-4 w-4" aria-hidden />
            Ask a question
          </Button>
        </div>
      </header>

      <div className="space-y-3 rounded-2xl border bg-card p-4 shadow-card">
        <form
          className="relative"
          onSubmit={(event) => {
            event.preventDefault();
            setQuery(search.trim());
          }}
        >
          <label htmlFor="forum-search" className="sr-only">
            Search
          </label>
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <Input
            id="forum-search"
            className="pl-10 pr-24"
            placeholder="Search questions, e.g. recursion"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <Button type="submit" size="sm" className="absolute right-1.5 top-1/2 -translate-y-1/2">
            Search
          </Button>
        </form>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5" aria-label="Filter by category">
            {[{ id: "" as const, label: "All topics" }, ...DISCUSSION_CATEGORIES.map((id) => ({ id, label: CATEGORY_LABELS[id] }))].map((item) => (
              <button
                key={item.id || "all"}
                type="button"
                aria-pressed={category === item.id}
                onClick={() => setCategory(item.id)}
                className={cn(
                  "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                  category === item.id ? "border-primary bg-primary text-primary-foreground" : "bg-background text-muted-foreground hover:border-primary/40 hover:text-primary",
                )}
              >
                {item.label}
              </button>
            ))}
          </div>
          <div className="inline-flex rounded-full border bg-background p-1" role="tablist" aria-label="Thread status">
            {FILTERS.map((filter) => (
              <button
                key={filter.label}
                type="button"
                role="tab"
                aria-selected={status === filter.id}
                className={cn(
                  "rounded-full px-3.5 py-1 text-xs font-semibold transition-colors",
                  status === filter.id ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground",
                )}
                onClick={() => setStatus(filter.id)}
              >
                {filter.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {error ? (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      ) : null}

      {posts.length === 0 ? (
        <EmptyState title="No posts match" description="Be the first to ask. Someone else is probably wondering the same thing." />
      ) : (
        <ul className="space-y-3">
          {posts.map((post) => (
            <PostCard key={post.id} post={post} fresh={post.id === freshId} />
          ))}
        </ul>
      )}

      <Dialog open={composing} onOpenChange={setComposing}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <p className="font-mono text-xs text-primary">{"new Question()"}</p>
            <DialogTitle>Ask the community</DialogTitle>
            <p className="text-sm text-muted-foreground">A clear title and a small code sample get the fastest answers.</p>
          </DialogHeader>
          <form className="space-y-4" onSubmit={(event) => void publish(event)}>
            <label className="block space-y-1.5 text-sm font-medium">
              Title
              <Input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Why does my loop never stop?" required />
            </label>
            <label className="block space-y-1.5 text-sm font-medium">
              Category
              <NativeSelect
                className={fieldClass}
                aria-label="Post category"
                value={postCategory}
                onChange={(event) => setPostCategory(event.target.value as DiscussionCategory)}
              >
                {DISCUSSION_CATEGORIES.map((item) => (
                  <option key={item} value={item}>
                    {CATEGORY_LABELS[item]}
                  </option>
                ))}
              </NativeSelect>
            </label>
            <label className="block space-y-1.5 text-sm font-medium">
              Question
              <textarea
                className={areaClass}
                value={body}
                onChange={(event) => setBody(event.target.value)}
                placeholder="What did you try, and what happened?"
                required
              />
            </label>
            <label className="block space-y-1.5 text-sm font-medium">
              Code snippet
              <textarea
                className={codeAreaClass}
                value={code}
                onChange={(event) => setCode(event.target.value)}
                placeholder="// optional: paste the smallest code that shows the problem"
                spellCheck={false}
              />
            </label>
            <div className="flex justify-end gap-2 pt-1">
              <Button type="button" variant="ghost" onClick={() => setComposing(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? "Posting…" : "Post to the forum"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </section>
  );
}
