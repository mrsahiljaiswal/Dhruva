import { useState, type ReactNode } from "react";
import { SiteLogo } from "@/components/site-logo";
import { StatusControl } from "@/components/status-control";
import type { Difficulty, ProgressStatus, ResourceKind } from "@/domain";

const kindLabel: Record<ResourceKind, string> = {
  video: "Video",
  article: "Article",
  question: "Question",
};

function youtubeId(url: string): string | null {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.replace(/^www\./, "");
    if (host === "youtu.be") return parsed.pathname.split("/").filter(Boolean)[0] ?? null;
    if (host.endsWith("youtube.com")) {
      const watch = parsed.searchParams.get("v");
      if (watch) return watch;
      const parts = parsed.pathname.split("/").filter(Boolean);
      if (parts[0] === "embed" || parts[0] === "shorts" || parts[0] === "live") return parts[1] ?? null;
    }
  } catch {
    return null;
  }
  return null;
}

function playlistId(url: string): string | null {
  try {
    return new URL(url).searchParams.get("list");
  } catch {
    return null;
  }
}

function isPlaylist(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.pathname.includes("/playlist") || (parsed.searchParams.has("list") && !youtubeId(url));
  } catch {
    return false;
  }
}

function Thumb({ id }: { id: string | null }) {
  const [quality, setQuality] = useState<"hqdefault" | "mqdefault">("hqdefault");
  return (
    <span className="relative block h-16 w-28 overflow-hidden rounded-md bg-black">
      {id ? (
        <img
          src={`https://i.ytimg.com/vi/${id}/${quality}.jpg`}
          alt=""
          className="h-full w-full object-cover"
          onError={() => setQuality("mqdefault")}
        />
      ) : (
        <span className="absolute inset-0 bg-gradient-to-br from-[#3b0d16] to-black" />
      )}
      <span className="absolute inset-0 grid place-items-center">
        <span className="grid h-7 w-7 place-items-center rounded-full bg-white text-black shadow">
          <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 fill-current" aria-hidden>
            <path d="M8 5.5v13l11-6.5-11-6.5z" />
          </svg>
        </span>
      </span>
    </span>
  );
}

export function LinkPreview({
  title,
  url,
  source,
  kind,
  minutes,
  difficulty,
  status,
  pending = false,
  onStatus,
}: {
  title: string;
  url: string;
  source: string;
  kind: ResourceKind;
  featured?: boolean;
  minutes?: number | null;
  difficulty?: Difficulty | null;
  status: ProgressStatus;
  pending?: boolean;
  onStatus?: (status: ProgressStatus) => void;
}) {
  const video = youtubeId(url);
  const playlist = kind === "video" && isPlaylist(url);
  const list = playlistId(url);
  const canPlay = kind === "video" && (Boolean(video) || Boolean(list));
  const [playing, setPlaying] = useState(false);
  const embed = video
    ? `https://www.youtube-nocookie.com/embed/${video}?autoplay=1`
    : list
      ? `https://www.youtube-nocookie.com/embed/videoseries?list=${encodeURIComponent(list)}&autoplay=1`
      : null;

  return (
    <article className="overflow-hidden rounded-lg border border-border bg-panel">
      {playing && embed ? (
        <div className="aspect-video w-full bg-black">
          <iframe
            className="h-full w-full"
            src={embed}
            title={title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
          />
        </div>
      ) : null}
      <div className="flex items-start gap-3 p-3">
        {playing ? null : canPlay ? (
          <button type="button" className="shrink-0" aria-label={`Play ${title}`} onClick={() => setPlaying(true)}>
            <Thumb id={video} />
          </button>
        ) : (
          <a href={url} target="_blank" rel="noreferrer" className="grid h-14 w-14 shrink-0 place-items-center rounded-md border border-border bg-background">
            <SiteLogo source={source} url={url} className="h-8 w-8" />
          </a>
        )}
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.14em] text-primary">
            <SiteLogo source={source} url={url} className="h-4 w-4" />
            <span className="truncate">
              {kindLabel[kind]} · {source}
              {playlist ? " · playlist" : ""}
            </span>
          </p>
          {url ? (
            <a href={url} target="_blank" rel="noreferrer" className="mt-1 block font-semibold leading-snug tracking-tight hover:text-primary">
              <span className="line-clamp-2">{title}</span>
            </a>
          ) : (
            <p className="mt-1 line-clamp-2 font-semibold leading-snug tracking-tight">{title}</p>
          )}
          {minutes || difficulty ? (
            <p className="mt-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
              {minutes ? <span>{minutes} min</span> : null}
              {minutes && difficulty ? " · " : null}
              {difficulty ? <span>{difficulty}</span> : null}
            </p>
          ) : null}
        </div>
      </div>
      {onStatus ? (
        <div className="border-t border-border px-3 py-2">
          <StatusControl value={status} label={title} pending={pending} onChange={onStatus} />
        </div>
      ) : null}
    </article>
  );
}

export function ResourceLine({
  title,
  url,
  source,
  kind,
  minutes,
  difficulty,
  trailing,
}: {
  title: string;
  url: string;
  source: string;
  kind: ResourceKind;
  minutes?: number | null;
  difficulty?: Difficulty | null;
  trailing?: ReactNode;
}) {
  return (
    <div className="flex min-w-0 flex-1 items-center gap-3">
      <SiteLogo source={source} url={url} className="h-8 w-8" />
      <span className="min-w-0 flex-1">
        <span className="block truncate font-mono text-[11px] uppercase tracking-[0.12em] text-primary">
          {kindLabel[kind]} · {source}
          {minutes ? ` · ${minutes}m` : ""}
          {difficulty ? ` · ${difficulty}` : ""}
        </span>
        {url ? (
          <a href={url} target="_blank" rel="noreferrer" className="block truncate font-semibold hover:text-primary">
            {title}
          </a>
        ) : (
          <span className="block truncate font-semibold">{title}</span>
        )}
      </span>
      {trailing}
    </div>
  );
}
