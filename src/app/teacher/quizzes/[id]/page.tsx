"use client";

import { useEffect, useState, FormEvent } from "react";
import { useParams } from "next/navigation";
import { api, ApiError } from "@/lib/api";

interface Choice {
  id?: number;
  text: string;
  is_correct: boolean;
}

interface Question {
  id: number;
  text: string;
  marks: number;
  choices: Choice[];
}

interface Quiz {
  id: number;
  title: string;
  instructions: string;
  is_published: boolean;
  duration_minutes: number;
  questions: Question[];
  total_marks: number;
}

export default function QuizBuilderPage() {
  const params = useParams();
  const quizId = params.id as string;

  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const [qText, setQText] = useState("");
  const [qMarks, setQMarks] = useState("1");
  const [choices, setChoices] = useState<Choice[]>([
    { text: "", is_correct: true },
    { text: "", is_correct: false },
    { text: "", is_correct: false },
    { text: "", is_correct: false },
  ]);

  function loadQuiz() {
    setLoading(true);
    api.get(`/quizzes/${quizId}/`).then(setQuiz).finally(() => setLoading(false));
  }

  useEffect(() => { loadQuiz(); }, [quizId]);

  function resetForm() {
    setQText("");
    setQMarks("1");
    setChoices([
      { text: "", is_correct: true },
      { text: "", is_correct: false },
      { text: "", is_correct: false },
      { text: "", is_correct: false },
    ]);
  }

  function updateChoiceText(index: number, text: string) {
    setChoices((prev) => prev.map((c, i) => (i === index ? { ...c, text } : c)));
  }

  function markCorrect(index: number) {
    setChoices((prev) => prev.map((c, i) => ({ ...c, is_correct: i === index })));
  }

  async function handleAddQuestion(e: FormEvent) {
    e.preventDefault();
    setError("");

    if (choices.some((c) => !c.text.trim())) {
      setError("All four choice fields must be filled.");
      return;
    }
    if (!choices.some((c) => c.is_correct)) {
      setError("Mark one choice as the correct answer.");
      return;
    }

    setSaving(true);
    try {
      await api.post(`/quizzes/${quizId}/questions/`, {
        text: qText,
        marks: Number(qMarks),
        order: (quiz?.questions.length ?? 0) + 1,
        choices: choices.map((c) => ({ text: c.text, is_correct: c.is_correct })),
      });
      resetForm();
      loadQuiz();
    } catch (err) {
      if (err instanceof ApiError) {
        const firstError = Object.values(err.body)[0];
        setError(Array.isArray(firstError) ? firstError[0] : String(firstError));
      } else {
        setError("Failed to add question.");
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteQuestion(questionId: number) {
    await api.delete(`/quizzes/${quizId}/questions/${questionId}/`);
    loadQuiz();
  }

  async function handlePublishToggle() {
    if (!quiz) return;
    if (!quiz.is_published && quiz.questions.length === 0) {
      setError("Add at least one question before publishing.");
      return;
    }
    await api.patch(`/quizzes/${quizId}/`, { is_published: !quiz.is_published });
    loadQuiz();
  }

  if (loading) return <p>Loading...</p>;
  if (!quiz) return <p>Quiz not found.</p>;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>{quiz.title}</h1>
          <p className="hint">{quiz.instructions}</p>
        </div>
        <div className="page-actions">
          <span className="tag">{quiz.is_published ? "Published" : "Draft"}</span>
          <button onClick={handlePublishToggle} className="btn">
            {quiz.is_published ? "Unpublish" : "Publish"}
          </button>
        </div>
      </div>

      {error && <p className="error">{error}</p>}

      <h2>Questions ({quiz.questions.length}) — {quiz.total_marks} marks total</h2>

      {quiz.questions.length === 0 ? (
        <p>No questions added yet.</p>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "12px", marginBottom: "24px" }}>
          {quiz.questions.map((q, idx) => (
            <div key={q.id} className="stat-card" style={{ gap: "8px" }}>
              <div className="announcement-head">
                <strong>Q{idx + 1}. {q.text}</strong>
                <span className="tag">{q.marks} mark{q.marks > 1 ? "s" : ""}</span>
              </div>
              <ul style={{ margin: 0, paddingLeft: "18px" }}>
                {q.choices.map((c) => (
                  <li key={c.id} style={{ color: c.is_correct ? "var(--accent)" : "var(--ink-soft)", fontWeight: c.is_correct ? 600 : 400 }}>
                    {c.text} {c.is_correct && "✓"}
                  </li>
                ))}
              </ul>
              <button onClick={() => handleDeleteQuestion(q.id)} style={{ alignSelf: "flex-start" }}>Delete question</button>
            </div>
          ))}
        </div>
      )}

      <h2>Add a Question</h2>
      <form onSubmit={handleAddQuestion} className="form-grid">
        <label style={{ gridColumn: "1 / -1" }}>Question text
          <textarea required value={qText} onChange={(e) => setQText(e.target.value)} />
        </label>
        <label>Marks
          <input type="number" min={1} required value={qMarks} onChange={(e) => setQMarks(e.target.value)} />
        </label>

        {choices.map((choice, idx) => (
          <label key={idx}>
            Choice {idx + 1} {choice.is_correct && "(correct)"}
            <div style={{ display: "flex", gap: "8px" }}>
              <input
                required
                value={choice.text}
                onChange={(e) => updateChoiceText(idx, e.target.value)}
                style={{ flex: 1 }}
              />
              <input
                type="radio"
                name="correct-choice"
                checked={choice.is_correct}
                onChange={() => markCorrect(idx)}
                title="Mark as correct answer"
              />
            </div>
          </label>
        ))}

        <button type="submit" disabled={saving}>{saving ? "Adding..." : "Add Question"}</button>
      </form>
    </div>
  );
}