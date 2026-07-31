"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { api, ApiError } from "@/lib/api";

interface Term { id: number; name: string; session_name: string; }
interface Assignment {
  id: number;
  school_class: number;
  class_name: string;
  subject: number;
  subject_name: string;
  term: number;
}
interface ChoiceForm { id?: number; text: string; is_correct: boolean; }
interface QuestionForm { id?: number; text: string; marks: number; choices: ChoiceForm[]; }

function emptyQuestion(): QuestionForm {
  return { text: "", marks: 1, choices: [{ text: "", is_correct: true }, { text: "", is_correct: false }] };
}

export default function QuizBuilderPage() {
  const params = useParams();
  const router = useRouter();
  const idParam = params.id as string;
  const isNew = idParam === "new";
  const quizId = isNew ? null : Number(idParam);

  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [terms, setTerms] = useState<Term[]>([]);

  const [title, setTitle] = useState("");
  const [instructions, setInstructions] = useState("");
  const [assignmentId, setAssignmentId] = useState<string>("");
  const [durationMinutes, setDurationMinutes] = useState(30);
  const [isPublished, setIsPublished] = useState(false);
  const [availableFrom, setAvailableFrom] = useState("");
  const [availableUntil, setAvailableUntil] = useState("");
  const [questions, setQuestions] = useState<QuestionForm[]>([emptyQuestion()]);

  const [deletedQuestionIds, setDeletedQuestionIds] = useState<number[]>([]);
  const [deletedChoiceIds, setDeletedChoiceIds] = useState<number[]>([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setLoading(true);
    const requests: Promise<any>[] = [
      api.get("/class-subject-teachers/"),
      api.get("/terms/"),
    ];
    if (!isNew) requests.push(api.get(`/quizzes/${quizId}/`));

    Promise.all(requests)
      .then(([assignmentData, termData, quizData]) => {
        const a: Assignment[] = assignmentData.results ?? assignmentData;
        setAssignments(a);
        setTerms(termData.results ?? termData);

        if (quizData) {
          setTitle(quizData.title);
          setInstructions(quizData.instructions ?? "");
          setDurationMinutes(quizData.duration_minutes);
          setIsPublished(quizData.is_published);
          setAvailableFrom(quizData.available_from ? quizData.available_from.slice(0, 16) : "");
          setAvailableUntil(quizData.available_until ? quizData.available_until.slice(0, 16) : "");
          const match = a.find(
            (x) => x.school_class === quizData.school_class && x.subject === quizData.subject && x.term === quizData.term
          );
          if (match) setAssignmentId(String(match.id));
          setQuestions(
            (quizData.questions ?? []).map((q: any) => ({
              id: q.id,
              text: q.text,
              marks: q.marks,
              choices: (q.choices ?? []).map((c: any) => ({ id: c.id, text: c.text, is_correct: c.is_correct })),
            }))
          );
        }
      })
      .catch((err) => {
        if (err instanceof ApiError) setError(err.body?.detail || "Failed to load quiz.");
      })
      .finally(() => setLoading(false));
  }, [idParam]);

  function termLabel(termId: number) {
    const t = terms.find((x) => x.id === termId);
    return t ? `${t.name} (${t.session_name})` : "";
  }

  function updateQuestion(qIdx: number, patch: Partial<QuestionForm>) {
    setQuestions((prev) => prev.map((q, i) => (i === qIdx ? { ...q, ...patch } : q)));
  }

  function addQuestion() {
    setQuestions((prev) => [...prev, emptyQuestion()]);
  }

  function removeQuestion(qIdx: number) {
    const q = questions[qIdx];
    if (q.id) setDeletedQuestionIds((prev) => [...prev, q.id!]);
    setQuestions((prev) => prev.filter((_, i) => i !== qIdx));
  }

  function updateChoice(qIdx: number, cIdx: number, patch: Partial<ChoiceForm>) {
    setQuestions((prev) =>
      prev.map((q, i) =>
        i === qIdx ? { ...q, choices: q.choices.map((c, j) => (j === cIdx ? { ...c, ...patch } : c)) } : q
      )
    );
  }

  function setCorrectChoice(qIdx: number, cIdx: number) {
    setQuestions((prev) =>
      prev.map((q, i) =>
        i === qIdx ? { ...q, choices: q.choices.map((c, j) => ({ ...c, is_correct: j === cIdx })) } : q
      )
    );
  }

  function addChoice(qIdx: number) {
    setQuestions((prev) =>
      prev.map((q, i) => (i === qIdx ? { ...q, choices: [...q.choices, { text: "", is_correct: false }] } : q))
    );
  }

  function removeChoice(qIdx: number, cIdx: number) {
    const choice = questions[qIdx].choices[cIdx];
    if (choice.id) setDeletedChoiceIds((prev) => [...prev, choice.id!]);
    setQuestions((prev) =>
      prev.map((q, i) => (i === qIdx ? { ...q, choices: q.choices.filter((_, j) => j !== cIdx) } : q))
    );
  }

  function validate(): string | null {
    if (!title.trim()) return "Title is required.";
    if (!assignmentId) return "Please select a class / subject / term.";
    if (questions.length === 0) return "Add at least one question.";
    for (const q of questions) {
      if (!q.text.trim()) return "Every question needs text.";
      if (q.choices.length < 2) return "Every question needs at least 2 choices.";
      if (!q.choices.some((c) => c.is_correct)) return "Every question needs a correct choice marked.";
      if (q.choices.some((c) => !c.text.trim())) return "Every choice needs text.";
    }
    return null;
  }

  async function handleSave() {
    setError("");
    const validationError = validate();
    if (validationError) {
      setError(validationError);
      return;
    }

    const assignment = assignments.find((a) => a.id === Number(assignmentId))!;
    const meta = {
      title,
      instructions,
      school_class: assignment.school_class,
      subject: assignment.subject,
      term: assignment.term,
      duration_minutes: durationMinutes,
      is_published: isPublished,
      available_from: availableFrom || null,
      available_until: availableUntil || null,
    };

    setSaving(true);
    try {
      if (isNew) {
        await api.post("/quizzes/", {
          ...meta,
          questions: questions.map((q, idx) => ({
            text: q.text,
            marks: q.marks,
            order: idx + 1,
            choices: q.choices.map((c) => ({ text: c.text, is_correct: c.is_correct })),
          })),
        });
      } else {
        await api.patch(`/quizzes/${quizId}/`, meta);

        for (const choiceId of deletedChoiceIds) {
          await api.delete(`/choices/${choiceId}/`);
        }
        for (const questionId of deletedQuestionIds) {
          await api.delete(`/questions/${questionId}/`);
        }

        for (let idx = 0; idx < questions.length; idx++) {
          const q = questions[idx];
          let questionId = q.id;

          if (!questionId) {
            const created = await api.post("/questions/", {
              quiz: quizId,
              text: q.text,
              marks: q.marks,
              order: idx + 1,
            });
            questionId = created.id;
          } else {
            await api.patch(`/questions/${questionId}/`, { text: q.text, marks: q.marks, order: idx + 1 });
          }

          for (const c of q.choices) {
            if (!c.id) {
              await api.post("/choices/", { question: questionId, text: c.text, is_correct: c.is_correct });
            } else {
              await api.patch(`/choices/${c.id}/`, { text: c.text, is_correct: c.is_correct });
            }
          }
        }
      }
      router.push("/quizzes");
    } catch (err) {
      if (err instanceof ApiError) {
        const firstError = Object.values(err.body)[0];
        setError(Array.isArray(firstError) ? firstError[0] : String(firstError) || "Could not save quiz.");
      }
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <p>Loading...</p>;

  return (
    <div>
      <h1>{isNew ? "New Quiz" : "Edit Quiz"}</h1>
      {error && <p className="error">{error}</p>}

      <div className="stat-card" style={{ gap: "10px" }}>
        <label>
          Title
          <input value={title} onChange={(e) => setTitle(e.target.value)} />
        </label>
        <label>
          Instructions
          <input value={instructions} onChange={(e) => setInstructions(e.target.value)} />
        </label>
        <label>
          Class / Subject / Term
          <select value={assignmentId} onChange={(e) => setAssignmentId(e.target.value)}>
            <option value="">Select...</option>
            {assignments.map((a) => (
              <option key={a.id} value={a.id}>
                {a.class_name} — {a.subject_name} — {termLabel(a.term)}
              </option>
            ))}
          </select>
        </label>
        <label>
          Duration (minutes)
          <input
            type="number"
            min={1}
            value={durationMinutes}
            onChange={(e) => setDurationMinutes(Number(e.target.value))}
          />
        </label>
        <label>
          Available from
          <input type="datetime-local" value={availableFrom} onChange={(e) => setAvailableFrom(e.target.value)} />
        </label>
        <label>
          Available until
          <input type="datetime-local" value={availableUntil} onChange={(e) => setAvailableUntil(e.target.value)} />
        </label>
        <label>
          <input type="checkbox" checked={isPublished} onChange={(e) => setIsPublished(e.target.checked)} />{" "}
          Published
        </label>
      </div>

      <h2 style={{ marginTop: "20px" }}>Questions</h2>
      <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
        {questions.map((q, qIdx) => (
          <div key={q.id ?? `new-${qIdx}`} className="stat-card" style={{ gap: "10px" }}>
            <div className="announcement-head">
              <strong>Question {qIdx + 1}</strong>
              <button onClick={() => removeQuestion(qIdx)}>Remove</button>
            </div>
            <label>
              Question text
              <input value={q.text} onChange={(e) => updateQuestion(qIdx, { text: e.target.value })} />
            </label>
            <label>
              Marks
              <input
                type="number"
                min={1}
                value={q.marks}
                onChange={(e) => updateQuestion(qIdx, { marks: Number(e.target.value) })}
              />
            </label>

            <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
              {q.choices.map((c, cIdx) => (
                <div key={c.id ?? `new-${cIdx}`} className="inline-form" style={{ boxShadow: "none", padding: 0, border: "none" }}>
                  <input
                    type="radio"
                    name={`correct-${qIdx}`}
                    checked={c.is_correct}
                    onChange={() => setCorrectChoice(qIdx, cIdx)}
                  />
                  <input
                    style={{ flex: 1 }}
                    value={c.text}
                    placeholder={`Choice ${cIdx + 1}`}
                    onChange={(e) => updateChoice(qIdx, cIdx, { text: e.target.value })}
                  />
                  <button onClick={() => removeChoice(qIdx, cIdx)}>×</button>
                </div>
              ))}
              <button onClick={() => addChoice(qIdx)}>Add Choice</button>
            </div>
          </div>
        ))}
      </div>

      <div className="inline-form" style={{ marginTop: "14px", boxShadow: "none", padding: 0, border: "none" }}>
        <button onClick={addQuestion}>Add Question</button>
        <button onClick={handleSave} disabled={saving}>
          {saving ? "Saving..." : "Save Quiz"}
        </button>
      </div>
    </div>
  );
}