"use client";

import { useEffect, useState, FormEvent } from "react";
import Link from "next/link";
import { api, ApiError } from "@/lib/api";

interface TeachingAssignment {
  id: number;
  school_class: number;
  class_name: string;
  subject: number;
  subject_name: string;
  term: number;
}

interface Quiz {
  id: number;
  title: string;
  class_name: string;
  subject_name: string;
  duration_minutes: number;
  is_published: boolean;
  question_count: number;
  total_marks: number;
}

export default function TeacherQuizzesPage() {
  const [teaching, setTeaching] = useState<TeachingAssignment[]>([]);
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [form, setForm] = useState({
    title: "", instructions: "", school_class: "", subject: "", term: "",
    duration_minutes: "30",
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  function loadAll() {
    setLoading(true);
    Promise.all([
      api.get("/academics/class-subject-teachers/"),
      api.get("/quizzes/"),
    ]).then(([t, q]) => {
      setTeaching(t.results ?? t);
      setQuizzes(q.results ?? q);
    }).finally(() => setLoading(false));
  }

  useEffect(() => { loadAll(); }, []);

  function handlePick(id: string) {
    const picked = teaching.find((t) => String(t.id) === id);
    if (picked) {
      setForm((prev) => ({
        ...prev,
        school_class: String(picked.school_class),
        subject: String(picked.subject),
        term: String(picked.term),
      }));
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      // Create the quiz shell first — questions get added on the detail/builder page next.
      const quiz = await api.post("/quizzes/", {
        title: form.title,
        instructions: form.instructions,
        school_class: Number(form.school_class),
        subject: Number(form.subject),
        term: Number(form.term),
        duration_minutes: Number(form.duration_minutes),
        is_published: false,
      });
      window.location.href = `/teacher/quizzes/${quiz.id}`;
    } catch (err) {
      if (err instanceof ApiError) {
        const firstError = Object.values(err.body)[0];
        setError(Array.isArray(firstError) ? firstError[0] : String(firstError));
      }
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) return <p>Loading...</p>;

  return (
    <div>
      <h1>Quizzes</h1>
      {error && <p className="error">{error}</p>}

      <form onSubmit={handleSubmit} className="form-grid">
        <label>Class & Subject
          <select required onChange={(e) => handlePick(e.target.value)}>
            <option value="">-- Select --</option>
            {teaching.map((t) => (
              <option key={t.id} value={t.id}>{t.subject_name} — {t.class_name}</option>
            ))}
          </select>
        </label>
        <label>Title
          <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
        </label>
        <label>Instructions
          <textarea value={form.instructions} onChange={(e) => setForm({ ...form, instructions: e.target.value })} />
        </label>
        <label>Duration (minutes)
          <input type="number" min={1} required value={form.duration_minutes} onChange={(e) => setForm({ ...form, duration_minutes: e.target.value })} />
        </label>
        <button type="submit" disabled={submitting}>{submitting ? "Creating..." : "Create Quiz & Add Questions"}</button>
      </form>

      <table className="data-table">
        <thead><tr><th>Title</th><th>Class</th><th>Subject</th><th>Questions</th><th>Marks</th><th>Status</th><th></th></tr></thead>
        <tbody>
          {quizzes.map((q) => (
            <tr key={q.id}>
              <td>{q.title}</td>
              <td>{q.class_name}</td>
              <td>{q.subject_name}</td>
              <td>{q.question_count}</td>
              <td>{q.total_marks}</td>
              <td>{q.is_published ? "Published" : "Draft"}</td>
              <td><Link href={`/teacher/quizzes/${q.id}`} className="btn">Manage</Link></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}