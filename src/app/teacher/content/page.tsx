"use client";

import { useEffect, useState, FormEvent } from "react";
import { api, ApiError } from "@/lib/api";

interface Assignment {
  id: number;
  school_class: number;
  class_name: string;
  subject: number;
  subject_name: string;
  term: number;
}

interface ContentItem {
  id: number;
  title: string;
  description: string;
  content_type: string;
  file_url: string | null;
  video_url: string;
  external_link: string;
  class_name: string;
  subject_name: string;
  created_at: string;
}

const CONTENT_TYPES = [
  { value: "NOTE", label: "Note / Document" },
  { value: "VIDEO", label: "Video Link" },
  { value: "LINK", label: "External Link" },
];

export default function TeacherContentPage() {
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [items, setItems] = useState<ContentItem[]>([]);
  const [form, setForm] = useState({
    title: "", description: "", content_type: "NOTE",
    school_class: "", subject: "", term: "",
    video_url: "", external_link: "",
  });
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  function loadAll() {
    setLoading(true);
    Promise.all([
      api.get("/academics/class-subject-teachers/"),
      api.get("/content/items/"),
    ]).then(([a, c]) => {
      setAssignments(a.results ?? a);
      setItems(c.results ?? c);
    }).finally(() => setLoading(false));
  }

  useEffect(() => { loadAll(); }, []);

  // When a teacher picks a class+subject combo, derive the term automatically
  // since each assignment row already carries its own term.
  function handleAssignmentPick(assignmentId: string) {
    const picked = assignments.find((a) => String(a.id) === assignmentId);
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
      // File uploads need multipart/form-data, not JSON — build FormData directly.
      const body = new FormData();
      body.append("title", form.title);
      body.append("description", form.description);
      body.append("content_type", form.content_type);
      body.append("school_class", form.school_class);
      body.append("subject", form.subject);
      body.append("term", form.term);
      if (form.content_type === "VIDEO") body.append("video_url", form.video_url);
      if (form.content_type === "LINK") body.append("external_link", form.external_link);
      if (form.content_type === "NOTE" && file) body.append("file", file);

      const token = localStorage.getItem("access_token");
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/content/items/`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body,
      });

      if (!res.ok) {
        const errBody = await res.json().catch(() => ({}));
        throw new ApiError(res.status, errBody);
      }

      setForm({
        title: "", description: "", content_type: "NOTE",
        school_class: "", subject: "", term: "",
        video_url: "", external_link: "",
      });
      setFile(null);
      loadAll();
    } catch (err) {
      if (err instanceof ApiError) {
        const firstError = Object.values(err.body)[0];
        setError(Array.isArray(firstError) ? firstError[0] : String(firstError));
      } else {
        setError("Failed to upload content.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(id: number) {
    await api.delete(`/content/items/${id}/`);
    loadAll();
  }

  if (loading) return <p>Loading...</p>;

  return (
    <div>
      <h1>Content</h1>
      <p className="hint">Upload notes, videos, or links for the classes and subjects you're assigned to teach.</p>
      {error && <p className="error">{error}</p>}

      <form onSubmit={handleSubmit} className="form-grid">
        <label>Class & Subject
          <select
            required
            onChange={(e) => handleAssignmentPick(e.target.value)}
          >
            <option value="">-- Select --</option>
            {assignments.map((a) => (
              <option key={a.id} value={a.id}>{a.subject_name} — {a.class_name}</option>
            ))}
          </select>
        </label>

        <label>Title
          <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
        </label>

        <label>Description
          <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
        </label>

        <label>Content Type
          <select value={form.content_type} onChange={(e) => setForm({ ...form, content_type: e.target.value })}>
            {CONTENT_TYPES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
          </select>
        </label>

        {form.content_type === "NOTE" && (
          <label>File
            <input type="file" required onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
          </label>
        )}
        {form.content_type === "VIDEO" && (
          <label>Video URL
            <input type="url" required value={form.video_url} onChange={(e) => setForm({ ...form, video_url: e.target.value })} />
          </label>
        )}
        {form.content_type === "LINK" && (
          <label>External Link
            <input type="url" required value={form.external_link} onChange={(e) => setForm({ ...form, external_link: e.target.value })} />
          </label>
        )}

        <button type="submit" disabled={submitting}>{submitting ? "Uploading..." : "Upload"}</button>
      </form>

      <table className="data-table">
        <thead><tr><th>Title</th><th>Type</th><th>Class</th><th>Subject</th><th></th></tr></thead>
        <tbody>
          {items.map((item) => (
            <tr key={item.id}>
              <td>{item.title}</td>
              <td>{item.content_type}</td>
              <td>{item.class_name}</td>
              <td>{item.subject_name}</td>
              <td><button onClick={() => handleDelete(item.id)}>Delete</button></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}