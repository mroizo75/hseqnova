"use client";

import { useState } from "react";
import { saveCourseQuestion, signToolboxTalk, submitKnowledgeCheck } from "@/server/actions/learning-thread.actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";

type Question = { id: string; courseKey: string; prompt: string; choices: string[] };

export function LearningThreadForms({ questions, canAuthor }: { questions: Question[]; canAuthor: boolean }) {
  const { toast } = useToast();
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [courseKey, setCourseKey] = useState(questions[0]?.courseKey ?? "induction");
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [prompt, setPrompt] = useState("");
  const [choices, setChoices] = useState("Yes\nNo");
  const [correctIndex, setCorrectIndex] = useState("0");
  const [busy, setBusy] = useState(false);

  const visible = questions.filter((question) => question.courseKey === courseKey);

  async function onToolbox(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    const result = await signToolboxTalk({ title, body, courseKey });
    setBusy(false);
    if (!result.success) {
      toast({ variant: "destructive", title: "Could not sign", description: result.error });
      return;
    }
    toast({ title: "Toolbox talk signed" });
    setBody("");
  }

  async function onCheck(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    const result = await submitKnowledgeCheck({
      courseKey,
      title: title || courseKey,
      answers: visible.map((question) => ({ questionId: question.id, chosenIndex: answers[question.id] ?? 0 })),
    });
    setBusy(false);
    if (!result.success) {
      toast({ variant: "destructive", title: "Could not mark the check", description: result.error });
      return;
    }
    toast({ title: result.passed ? "Passed" : "Not passed", description: `Score ${result.scorePercent}%.` });
  }

  async function onQuestion(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    const result = await saveCourseQuestion({
      courseKey,
      prompt,
      choices: choices.split("\n").map((line) => line.trim()).filter(Boolean),
      correctIndex: Number(correctIndex),
    });
    setBusy(false);
    if (!result.success) {
      toast({ variant: "destructive", title: "Could not save the question", description: result.error });
      return;
    }
    toast({ title: "Question saved" });
    setPrompt("");
  }

  return (
    <div className="max-w-lg space-y-8">
      <form onSubmit={onToolbox} className="space-y-3">
        <h1 className="text-2xl font-bold">Toolbox talk</h1>
        <p className="text-sm text-muted-foreground">
          Sign attendance. The training record is written when you submit. MHSWR 1999 regulation 13.
        </p>
        <Label htmlFor="course">Course key</Label>
        <Input id="course" value={courseKey} onChange={(event) => setCourseKey(event.target.value)} required />
        <Label htmlFor="title">Title</Label>
        <Input id="title" value={title} onChange={(event) => setTitle(event.target.value)} required minLength={3} />
        <Label htmlFor="body">What was covered</Label>
        <Textarea id="body" value={body} onChange={(event) => setBody(event.target.value)} required minLength={10} rows={4} />
        <Button type="submit" disabled={busy}>Sign attendance</Button>
      </form>

      <form onSubmit={onCheck} className="space-y-3">
        <h2 className="text-xl font-semibold">Knowledge check</h2>
        {visible.length === 0 ? (
          <p className="text-sm text-muted-foreground">No questions for this course yet.</p>
        ) : (
          visible.map((question) => (
            <fieldset key={question.id} className="space-y-1">
              <legend className="text-sm font-medium">{question.prompt}</legend>
              {question.choices.map((choice, index) => (
                <label key={choice} className="flex items-center gap-2 text-sm">
                  <input
                    type="radio"
                    name={question.id}
                    checked={(answers[question.id] ?? 0) === index}
                    onChange={() => setAnswers((current) => ({ ...current, [question.id]: index }))}
                  />
                  {choice}
                </label>
              ))}
            </fieldset>
          ))
        )}
        <Button type="submit" variant="outline" className="bg-transparent" disabled={busy || visible.length === 0}>
          Submit answers
        </Button>
      </form>

      {canAuthor ? (
        <form onSubmit={onQuestion} className="space-y-3">
          <h2 className="text-xl font-semibold">Add a question</h2>
          <Label htmlFor="prompt">Question</Label>
          <Textarea id="prompt" value={prompt} onChange={(event) => setPrompt(event.target.value)} required minLength={5} />
          <Label htmlFor="choices">Choices, one per line</Label>
          <Textarea id="choices" value={choices} onChange={(event) => setChoices(event.target.value)} rows={4} />
          <Label htmlFor="correct">Correct line, starting at 0</Label>
          <Input id="correct" value={correctIndex} onChange={(event) => setCorrectIndex(event.target.value)} />
          <Button type="submit" disabled={busy}>Save question</Button>
        </form>
      ) : null}
    </div>
  );
}
