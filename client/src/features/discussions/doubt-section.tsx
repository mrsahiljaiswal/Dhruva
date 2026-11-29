import type { DiscussionPost } from "@dhruva/shared";
import { HelpCircle } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "@/components/ui/toast";
import { ApiError, createDoubt, listResourcePosts } from "./api";
import { PostCard } from "./forum-page";
import { areaClass, codeAreaClass } from "./labels";
import { useLiveRefresh } from "@/lib/live";

export function DoubtSection({ resourceId }: { resourceId: string }) {
  const [posts, setPosts] = useState<DiscussionPost[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [code, setCode] = useState("");
  const [saving, setSaving] = useState(false);
  const [freshId, setFreshId] = useState<string | null>(null);

  useLiveRefresh(() => {
    void listResourcePosts(resourceId).then(setPosts).catch(() => undefined);
  });

  useEffect(() => {
    setPosts(null);
    setError(null);
    void listResourcePosts(resourceId)
      .then(setPosts)
      .catch((caught: unknown) => {
        setError(caught instanceof ApiError ? caught.message : "The doubts could not be loaded.");
      });
  }, [resourceId]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    try {
      const created = await createDoubt(resourceId, { title, body, codeSnippet: code.trim() ? code : null });
      setTitle("");
      setBody("");
      setCode("");
      setOpen(false);
      setFreshId(created.id);
      setPosts((rows) => [created, ...(rows ?? []).filter((row) => row.id !== created.id)]);
      toast.success("Doubt posted. Your mentor will see it.");
    } catch (caught: unknown) {
      toast.error(caught instanceof ApiError ? caught.message : "The doubt could not be posted.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="space-y-4 rounded-3xl border bg-card/60 p-5 shadow-card sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-primary/10 text-primary">
            <HelpCircle className="h-5 w-5" aria-hidden />
          </span>
          <div>
            <h2 className="text-2xl">Doubts</h2>
            <p className="text-sm text-muted-foreground">Stuck on this reading? Ask here. Code stays as plain text.</p>
          </div>
        </div>
        {!open ? (
          <Button type="button" onClick={() => setOpen(true)}>
            Ask a doubt
          </Button>
        ) : null}
      </div>

      {error ? (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      ) : null}

      {open ? (
        <form className="animate-rise space-y-3 rounded-2xl border bg-background p-4" onSubmit={(event) => void submit(event)}>
          <label className="block space-y-1.5 text-sm font-medium">
            Title
            <Input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="What is confusing you?" required />
          </label>
          <label className="block space-y-1.5 text-sm font-medium">
            Question
            <textarea className={areaClass} value={body} onChange={(event) => setBody(event.target.value)} required />
          </label>
          <label className="block space-y-1.5 text-sm font-medium">
            Code snippet
            <textarea
              className={codeAreaClass}
              value={code}
              onChange={(event) => setCode(event.target.value)}
              placeholder="// optional"
              spellCheck={false}
            />
          </label>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Posting…" : "Post doubt"}
            </Button>
          </div>
        </form>
      ) : null}

      {posts === null ? null : posts.length === 0 ? (
        <p className="rounded-2xl border border-dashed px-4 py-6 text-center text-sm text-muted-foreground">No doubts on this reading yet.</p>
      ) : (
        <ul className="space-y-3">
          {posts.map((post) => (
            <PostCard key={post.id} post={post} fresh={post.id === freshId} />
          ))}
        </ul>
      )}
    </section>
  );
}
