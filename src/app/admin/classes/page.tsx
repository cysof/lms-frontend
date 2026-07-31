"use client";

import { useEffect, useState, FormEvent } from "react";
import { api, ApiError } from "@/lib/api";

interface SchoolClass {
  id: number;
  level: string;
  arm: string;
  student_count: number;
}

const LEVELS = ["JSS1", "JSS2", "JSS3", "SS1", "SS2", "SS3"];

export default function ClassesPage() {
  const [classes, setClasses] = useState<SchoolClass[]>([]);
  const [level, setLevel] = useState("JSS1");
  const [arm, setArm] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  function loadClasses() {
    setLoading(true);
    api.get("/academics/classes/").then((data) => setClasses(data.results ?? data)).finally(() => setLoading(false));
  }

  useEffect(() => { loadClasses(); }, []);

  async function handleAdd(e: FormEvent) {
    e.preventDefault();
    setError("");
    try {
      await api.post("/academics/classes/", { level, arm });
      setArm("");
      loadClasses();
    } catch (err) {
      if (err instanceof ApiError) {
        const firstError = Object.values(err.body)[0];
        setError(Array.isArray(firstError) ? firstError[0] : String(firstError));
      }
    }
  }

  return (
    <div>
      <h1>Classes</h1>

      <form onSubmit={handleAdd} className="inline-form">
        <select value={level} onChange={(e) => setLevel(e.target.value)}>
          {LEVELS.map((l) => <option key={l} value={l}>{l}</option>)}
        </select>
        <input placeholder="Arm (e.g. A, Gold)" required value={arm} onChange={(e) => setArm(e.target.value)} />
        <button type="submit">+ Add Class</button>
      </form>
      {error && <p className="error">{error}</p>}

      {loading ? <p>Loading...</p> : (
        <table className="data-table">
          <thead><tr><th>Class</th><th>Students</th></tr></thead>
          <tbody>
            {classes.map((c) => (
              <tr key={c.id}><td>{c.level} {c.arm}</td><td>{c.student_count}</td></tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}