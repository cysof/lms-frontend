"use client";

import { useEffect, useState, FormEvent } from "react";
import { api, ApiError } from "@/lib/api";

interface SchoolClass {
  id: number;
  level: string;
  arm: string;
}

interface Subject {
  id: number;
  name: string;
  code: string;
}

interface Term {
  id: number;
  name: string;
  session_name: string;
  is_current: boolean;
}

interface TeacherOption {
  id: number; // this is the User id
  first_name: string;
  last_name: string;
  role: string;
}

interface Assignment {
  id: number;
  school_class: number;
  class_name: string;
  subject: number;
  subject_name: string;
  teacher: number; // TeacherProfile id
  teacher_name: string;
  term: number;
}

export default function AssignmentsSetupPage() {
  const [classes, setClasses] = useState<SchoolClass[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [terms, setTerms] = useState<Term[]>([]);
  const [teacherProfiles, setTeacherProfiles] = useState<{ id: number; name: string }[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);

  const [form, setForm] = useState({ school_class: "", subject: "", teacher: "", term: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  function loadAll() {
    setLoading(true);
    Promise.all([
      api.get("/academics/classes/"),
      api.get("/academics/subjects/"),
      api.get("/academics/terms/"),
      api.get("/academics/class-subject-teachers/"),
    ]).then(([c, s, t, a]) => {
      setClasses(c.results ?? c);
      setSubjects(s.results ?? s);
      setTerms(t.results ?? t);
      setAssignments(a.results ?? a);

      // Default term to the current one, if set
      const termList: Term[] = t.results ?? t;
      const current = termList.find((term) => term.is_current);
      if (current) setForm((prev) => ({ ...prev, term: String(current.id) }));
    }).finally(() => setLoading(false));
  }

  useEffect(() => { loadAll(); }, []);

  // Teacher list comes from admin/users (User records), but assignment needs TeacherProfile id.
  // Simplest reliable source: derive from existing users filtered to TEACHER role, then match
  // against teacher_profile via a dedicated lightweight fetch per teacher isn't ideal —
  // instead we fetch users?role=TEACHER and expect the backend to expose teacher_profile.id.
  // If your UserSerializer doesn't include it, see the note below the component.
  useEffect(() => {
    api.get("/admin/users/?role=TEACHER").then((data) => {
      const list = data.results ?? data;
      setTeacherProfiles(
        list.map((t: any) => ({
          id: t.teacher_profile_id ?? t.id, // fallback if not annotated
          name: `${t.first_name} ${t.last_name}`,
        }))
      );
    });
  }, []);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    try {
      await api.post("/academics/class-subject-teachers/", {
        school_class: Number(form.school_class),
        subject: Number(form.subject),
        teacher: Number(form.teacher),
        term: Number(form.term),
      });
      setForm((prev) => ({ ...prev, subject: "", teacher: "" }));
      loadAll();
    } catch (err) {
      if (err instanceof ApiError) {
        const firstError = Object.values(err.body)[0];
        setError(Array.isArray(firstError) ? firstError[0] : String(firstError));
      }
    }
  }

  async function handleDelete(id: number) {
    await api.delete(`/academics/class-subject-teachers/${id}/`);
    loadAll();
  }

  if (loading) return <p>Loading...</p>;

  return (
    <div>
      <h1>Teacher Assignments</h1>
      <p className="hint">Assign a teacher to teach a subject in a class for a term. This controls what content, assignments, and quizzes each teacher can create and see.</p>
      {error && <p className="error">{error}</p>}

      <form onSubmit={handleSubmit} className="inline-form">
        <select required value={form.school_class} onChange={(e) => setForm({ ...form, school_class: e.target.value })}>
          <option value="">-- Class --</option>
          {classes.map((c) => <option key={c.id} value={c.id}>{c.level} {c.arm}</option>)}
        </select>

        <select required value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })}>
          <option value="">-- Subject --</option>
          {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>

        <select required value={form.teacher} onChange={(e) => setForm({ ...form, teacher: e.target.value })}>
          <option value="">-- Teacher --</option>
          {teacherProfiles.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
        </select>

        <select required value={form.term} onChange={(e) => setForm({ ...form, term: e.target.value })}>
          <option value="">-- Term --</option>
          {terms.map((t) => <option key={t.id} value={t.id}>{t.name} - {t.session_name}</option>)}
        </select>

        <button type="submit">+ Assign</button>
      </form>

      <table className="data-table">
        <thead><tr><th>Class</th><th>Subject</th><th>Teacher</th><th></th></tr></thead>
        <tbody>
          {assignments.map((a) => (
            <tr key={a.id}>
              <td>{a.class_name}</td>
              <td>{a.subject_name}</td>
              <td>{a.teacher_name}</td>
              <td><button onClick={() => handleDelete(a.id)}>Remove</button></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}