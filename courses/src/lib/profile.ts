import type { ProfileDraft } from "@/domain";

function cleanLink(value: string, host: string, label: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  let url: URL;
  try {
    url = new URL(trimmed);
  } catch {
    throw new Error(`Enter a full ${label} link, including https://`);
  }
  if (url.protocol !== "https:") throw new Error(`${label} links need to start with https://`);
  const name = url.hostname.replace(/^www\./, "");
  if (name !== host && !name.endsWith(`.${host}`)) throw new Error(`That does not look like a ${label} link.`);
  if (url.toString().length > 500) throw new Error("That link is too long.");
  return url.toString();
}

export function parseProfile(input: {
  fullName: string;
  birthday: string;
  linkedinUrl: string;
  leetcodeUrl: string;
  gfgUrl: string;
  hackerrankUrl: string;
  avatarUrl: string | null;
}): ProfileDraft {
  const fullName = input.fullName.trim();
  if (fullName.length < 1 || fullName.length > 80) throw new Error("Enter a name up to 80 characters.");

  let birthday: string | null = null;
  if (input.birthday.trim()) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(input.birthday)) throw new Error("Enter a real birthday.");
    const year = Number(input.birthday.slice(0, 4));
    const today = new Date().toISOString().slice(0, 10);
    if (Number.isNaN(Date.parse(`${input.birthday}T00:00:00Z`)) || year < 1940 || input.birthday > today) {
      throw new Error("Enter a birthday in the past.");
    }
    birthday = input.birthday;
  }

  return {
    fullName,
    birthday,
    linkedinUrl: cleanLink(input.linkedinUrl, "linkedin.com", "LinkedIn"),
    leetcodeUrl: cleanLink(input.leetcodeUrl, "leetcode.com", "LeetCode"),
    gfgUrl: cleanLink(input.gfgUrl, "geeksforgeeks.org", "GeeksforGeeks"),
    hackerrankUrl: cleanLink(input.hackerrankUrl, "hackerrank.com", "HackerRank"),
    avatarUrl: input.avatarUrl,
  };
}
