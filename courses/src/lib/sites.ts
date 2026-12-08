import type { ResourceKind } from "@/domain";

const sourceHosts: Record<string, string> = {
  YouTube: "youtube.com",
  LeetCode: "leetcode.com",
  GeeksforGeeks: "geeksforgeeks.org",
  HackerRank: "hackerrank.com",
  Striver: "takeuforward.org",
  GitHub: "github.com",
  Build: "github.com",
};

export function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

export function sourceHost(source: string | undefined, url?: string): string {
  if (url) {
    const host = hostOf(url);
    if (host) return host;
  }
  if (source && sourceHosts[source]) return sourceHosts[source];
  return "example.com";
}

export function inferLink(raw: string): { source: string; kind: ResourceKind | null; host: string } | null {
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    return null;
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return null;
  const host = url.hostname.replace(/^www\./, "");
  const path = url.pathname.toLowerCase();

  if (host === "youtu.be" || host.endsWith("youtube.com") || host.endsWith("youtube-nocookie.com")) {
    return { source: "YouTube", kind: "video", host };
  }
  if (host.endsWith("leetcode.com")) {
    return { source: "LeetCode", kind: path.includes("/discuss/") ? "article" : "question", host };
  }
  if (host.endsWith("hackerrank.com")) {
    return { source: "HackerRank", kind: "question", host };
  }
  if (host.endsWith("geeksforgeeks.org")) {
    const question = path.includes("/problems/") || path.includes("/practice") || host.startsWith("practice.");
    return { source: "GeeksforGeeks", kind: question ? "question" : "article", host };
  }
  if (host.endsWith("takeuforward.org")) {
    return { source: "Striver", kind: null, host };
  }
  if (host.endsWith("github.com")) {
    return { source: "GitHub", kind: "article", host };
  }
  const label = host.split(".")[0] ?? host;
  const source = label ? label.charAt(0).toUpperCase() + label.slice(1) : host;
  return { source, kind: null, host };
}
