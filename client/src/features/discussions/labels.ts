import type { DiscussionCategory } from "@dhruva/shared";

export const CATEGORY_LABELS: Record<DiscussionCategory, string> = {
  PROGRAMMING: "Programming Fundamentals",
  MATHEMATICS: "Mathematics",
  DSA: "DSA",
  BRANCH: "Engineering Branch Discussions",
  GENERAL: "General Doubts",
  ANNOUNCEMENTS: "Announcements",
};

export { codeAreaClass, selectClass as fieldClass, textareaClass as areaClass } from "@/components/ui/field";
