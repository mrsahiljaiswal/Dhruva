import { PROBLEM_DIFFICULTIES, type ProblemDifficulty } from "@dhruva/shared";
import { MarkdownBody } from "@/features/resources/markdown-body";

export const CODING_LANGUAGES = [
  {
    id: "python",
    label: "Python 3",
    starter: "import sys\n\ndef solve():\n    data = sys.stdin.read().split()\n    # print the answer\n\nsolve()\n",
  },
  {
    id: "javascript",
    label: "JavaScript",
    starter: '"use strict";\n\nconst fs = require("fs");\n\nfunction solve() {\n  const data = fs.readFileSync(0, "utf8").trim().split(/\\s+/);\n  // console.log the answer\n}\n\nsolve();\n',
  },
  {
    id: "java",
    label: "Java",
    starter:
      "import java.util.Scanner;\n\npublic class Solution {\n    public static void main(String[] args) {\n        Scanner in = new Scanner(System.in);\n        // read the input, then print the answer\n    }\n}\n",
  },
  {
    id: "cpp",
    label: "C++",
    starter:
      "#include <iostream>\nusing namespace std;\n\nint main() {\n    ios::sync_with_stdio(false);\n    cin.tie(nullptr);\n    // read the input, then print the answer\n    return 0;\n}\n",
  },
  {
    id: "c",
    label: "C",
    starter: "#include <stdio.h>\n\nint main(void) {\n    // read the input, then print the answer\n    return 0;\n}\n",
  },
] as const;

export const PROBLEM_DIFFICULTY_LABEL: Record<ProblemDifficulty, string> = {
  EASY: "Easy",
  MEDIUM: "Medium",
  HARD: "Hard",
};

const DIFFICULTY_TONE: Record<ProblemDifficulty, string> = {
  EASY: "border-emerald-200 bg-emerald-50 text-emerald-800",
  MEDIUM: "border-amber-200 bg-amber-50 text-amber-800",
  HARD: "border-rose-200 bg-rose-50 text-rose-800",
};

export function languageLabel(id: string | null): string {
  return CODING_LANGUAGES.find((item) => item.id === id)?.label ?? id ?? "";
}

export function starterFor(id: string): string {
  return CODING_LANGUAGES.find((item) => item.id === id)?.starter ?? "";
}

export function isKnownStarter(value: string): boolean {
  return CODING_LANGUAGES.some((item) => item.starter === value);
}

export function difficultyTone(level: ProblemDifficulty): string {
  return DIFFICULTY_TONE[level];
}

export { PROBLEM_DIFFICULTIES };

type Sample = {
  name: string;
  input: string;
  expectedOutput?: string;
  hidden: boolean;
};

export function ProblemStatement({
  description,
  constraints,
  testCases,
  hiddenTestCount,
  showHidden,
}: {
  description: string;
  constraints: string;
  testCases: Sample[];
  hiddenTestCount: number;
  showHidden: boolean;
}) {
  const samples = testCases.filter((item) => !item.hidden);
  const hidden = testCases.filter((item) => item.hidden);
  return (
    <div className="space-y-6">
      {description ? <MarkdownBody source={description} /> : <p className="text-sm text-muted-foreground">No problem statement yet.</p>}
      {constraints.trim() ? (
        <section className="space-y-2">
          <h2 className="text-sm font-semibold">Constraints</h2>
          <pre className="overflow-x-auto whitespace-pre-wrap rounded-xl bg-muted px-4 py-3 font-mono text-xs leading-5">{constraints}</pre>
        </section>
      ) : null}
      {samples.map((sample, index) => (
        <section key={`${sample.name}-${index}`} className="space-y-2">
          <h2 className="text-sm font-semibold">Example {index + 1}</h2>
          <div className="overflow-hidden rounded-xl border">
            <p className="border-b bg-muted/70 px-4 py-1.5 font-mono text-[11px] uppercase tracking-wider text-muted-foreground">Input</p>
            <pre className="whitespace-pre-wrap px-4 py-3 font-mono text-xs leading-5">{sample.input || " "}</pre>
            <p className="border-y bg-muted/70 px-4 py-1.5 font-mono text-[11px] uppercase tracking-wider text-muted-foreground">Output</p>
            <pre className="whitespace-pre-wrap px-4 py-3 font-mono text-xs leading-5">{sample.expectedOutput ?? ""}</pre>
          </div>
        </section>
      ))}
      {showHidden
        ? hidden.map((sample, index) => (
            <section key={`hidden-${sample.name}-${index}`} className="space-y-2">
              <h2 className="text-sm font-semibold">Hidden test {index + 1}</h2>
              <div className="overflow-hidden rounded-xl border">
                <p className="border-b bg-muted/70 px-4 py-1.5 font-mono text-[11px] uppercase tracking-wider text-muted-foreground">Input</p>
                <pre className="whitespace-pre-wrap px-4 py-3 font-mono text-xs leading-5">{sample.input}</pre>
                <p className="border-y bg-muted/70 px-4 py-1.5 font-mono text-[11px] uppercase tracking-wider text-muted-foreground">Output</p>
                <pre className="whitespace-pre-wrap px-4 py-3 font-mono text-xs leading-5">{sample.expectedOutput ?? ""}</pre>
              </div>
            </section>
          ))
        : null}
      {!showHidden && hiddenTestCount > 0 ? (
        <p className="text-sm text-muted-foreground">
          {hiddenTestCount} hidden test{hiddenTestCount === 1 ? "" : "s"} {hiddenTestCount === 1 ? "is" : "are"} checked when the solution is reviewed.
        </p>
      ) : null}
    </div>
  );
}
