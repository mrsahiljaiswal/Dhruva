import type { AssessmentSummary, Question, QuestionType, Role } from "@dhruva/shared";
import { ListPlus, Plus } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { selectClass } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { PageHero, heroButton, heroGhostButton } from "@/components/ui/page-hero";
import { EmptyState } from "@/components/states/empty-state";
import { useAuth } from "@/features/auth/auth-context";
import { NativeSelect } from "@/components/ui/native-select";
import { ApiError, createAssessment, createQuestion, listAssessments, listQuestions, publishAssessment, startAttempt } from "./api";
import { useLiveRefresh } from "@/lib/live";

function attemptPath(role: Role, id: string): string {
  if (role === "ADMIN") {
    return `/admin/attempts/${id}`;
  }
  if (role === "MENTOR") {
    return `/mentor/attempts/${id}`;
  }
  return `/student/attempts/${id}`;
}

function toIso(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toISOString();
}

function StudentAssessments() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [rows, setRows] = useState<AssessmentSummary[]>([]);
  const [error, setError] = useState<string | null>(null);

  function reload() {
    void listAssessments()
      .then(setRows)
      .catch((caught: unknown) => setError(caught instanceof ApiError ? caught.message : "Could not load assessments."));
  }
  useLiveRefresh(reload);

  useEffect(() => {
    reload();
  }, []);

  return (
    <section className="space-y-6">
      <PageHero
        kicker="$ ./run-tests --timed"
        title="Assessments"
        description="The clock belongs to the server. Start while a quiz is open and you still have an attempt."
      />
      {error ? <p className="text-sm text-destructive" role="alert">{error}</p> : null}
      {rows.length === 0 ? (
        <EmptyState title="No assessments yet" description="When your mentor or an administrator opens a quiz for you, it will show up here." />
      ) : null}
      {rows.map((row) => {
        const now = Date.now();
        const open = now >= new Date(row.availableFrom).getTime() && now <= new Date(row.availableUntil).getTime();
        const remaining = Math.max(0, row.attemptsAllowed - row.attemptsUsed);
        const current = row.attempts.find((attempt) => attempt.status === "IN_PROGRESS");
        const latest = row.attempts[row.attempts.length - 1];
        return (
          <Card key={row.id} className="shadow-sm">
            <CardHeader>
              <CardTitle>{row.title}</CardTitle>
              <CardDescription>
                {row.durationMin} minutes · {row.totalMarks} marks · {remaining === 0 ? "No attempts remain" : `${remaining} attempt${remaining === 1 ? "" : "s"} remaining`}
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap items-center gap-3">
              <Badge>{open ? "Open" : now < new Date(row.availableFrom).getTime() ? "Not open yet" : "Closed"}</Badge>
              {current && user ? <Link to={attemptPath(user.role, current.id)} className="text-sm font-medium hover:underline">Continue</Link> : null}
              {!current && open && remaining > 0 ? (
                <Button
                  type="button"
                  onClick={() => {
                    setError(null);
                    void startAttempt(row.id)
                      .then((attempt) => navigate(attemptPath("STUDENT", attempt.id)))
                      .catch((caught: unknown) => setError(caught instanceof ApiError ? caught.message : "Could not start."));
                  }}
                >
                  Start {row.title}
                </Button>
              ) : null}
              {!current && latest && user ? (
                <Link to={attemptPath(user.role, latest.id)} className="text-sm hover:underline">
                  Review
                </Link>
              ) : null}
            </CardContent>
          </Card>
        );
      })}
    </section>
  );
}

