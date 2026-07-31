"use client";

import { useEffect, useState, FormEvent } from "react";
import { api, ApiError } from "@/lib/api";

interface Session {
  id: number;
  name: string;
  is_current: boolean;
}

interface Term {
  id: number;
  session: number;
  session_name: string;
  name: string;
  is_current: boolean;
  start_date: string | null;
  end_date: string | null;
}

const TERM_NAMES = [
  { value: "FIRST", label: "First Term" },
  { value: "SECOND", label: "Second Term" },
  { value: "THIRD", label: "Third Term" },
];

export default function TermsPage() {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [terms, setTerms] = useState<Term[]>([]);
  const [sessionName, setSessionName] = useState("");
  const [termForm, setTermForm] = useState({ session: "", name: "FIRST", start_date: "", end_date: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  function loadAll() {
    setLoading(true);
    Promise.all([
      api.get("/academics/sessions/"),
      api.get("/academics/terms/"),
    ]).then(([s, t]) => {
      setSessions(s.results ?? s);
      setTerms(t.results ?? t);
    }).finally(() => setLoading(false));
  }

  useEffect(() => { loadAll(); }, []);

  async function handleAddSession(e: FormEvent) {
    e.preventDefault();
    setError("");
    try {
      await api.post("/academics/sessions/", { name: sessionName });
      setSessionName("");
      loadAll();
    } catch (err) {
      if (err instanceof ApiError) setError(String(Object.values(err.body)[0]));
    }
  }

  async function handleAddTerm(e: FormEvent) {
    e.preventDefault();
    setError("");
    try {
      await api.post("/academics/terms/", {
        ...termForm,
        session: Number(termForm.session),
        start_date: termForm.start_date || null,
        end_date: termForm.end_date || null,
      });
      setTermForm({ session: "", name: "FIRST", start_date: "", end_date: "" });
      loadAll();
    } catch (err) {
      if (err instanceof ApiError) setError(String(Object.values(err.body)[0]));
    }
  }

  async function setCurrentTerm(termId: number) {
    await api.patch(`/academics/terms/${termId}/`, { is_current: true });
    loadAll();
  }

  if (loading) return <p>Loading...</p>;

  return (
    <div>
      <h1>Sessions & Terms</h1>
      {error && <p className="error">{error}</p>}

      <section>
        <h2>Sessions</h2>
        <form onSubmit={handleAddSession} className="inline-form">
          <input placeholder="e.g. 2025/2026" required value={sessionName} onChange={(e) => setSessionName(e.target.value)} />
          <button type="submit">+ Add Session</button>
        </form>
        <ul>
          {sessions.map((s) => (
            <li key={s.id}>{s.name} {s.is_current && <strong>(current)</strong>}</li>
          ))}
        </ul>
      </section>

      <section>
        <h2>Terms</h2>
        <form onSubmit={handleAddTerm} className="inline-form">
          <select required value={termForm.session} onChange={(e) => setTermForm({ ...termForm, session: e.target.value })}>
            <option value="">-- Session --</option>
            {sessions.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
          <select value={termForm.name} onChange={(e) => setTermForm({ ...termForm, name: e.target.value })}>
            {TERM_NAMES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
          </select>
          <input type="date" value={termForm.start_date} onChange={(e) => setTermForm({ ...termForm, start_date: e.target.value })} />
          <input type="date" value={termForm.end_date} onChange={(e) => setTermForm({ ...termForm, end_date: e.target.value })} />
          <button type="submit">+ Add Term</button>
        </form>

        <table className="data-table">
          <thead><tr><th>Term</th><th>Session</th><th>Dates</th><th>Status</th><th></th></tr></thead>
          <tbody>
            {terms.map((t) => (
              <tr key={t.id}>
                <td>{t.name}</td>
                <td>{t.session_name}</td>
                <td>{t.start_date ?? "—"} to {t.end_date ?? "—"}</td>
                <td>{t.is_current ? "Current" : "—"}</td>
                <td>{!t.is_current && <button onClick={() => setCurrentTerm(t.id)}>Set current</button>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}