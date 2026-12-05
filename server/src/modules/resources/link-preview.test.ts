import { parseResourceLink } from "@dhruva/shared";
import { describe, expect, it } from "vitest";
import { previewLink } from "./link-preview.js";

function respond(body: unknown, ok = true): typeof fetch {
  return (async () => ({ ok, json: async () => body })) as unknown as typeof fetch;
}

describe("resource links", () => {
  it("recognises every common YouTube address", () => {
    for (const url of [
      "https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=42s",
      "https://youtu.be/dQw4w9WgXcQ?si=abc",
      "https://m.youtube.com/watch?v=dQw4w9WgXcQ",
      "https://www.youtube.com/shorts/dQw4w9WgXcQ",
      "https://www.youtube.com/embed/dQw4w9WgXcQ",
      "https://www.youtube.com/live/dQw4w9WgXcQ",
    ]) {
      expect(parseResourceLink(url)).toEqual({
        kind: "YOUTUBE",
        url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
        videoId: "dQw4w9WgXcQ",
      });
    }
  });

  it("recognises a LeetCode problem and treats anything else as a web page", () => {
    expect(parseResourceLink("https://leetcode.com/problems/two-sum/description/")).toEqual({
      kind: "LEETCODE",
      url: "https://leetcode.com/problems/two-sum/",
      slug: "two-sum",
    });
    expect(parseResourceLink("https://www.youtube.com/@channel")).toMatchObject({ kind: "WEB", host: "youtube.com" });
    expect(parseResourceLink("https://leetcode.com/explore/")).toMatchObject({ kind: "WEB" });
    expect(parseResourceLink("javascript:alert(1)")).toBeNull();
    expect(parseResourceLink("not a link")).toBeNull();
  });

  it("reads the title and channel of a YouTube video", async () => {
    const preview = await previewLink(
      "https://youtu.be/dQw4w9WgXcQ",
      respond({ title: "Arrays in 10 minutes", author_name: "CS Dojo" }),
    );
    expect(preview).toMatchObject({ kind: "YOUTUBE", title: "Arrays in 10 minutes", author: "CS Dojo" });
  });

  it("reads the number, difficulty and topics of a LeetCode problem", async () => {
    const preview = await previewLink(
      "https://leetcode.com/problems/two-sum/",
      respond({
        data: {
          question: {
            questionFrontendId: "1",
            title: "Two Sum",
            difficulty: "Easy",
            topicTags: [{ name: "Array" }, { name: "Hash Table" }],
          },
        },
      }),
    );
    expect(preview).toMatchObject({ title: "1. Two Sum", difficulty: "BEGINNER", topics: ["Array", "Hash Table"] });
  });

  it("falls back to the slug when LeetCode cannot be reached", async () => {
    const failing = (async () => {
      throw new Error("offline");
    }) as unknown as typeof fetch;
    expect(await previewLink("https://leetcode.com/problems/longest-common-prefix/", failing)).toMatchObject({
      title: "Longest Common Prefix",
      difficulty: null,
    });
  });

  it("does not fetch an ordinary web page", async () => {
    const untouched = (async () => {
      throw new Error("should not be called");
    }) as unknown as typeof fetch;
    expect(await previewLink("https://react.dev/learn", untouched)).toMatchObject({ kind: "WEB", title: null });
  });
});
