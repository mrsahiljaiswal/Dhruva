import { parseResourceLink, type Difficulty, type ResourceLink } from "@dhruva/shared";
import { ArrowUpRight, Globe, Play } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";

const LEETCODE_LEVEL: Record<Difficulty, { label: string; className: string }> = {
  BEGINNER: { label: "Easy", className: "bg-emerald-400/15 text-emerald-300 ring-emerald-400/30" },
  INTERMEDIATE: { label: "Medium", className: "bg-amber-400/15 text-amber-300 ring-amber-400/30" },
  ADVANCED: { label: "Hard", className: "bg-rose-400/15 text-rose-300 ring-rose-400/30" },
};

export function linkOf(externalLink: string | null): ResourceLink | null {
  return externalLink ? parseResourceLink(externalLink) : null;
}

export function youtubeThumbnail(videoId: string, quality: "hqdefault" | "maxresdefault" = "hqdefault"): string {
  return `https://i.ytimg.com/vi/${videoId}/${quality}.jpg`;
}

function faviconUrl(host: string): string {
  return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(host)}&sz=64`;
}

function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

function PlayBadge({ size = "md" }: { size?: "md" | "lg" }) {
  return (
    <span
      className={cn(
        "grid place-items-center rounded-2xl bg-[#ff0033] text-white shadow-[0_10px_30px_-8px_rgba(255,0,51,0.7)] transition-transform duration-300 group-hover:scale-110",
        size === "lg" ? "h-16 w-24" : "h-11 w-16",
      )}
    >
      <Play className={cn("fill-current", size === "lg" ? "h-7 w-7" : "h-5 w-5")} aria-hidden />
    </span>
  );
}

function LeetCodeMark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full bg-[#ffa116]/15 px-2.5 py-1 font-mono text-[11px] font-semibold text-[#ffa116] ring-1 ring-[#ffa116]/30",
        className,
      )}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-[#ffa116]" aria-hidden />
      LeetCode
    </span>
  );
}

function LevelPill({ difficulty }: { difficulty: Difficulty }) {
  const level = LEETCODE_LEVEL[difficulty];
  return (
    <span className={cn("rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1", level.className)}>{level.label}</span>
  );
}

function SiteIcon({ host, className }: { host: string; className?: string }) {
  const [failed, setFailed] = useState(false);
  return (
    <span className={cn("grid shrink-0 place-items-center overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-black/5", className)}>
      {failed ? (
        <Globe className="h-1/2 w-1/2 text-slate-500" aria-hidden />
      ) : (
        <img src={faviconUrl(host)} alt="" className="h-3/5 w-3/5 object-contain" onError={() => setFailed(true)} />
      )}
    </span>
  );
}

export function ResourceMedia({ link, difficulty, minutes }: { link: ResourceLink; difficulty: Difficulty; minutes: number }) {
  if (link.kind === "YOUTUBE") {
    return (
      <div className="relative aspect-video overflow-hidden bg-black">
        <img
          src={youtubeThumbnail(link.videoId)}
          alt=""
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
        <div className="absolute inset-0 grid place-items-center">
          <PlayBadge />
        </div>
        <span className="absolute bottom-3 right-3 rounded-md bg-black/75 px-1.5 py-0.5 font-mono text-[11px] font-medium text-white">
          {minutes} min
        </span>
        <span className="absolute left-3 top-3 rounded-full bg-black/60 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur">
          YouTube
        </span>
      </div>
    );
  }
  if (link.kind === "LEETCODE") {
    return (
      <div className="bg-grid-dark relative overflow-hidden bg-[#141414] px-5 py-5 text-white">
        <div className="pointer-events-none absolute -right-10 -top-12 h-40 w-40 rounded-full bg-[#ffa116]/20 blur-3xl" />
        <div className="relative flex items-center justify-between gap-3">
          <LeetCodeMark />
          <LevelPill difficulty={difficulty} />
        </div>
        <p className="relative mt-5 truncate font-mono text-xs text-white/50">
          <span className="text-[#ffa116]">$</span> solve /problems/{link.slug}
        </p>
      </div>
    );
  }
  return (
    <div className="relative flex items-center gap-3 overflow-hidden border-b bg-gradient-to-br from-secondary via-card to-accent px-5 py-4">
      <SiteIcon host={link.host} className="h-10 w-10" />
      <div className="min-w-0">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Article</p>
        <p className="truncate text-sm font-medium">{link.host}</p>
      </div>
      <ArrowUpRight className="ml-auto h-4 w-4 text-muted-foreground transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden />
    </div>
  );
}

function YouTubePlayer({ videoId, title }: { videoId: string; title: string }) {
  const [playing, setPlaying] = useState(false);
  const [poster, setPoster] = useState(youtubeThumbnail(videoId, "maxresdefault"));
  if (playing) {
    return (
      <iframe
        className="aspect-video w-full"
        src={`https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&rel=0&modestbranding=1`}
        title={title}
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
        referrerPolicy="strict-origin-when-cross-origin"
        allowFullScreen
      />
    );
  }
  return (
    <button
      type="button"
      className="group relative block aspect-video w-full overflow-hidden bg-black"
      aria-label={`Play ${title}`}
      onClick={() => setPlaying(true)}
    >
      <img
        src={poster}
        alt=""
        className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
        onError={() => setPoster(youtubeThumbnail(videoId))}
      />
      <span className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/20" />
      <span className="absolute inset-0 grid place-items-center">
        <PlayBadge size="lg" />
      </span>
    </button>
  );
}

export function LinkShowcase({
  link,
  title,
  difficulty,
  tags,
}: {
  link: ResourceLink;
  title: string;
  difficulty: Difficulty;
  tags: string[];
}) {
  if (link.kind === "YOUTUBE") {
    return (
      <section className="overflow-hidden rounded-3xl border bg-card shadow-card">
        <YouTubePlayer videoId={link.videoId} title={title} />
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <span className="grid h-6 w-8 place-items-center rounded-md bg-[#ff0033] text-white">
              <Play className="h-3 w-3 fill-current" aria-hidden />
            </span>
            YouTube video
          </div>
          <a
            href={link.url}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
          >
            Watch on YouTube
            <ArrowUpRight className="h-4 w-4" aria-hidden />
          </a>
        </div>
      </section>
    );
  }
  if (link.kind === "LEETCODE") {
    return (
      <section className="bg-grid-dark relative overflow-hidden rounded-3xl bg-[#141414] p-6 text-white shadow-card sm:p-8">
        <div className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-[#ffa116]/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-10 h-48 w-48 rounded-full bg-[hsl(var(--glow)/0.12)] blur-3xl" />
        <div className="relative space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            <LeetCodeMark />
            <LevelPill difficulty={difficulty} />
          </div>
          <div>
            <p className="font-mono text-xs text-white/45">leetcode.com/problems/{link.slug}</p>
            <h2 className="mt-2 text-2xl font-semibold sm:text-3xl">{title}</h2>
          </div>
          {tags.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {tags.map((tag) => (
                <span key={tag} className="rounded-md bg-white/[0.07] px-2 py-1 text-xs text-white/70 ring-1 ring-white/10">
                  {tag}
                </span>
              ))}
            </div>
          ) : null}
          <a
            href={link.url}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-xl bg-[#ffa116] px-5 py-3 text-sm font-bold text-black shadow-[0_12px_30px_-10px_rgba(255,161,22,0.8)] transition hover:-translate-y-0.5 hover:bg-[#ffb340]"
          >
            Solve on LeetCode
            <ArrowUpRight className="h-4 w-4" aria-hidden />
          </a>
        </div>
      </section>
    );
  }
  return (
    <a
      href={link.url}
      target="_blank"
      rel="noreferrer"
      className="group flex items-center gap-4 rounded-3xl border bg-gradient-to-br from-secondary via-card to-accent p-5 shadow-card transition hover:-translate-y-0.5 sm:p-6"
    >
      <SiteIcon host={link.host} className="h-14 w-14" />
      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Read the article</p>
        <p className="mt-1 truncate text-lg font-semibold">{title}</p>
        <p className="truncate font-mono text-xs text-muted-foreground">{hostOf(link.url)}</p>
      </div>
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5">
        <ArrowUpRight className="h-5 w-5" aria-hidden />
      </span>
    </a>
  );
}