function StaffAssessments() {
  const { user, listCohorts, listMentorStudents } = useAuth();
  const isAdmin = user?.role === "ADMIN";
  const canAuthor = isAdmin || Boolean(user?.capabilities.canCreateAssessments);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [rows, setRows] = useState<AssessmentSummary[]>([]);
  const [cohorts, setCohorts] = useState<{ id: string; name: string }[]>([]);
  const [students, setStudents] = useState<{ id: string; name: string }[]>([]);
  const [prompt, setPrompt] = useState("");
  const [type, setType] = useState<QuestionType>("MCQ");
  const [optionA, setOptionA] = useState("");
  const [optionB, setOptionB] = useState("");
  const [correct, setCorrect] = useState("a");
  const [expected, setExpected] = useState("");
  const [language, setLanguage] = useState("python");
  const [title, setTitle] = useState("");
  const [durationMin, setDurationMin] = useState("30");
  const [passingMarks, setPassingMarks] = useState("1");
  const [attemptsAllowed, setAttemptsAllowed] = useState("1");
  const [opens, setOpens] = useState("");
  const [closes, setCloses] = useState("");
  const [releaseAt, setReleaseAt] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const [cohortId, setCohortId] = useState("");
  const [studentIds, setStudentIds] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [dialog, setDialog] = useState<"question" | "assessment" | null>(null);

  function reload() {
    void listAssessments().then(setRows).catch(() => setRows([]));
    if (canAuthor) {
      void listQuestions().then(setQuestions).catch(() => setQuestions([]));
    }
  }
  useLiveRefresh(reload);

  useEffect(() => {
    reload();
    if (isAdmin) {
      void listCohorts().then((result) => setCohorts(Array.isArray(result) ? result : [])).catch(() => setCohorts([]));
    } else if (user) {
      void listMentorStudents(user.id).then((result) => setStudents(Array.isArray(result) ? result : [])).catch(() => setStudents([]));
    }
  }, [canAuthor, isAdmin, listCohorts, listMentorStudents, user]);

  return (
    <section className="space-y-6">
      <PageHero
        kicker="$ pytest --quiz"
        title="Assessments"
        description="Questions live in the bank. An administrator publishes an assessment to a target. Correct answers stay on the server until the release time."
        actions={
          canAuthor ? (
            <>
              <Button type="button" variant="outline" className={heroGhostButton} onClick={() => setDialog("question")}>
                <ListPlus className="h-4 w-4" aria-hidden />
                Add question
              </Button>
              <Button type="button" className={heroButton} onClick={() => setDialog("assessment")}>
                <Plus className="h-4 w-4" aria-hidden />
                New assessment
              </Button>
            </>
          ) : null
        }
      />
      {error && dialog === null ? <p className="text-sm text-destructive" role="alert">{error}</p> : null}
      {notice ? (
        <p className="animate-rise rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800">{notice}</p>
      ) : null}
      {canAuthor ? (
        <Dialog open={dialog === "question"} onOpenChange={(open) => setDialog(open ? "question" : null)}>
          <DialogContent className="max-w-xl">
            <DialogHeader>
              <p className="font-mono text-xs text-primary">bank.push(question)</p>
              <DialogTitle>Add question</DialogTitle>
              <p className="text-sm text-muted-foreground">Editing a question does not change an attempt that already started.</p>
            </DialogHeader>
            <form
              className="grid gap-3"
              onSubmit={(event) => {
                event.preventDefault();
                const objective = type === "MCQ" || type === "MULTI_SELECT" || type === "TRUE_FALSE";
                const options = type === "TRUE_FALSE"
                  ? [{ id: "true", text: "True" }, { id: "false", text: "False" }]
                  : objective
                    ? [{ id: "a", text: optionA }, { id: "b", text: optionB }]
                    : [];
                const optionIds = type === "TRUE_FALSE" ? [correct] : type === "MULTI_SELECT"
                  ? [correct === "a" || correct === "both" ? "a" : "", correct === "b" || correct === "both" ? "b" : ""].filter(Boolean)
                  : objective ? [correct] : [];
                void createQuestion({
                  type,
                  prompt,
                  options,
                  answerKey: { optionIds, text: expected.trim() ? expected.trim() : null },
                  marks: 1,
                  topic: "General",
                  difficulty: "BEGINNER",
                  language: type === "CODING" ? language : null,
                  testCases: type === "CODING" && expected.trim()
                    ? [{ name: "sample", input: "", expectedOutput: expected.trim(), hidden: true }]
                    : [],
                })
                  .then((created) => {
                    setNotice(`Added “${created.prompt}” to the question bank.`);
                    setPrompt("");
                    setError(null);
                    setDialog(null);
                    reload();
                  })
                  .catch((caught: unknown) => setError(caught instanceof ApiError ? caught.message : "Could not add the question."));
              }}
            >
              <label className="space-y-1 text-sm">
                <span>Prompt</span>
                <Input value={prompt} onChange={(event) => setPrompt(event.target.value)} />
              </label>
              <label className="space-y-1 text-sm">
                <span>Type</span>
                <NativeSelect className={selectClass} value={type} onChange={(event) => setType(event.target.value as QuestionType)}>
                  <option value="MCQ">Multiple choice</option>
                  <option value="MULTI_SELECT">Multiple select</option>
                  <option value="TRUE_FALSE">True or false</option>
                  <option value="SHORT_ANSWER">Short answer</option>
                  <option value="CODING">Coding</option>
                </NativeSelect>
              </label>
              {type === "MCQ" || type === "MULTI_SELECT" ? (
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="space-y-1 text-sm"><span>Option A</span><Input value={optionA} onChange={(event) => setOptionA(event.target.value)} /></label>
                  <label className="space-y-1 text-sm"><span>Option B</span><Input value={optionB} onChange={(event) => setOptionB(event.target.value)} /></label>
                </div>
              ) : null}
              {type === "MCQ" || type === "TRUE_FALSE" || type === "MULTI_SELECT" ? (
                <label className="space-y-1 text-sm">
                  <span>Correct option</span>
                  <NativeSelect className={selectClass} value={correct} onChange={(event) => setCorrect(event.target.value)}>
                    {type === "TRUE_FALSE" ? <option value="true">True</option> : <option value="a">A</option>}
                    {type === "TRUE_FALSE" ? <option value="false">False</option> : <option value="b">B</option>}
                    {type === "MULTI_SELECT" ? <option value="both">Both</option> : null}
                  </NativeSelect>
                </label>
              ) : null}
              {type === "SHORT_ANSWER" || type === "CODING" ? (
                <label className="space-y-1 text-sm">
                  <span>{type === "CODING" ? "Hidden expected output" : "Expected answer"}</span>
                  <Input value={expected} onChange={(event) => setExpected(event.target.value)} />
                </label>
              ) : null}
              {type === "CODING" ? (
                <label className="space-y-1 text-sm">
                  <span>Language</span>
                  <Input value={language} onChange={(event) => setLanguage(event.target.value)} />
                </label>
              ) : null}
              {error ? <p className="text-sm text-destructive" role="alert">{error}</p> : null}
              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="ghost" onClick={() => setDialog(null)}>Cancel</Button>
                <Button type="submit">Add question</Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      ) : null}
      {canAuthor ? (
        <Dialog open={dialog === "assessment"} onOpenChange={(open) => setDialog(open ? "assessment" : null)}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <p className="font-mono text-xs text-primary">new Quiz()</p>
              <DialogTitle>New assessment</DialogTitle>
              <p className="text-sm text-muted-foreground">Publishing is limited to an administrator.</p>
            </DialogHeader>
            <form
              className="grid gap-3"
              onSubmit={(event) => {
                event.preventDefault();
                const targetIds = isAdmin ? [cohortId] : studentIds;
                void createAssessment({
                  title,
                  description: "",
                  questionIds: selected,
                  durationMin: Number(durationMin),
                  passingMarks: Number(passingMarks),
                  attemptsAllowed: Number(attemptsAllowed),
                  availableFrom: toIso(opens),
                  availableUntil: toIso(closes),
                  answersReleaseAt: releaseAt ? toIso(releaseAt) : null,
                  targetType: isAdmin ? "COHORT" : "INDIVIDUAL",
                  targetIds,
                  branches: [],
                })
                  .then((created) => {
                    setNotice(`Saved “${created.title}” as a draft.`);
                    setTitle("");
                    setSelected([]);
                    setError(null);
                    setDialog(null);
                    reload();
                  })
                  .catch((caught: unknown) => setError(caught instanceof ApiError ? caught.message : "Could not save the assessment."));
              }}
            >
              <label className="space-y-1 text-sm"><span>Title</span><Input value={title} onChange={(event) => setTitle(event.target.value)} /></label>
              <div className="grid gap-3 sm:grid-cols-3">
                <label className="space-y-1 text-sm"><span>Minutes</span><Input value={durationMin} onChange={(event) => setDurationMin(event.target.value)} /></label>
                <label className="space-y-1 text-sm"><span>Passing marks</span><Input value={passingMarks} onChange={(event) => setPassingMarks(event.target.value)} /></label>
                <label className="space-y-1 text-sm"><span>Attempts</span><Input value={attemptsAllowed} onChange={(event) => setAttemptsAllowed(event.target.value)} /></label>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="space-y-1 text-sm"><span>Opens</span><Input type="datetime-local" value={opens} onChange={(event) => setOpens(event.target.value)} /></label>
                <label className="space-y-1 text-sm"><span>Closes</span><Input type="datetime-local" value={closes} onChange={(event) => setCloses(event.target.value)} /></label>
              </div>
              {isAdmin ? (
                <label className="space-y-1 text-sm">
                  <span>Cohort</span>
                  <NativeSelect className={selectClass} value={cohortId} onChange={(event) => setCohortId(event.target.value)}>
                    <option value="">Choose a cohort</option>
                    {cohorts.map((cohort) => <option key={cohort.id} value={cohort.id}>{cohort.name}</option>)}
                  </NativeSelect>
                </label>
              ) : (
                <fieldset className="space-y-2">
                  <legend className="text-sm">Students</legend>
                  {students.map((student) => (
                    <label key={student.id} className="flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        checked={studentIds.includes(student.id)}
                        onChange={(event) => {
                          setStudentIds((current) => event.target.checked ? [...current, student.id] : current.filter((id) => id !== student.id));
                        }}
                      />
                      <span>{student.name}</span>
                    </label>
                  ))}
                </fieldset>
              )}
              <fieldset className="space-y-2">
                <legend className="text-sm">Questions</legend>
                {questions.map((question) => (
                  <label key={question.id} className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={selected.includes(question.id)}
                      onChange={(event) => {
                        setSelected((current) => event.target.checked ? [...current, question.id] : current.filter((id) => id !== question.id));
                      }}
                    />
                    <span>{question.prompt}</span>
                  </label>
                ))}
              </fieldset>
              {error ? <p className="text-sm text-destructive" role="alert">{error}</p> : null}
              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="ghost" onClick={() => setDialog(null)}>Cancel</Button>
                <Button type="submit">Save assessment</Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      ) : null}
      {canAuthor && questions.length > 0 ? (
        <div className="rounded-2xl border bg-card p-5 shadow-card">
          <div className="flex items-center justify-between">
            <h2 className="text-xl">Question bank</h2>
            <span className="font-mono text-xs text-muted-foreground">{questions.length} question{questions.length === 1 ? "" : "s"}</span>
          </div>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {questions.map((question) => (
              <li key={question.id} className="flex items-start gap-2 rounded-xl bg-muted/60 px-3 py-2 text-sm">
                <span className="mt-0.5 rounded-md bg-primary/10 px-1.5 font-mono text-[10px] uppercase text-primary">
                  {question.type.replace("_", " ").toLowerCase()}
                </span>
                <span className="min-w-0 flex-1">{question.prompt}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      {rows.length === 0 ? (
        <EmptyState
          title="No assessments yet"
          description={
            canAuthor
              ? "Add a few questions to the bank, then bundle them into an assessment."
              : "When an administrator publishes a quiz to your students, their attempts show up here for review."
          }
          action={
            canAuthor ? (
              <Button type="button" onClick={() => setDialog(questions.length === 0 ? "question" : "assessment")}>
                <Plus className="h-4 w-4" aria-hidden />
                {questions.length === 0 ? "Add your first question" : "New assessment"}
              </Button>
            ) : undefined
          }
        />
      ) : null}
      <div className="grid gap-4 md:grid-cols-2">
        {rows.map((row) => (
          <Card key={row.id} className="shadow-sm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                {row.title}
                <Badge>{row.status === "PUBLISHED" ? "Published" : "Draft"}</Badge>
              </CardTitle>
              <CardDescription>{row.attempts.length} attempt{row.attempts.length === 1 ? "" : "s"}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {isAdmin && row.status === "DRAFT" ? (
                <Button
                  type="button"
                  onClick={() => {
                    void publishAssessment(row.id, row.version)
                      .then(() => {
                        setNotice(`Published “${row.title}”.`);
                        reload();
                      })
                      .catch((caught: unknown) => setError(caught instanceof ApiError ? caught.message : "Could not publish."));
                  }}
                >
                  Publish {row.title}
                </Button>
              ) : null}
              <ul className="space-y-1 text-sm">
                {row.attempts.map((attempt) => (
                  <li key={attempt.id}>
                    <Link to={attemptPath(user?.role ?? "MENTOR", attempt.id)} className="hover:underline">
                      {attempt.studentName} · {attempt.status === "IN_PROGRESS" ? "In progress" : attempt.status === "SUBMITTED" ? "Submitted" : attempt.status === "EXPIRED" ? "Expired" : "Graded"}
                      {attempt.totalScore !== null ? ` · ${attempt.totalScore}` : ""}
                    </Link>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        ))}
      </div>
    </section>
  );
}

export function AssessmentsPage() {
  const { user } = useAuth();
  if (user?.role === "STUDENT") {
    return <StudentAssessments />;
  }
  return <StaffAssessments />;
}
