"use client";

import { useEffect, useState, FormEvent } from "react";
import { api, ApiError } from "@/lib/api";

interface SchoolClass {
  id: number;
  level: string;
  arm: string;
}

interface Announcement {
  id: number;
  title: string;
  body: string;
  audience: string;
  class_name: string | null;
  posted_by_name: string;
  is_pinned: boolean;
  created_at: string;
}

const AUDIENCES = [
  { value: "ALL", label: "Everyone" },
  { value: "TEACHERS", label: "Teachers Only" },
  { value: "STUDENTS", label: "Students Only" },
  { value: "CLASS", label: "Specific Class" },
];

export default function AnnouncementsPage() {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [classes, setClasses] = useState<SchoolClass[]>([]);
  const [form, setForm] = useState({
    title: "", body: "", audience: "ALL", school_class: "", is_pinned: false,
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  function loadAll() {
    setLoading(true);
    Promise.all([
      api.get("/announcements/"),
      api.get("/academics/classes/"),
    ]).then(([a, c]) => {
      setAnnouncements(a.results ?? a);
      setClasses(c.results ?? c);
    }).finally(() => setLoading(false));
  }

  useEffect(() => { loadAll(); }, []);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    try {
      await api.post("/announcements/", {
        ...form,
        school_class: form.audience === "CLASS" ? Number(form.school_class) : null,
      });
      setForm({ title: "", body: "", audience: "ALL", school_class: "", is_pinned: false });
      loadAll();
    } catch (err) {
      if (err instanceof ApiError) {
        const firstError = Object.values(err.body)[0];
        setError(Array.isArray(firstError) ? firstError[0] : String(firstError));
      }
    }
  }

  async function handleDelete(id: number) {
    await api.delete(`/announcements/${id}/`);
    loadAll();
  }

  return (
    <div>
      <h1>Announcements</h1>
      {error && <p className="error">{error}</p>}

      <form onSubmit={handleSubmit} className="form-grid">
        <label>Title
          <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
        </label>
        <label>Body
          <textarea required value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} />
        </label>
        <label>Audience
          <select value={form.audience} onChange={(e) => setForm({ ...form, audience: e.target.value })}>
            {AUDIENCES.map((a) => <option key={a.value} value={a.value}>{a.label}</option>)}
          </select>
        </label>
        {form.audience === "CLASS" && (
          <label>Class
            <select required value={form.school_class} onChange={(e) => setForm({ ...form, school_class: e.target.value })}>
              <option value="">-- Select class --</option>
              {classes.map((c) => <option key={c.id} value={c.id}>{c.level} {c.arm}</option>)}
            </select>
          </label>
        )}
        <label className="checkbox-label">
          <input type="checkbox" checked={form.is_pinned} onChange={(e) => setForm({ ...form, is_pinned: e.target.checked })} />
          Pin to top
        </label>
        <button type="submit">Post Announcement</button>
      </form>

      {loading ? <p>Loading...</p> : (
        <ul className="announcement-list">
          {announcements.map((a) => (
            <li key={a.id} className={a.is_pinned ? "pinned" : ""}>
              <div className="announcement-head">
                <strong>{a.title}</strong>
                <span className="tag">{a.audience === "CLASS" ? a.class_name : a.audience}</span>
              </div>
              <p>{a.body}</p>
              <small>By {a.posted_by_name} · {new Date(a.created_at).toLocaleDateString()}</small>
              <button onClick={() => handleDelete(a.id)}>Delete</button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}