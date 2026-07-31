"use client";

import { useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import { api, ApiError } from "@/lib/api";

interface Choice { id: number; text: string; }
interface Question { id: number; text: string; marks: number; choices: Choice[]; }
interface TakeQuiz { id: number; title: string; instructions: string; duration_minutes: number; questions: Question[]; total_marks: number; }

interface ResultAnswer {
  question: number;
  question_text: string;
  marks: number;
  selected_choice: number | null;
  selected_choice_text: string | null;
  is_correct: boolean;
  correct_choice_text: string | null;
}
interface AttemptResult {
  quiz_title: string;
  score: number;
  total_marks: number;
  submitted_at: string;
  answers: ResultAnswer[];
}

function storageKey(attemptId: number) {
  return `quiz-attempt-${attemptId}-answers`;
}

export default function TakeQuizPage() {
  const params = useParams();
  const quizId = params.id as string;

  const [phase, setPhase] = useState<"loading" | "taking" | "submitting" | "result">("loading");
  const [error, setError] = useState("");

  const [quiz, setQuiz] = useState<TakeQuiz | null>(null);
  const [attemptId, setAttemptId] = useState<number | null>(null);
  const [deadline, setDeadline] = useState<number | null>(null);
  const [remainingSeconds, setRemainingSeconds] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [result, setResult] = useState<AttemptResult | null>(null);

  const autoSubmitted = useRef(false);

  useEffect(() => {
    async function init() {
      try {
        const meta = await api.get(`/quizzes/${quizId}/`);
        if (meta.attempt_status === "submitted") {
          const res = await api.get(`/quizzes/${quizId}/my-result/`);
          setResult(res);
          setPhase("result");
          return;
        }

        const started = await api.post(`/quizzes/${quizId}/start/`, {});
        setQuiz(started.quiz);
        setAttemptId(started.attempt_id);
        const start = new Date(started.started_at).getTime();
        setDeadline(start + started.duration_minutes * 60 * 1000);

        const saved = localStorage.getItem(storageKey(started.attempt_id));
        if (saved) {
          try {
            setAnswers(JSON.parse(saved));
          } catch {
            // ignore corrupt local data
          }
        }
        setPhase("taking");
      } catch (err) {
        if (err instanceof ApiError) setError(err.body?.detail || "Could not load quiz.");
      }
    }
    init();
  }, [quizId]);

  useEffect(() => {
    if (phase !== "taking" || deadline === null) return;
    const tick = () => setRemainingSeconds(Math.max(0, Math.floor((deadline - Date.now()) / 1000)));
    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [phase, deadline]);

  useEffect(() => {
    if (attemptId !== null) {
      localStorage.setItem(storageKey(attemptId), JSON.stringify(answers));
    }
  }, [answers, attemptId]);

  useEffect(() => {
    if (phase === "taking" && remainingSeconds === 0 && deadline !== null && !autoSubmitted.current) {
      autoSubmitted.current = true;
      handleSubmit();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [remainingSeconds, phase]);

  function selectAnswer(questionId: number, choiceId: number) {
    setAnswers((prev) => ({ ...prev, [questionId]: choiceId }));
  }

  async function handleSubmit() {
    if (!quiz || phase === "submitting" || phase === "result") return;
    setPhase("submitting");
    setError("");
    try {
      await api.post(`/quizzes/${quizId}/submit/`, {
        answers: quiz.questions.map((q) => ({
          question: q.id,
          selected_choice: answers[q.id] ?? null,
        })),
      });
      if (attemptId !== null) localStorage.removeItem(storageKey(attemptId));
      const res = await api.get(`/quizzes/${quizId}/my-result/`);
      setResult(res);
      setPhase("result");
    } catch (err) {
      if (err instanceof ApiError) setError(err.body?.detail || "Could not submit quiz.");
      setPhase("taking");
    }
  }

  if (phase === "loading") return <p>Loading...</p>;
  if (error && phase !== "taking" && phase !== "submitting") return <p className="error">{error}</p>;

  if (phase === "result" && result) {
    return (
      <div>
        <h1>{result.quiz_title} — Result</h1>
        <p>
          Score: {result.score} / {result.total_marks}
        </p>
        <div style={{ display: "flex", flexDirection: "column", gap: "12px", marginTop: "14px" }}>
          {result.answers.map((a) => (
            <div key={a.question} className="stat-card" style={{ gap: "6px" }}>
              <strong>{a.question_text}</strong>
              <small>Marks: {a.marks}</small>
              <p>
                Your answer: {a.selected_choice_text ?? "(no answer)"}{" "}
                {a.is_correct ? <span className="tag">Correct</span> : <span className="tag">Incorrect</span>}
              </p>
              {!a.is_correct && <p className="hint">Correct answer: {a.correct_choice_text}</p>}
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (!quiz) return null;

  const minutes = Math.floor(remainingSeconds / 60);
  const seconds = remainingSeconds % 60;

  return (
    <div>
      <div className="announcement-head">
        <h1>{quiz.title}</h1>
        <span className="tag">
          {String(minutes).padStart(2, "0")}:{String(seconds).padStart(2, "0")}
        </span>
      </div>
      {quiz.instructions && <p className="hint">{quiz.instructions}</p>}
      {error && <p className="error">{error}</p>}

      <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
        {quiz.questions.map((q) => (
          <div key={q.id} className="stat-card" style={{ gap: "8px" }}>
            <strong>{q.text}</strong>
            <small>{q.marks} mark{q.marks === 1 ? "" : "s"}</small>
            <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
              {q.choices.map((c) => (
                <label key={c.id} className="inline-form" style={{ boxShadow: "none", padding: 0, border: "none" }}>
                  <input
                    type="radio"
                    name={`question-${q.id}`}
                    checked={answers[q.id] === c.id}
                    onChange={() => selectAnswer(q.id, c.id)}
                  />
                  {c.text}
                </label>
              ))}
            </div>
          </div>
        ))}
      </div>

      <button style={{ marginTop: "16px" }} onClick={handleSubmit} disabled={phase === "submitting"}>
        {phase === "submitting" ? "Submitting..." : "Submit Quiz"}
      </button>
    </div>
  );
}