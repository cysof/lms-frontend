"use client";

import { useEffect, useState, FormEvent } from "react";
import { api, ApiError } from "@/lib/api";

interface Subject {
  id: number;
  name: string;
  code: string;
}

export default function SubjectsPage() {
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  function loadSubjects() {
    setLoading(true);
    api.get("/academics/subjects/").then((data) => setSubjects(data.results ?? data)).finally(() => setLoading(false));
  }

  useEffect(() => { loadSubjects(); }, []);

  async function handleAdd(e: FormEvent) {
    e.preventDefault();
    setError("");
    try {
      await api.post("/academics/subjects/", { name, code });
      setName(""); setCode("");
      loadSubjects();
    } catch (err) {
      if (err instanceof ApiError) {
        const firstError = Object.values(err.body)[0];
        setError(Array.isArray(firstError) ? firstError[0] : String(firstError));
      }
    }
  }

  return (
    <div>
      <h1>Subjects</h1>

      <form onSubmit={handleAdd} className="inline-form">
        <input placeholder="Subject name (e.g. Mathematics)" required value={name} onChange={(e) => setName(e.target.value)} />
        <input placeholder="Code (e.g. MTH)" required value={code} onChange={(e) => setCode(e.target.value)} />
        <button type="submit">+ Add Subject</button>
      </form>
      {error && <p className="error">{error}</p>}

      {loading ? <p>Loading...</p> : (
        <table className="data-table">
          <thead><tr><th>Name</th><th>Code</th></tr></thead>
          <tbody>
            {subjects.map((s) => <tr key={s.id}><td>{s.name}</td><td>{s.code}</td></tr>)}
          </tbody>
        </table>
      )}
    </div>
  );
}