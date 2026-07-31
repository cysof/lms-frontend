"use client";

import { useEffect, useState, FormEvent } from "react";
import Link from "next/link";
import { api, ApiError } from "@/lib/api";

interface Assignment {
  id: number;
  school_class: number;
  subject: number;
  term: number;
  class_name: string;
  subject_name: string;
  title: string;
  due_date: string;
  max_score: number;
  submission_count: number;
  is_past_due: boolean;
}

interface TeachingAssignment {
  id: number;
  school_class: number;
  class_name: string;
  subject: number;
  subject_name: string;
  term: number;
}

export default function TeacherAssignmentsPage() {
  const [teaching, setTeaching] = useState<TeachingAssignment[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [form, setForm] = useState({
    title: "", instructions: "", school_class: "", subject: "", term: "",
    max_score: "100", due_date: "",
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  function loadAll() {
    setLoading(true);
    Promise.all([
      api.get("/academics/class-subject-teachers/"),
      api.get("/assignments/"),
    ]).then(([t, a]) => {
      setTeaching(t.results ?? t);
      setAssignments(a.results ?? a);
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
      await api.post("/assignments/", {
        title: form.title,
        instructions: form.instructions,
        school_class: Number(form.school_class),
        subject: Number(form.subject),
        term: Number(form.term),
        max_score: Number(form.max_score),
        due_date: form.due_date,
      });
      setForm({ title: "", instructions: "", school_class: "", subject: "", term: "", max_score: "100", due_date: "" });
      loadAll();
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
      <h1>Assignments</h1>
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
          <textarea required value={form.instructions} onChange={(e) => setForm({ ...form, instructions: e.target.value })} />
        </label>
        <label>Max Score
          <input type="number" min={1} required value={form.max_score} onChange={(e) => setForm({ ...form, max_score: e.target.value })} />
        </label>
        <label>Due Date
          <input type="datetime-local" required value={form.due_date} onChange={(e) => setForm({ ...form, due_date: e.target.value })} />
        </label>
        <button type="submit" disabled={submitting}>{submitting ? "Creating..." : "Create Assignment"}</button>
      </form>

      <table className="data-table">
        <thead><tr><th>Title</th><th>Class</th><th>Subject</th><th>Due</th><th>Submissions</th><th></th></tr></thead>
        <tbody>
          {assignments.map((a) => (
            <tr key={a.id}>
              <td>{a.title}</td>
              <td>{a.class_name}</td>
              <td>{a.subject_name}</td>
              <td>{new Date(a.due_date).toLocaleString()} {a.is_past_due && <span className="tag">Past due</span>}</td>
              <td>{a.submission_count}</td>
              <td><Link href={`/teacher/assignments/${a.id}`} className="btn">View submissions</Link></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}