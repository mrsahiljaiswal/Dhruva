import { useState } from "react";
import { sourceHost } from "@/lib/sites";
import { cn } from "@/lib/cn";

export function SiteLogo({
  source,
  url,
  className,
}: {
  source?: string;
  url?: string;
  className?: string;
}) {
  const host = sourceHost(source, url);
  const [failed, setFailed] = useState(false);
  const letter = (source || host).slice(0, 1).toUpperCase();

  return (
    <span className={cn("grid shrink-0 place-items-center overflow-hidden rounded-md bg-white ring-1 ring-black/10", className)} title={source || host}>
      {failed ? (
        <span className="text-[10px] font-bold text-slate-600">{letter}</span>
      ) : (
        <img
          src={`https://www.google.com/s2/favicons?domain=${encodeURIComponent(host)}&sz=64`}
          alt=""
          className="h-[70%] w-[70%] object-contain"
          onError={() => setFailed(true)}
        />
      )}
    </span>
  );
}
