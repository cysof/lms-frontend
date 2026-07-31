"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { api, ApiError } from "@/lib/api";

interface Submission {
  id: number;
  student_name: string;
  file: string | null;
  text_response: string;
  submitted_at: string;
  is_late: boolean;
  score: number | null;
  feedback: string;
  max_score: number;
}

interface Assignment {
  id: number;
  title: string;
  instructions: string;
  max_score: number;
}

export default function AssignmentSubmissionsPage() {
  const params = useParams();
  const assignmentId = params.id as string;

  const [assignment, setAssignment] = useState<Assignment | null>(null);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [grading, setGrading] = useState<Record<number, { score: string; feedback: string }>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  function loadAll() {
    setLoading(true);
    Promise.all([
      api.get(`/assignments/${assignmentId}/`),
      api.get(`/submissions/?assignment=${assignmentId}`),
    ]).then(([a, s]) => {
      setAssignment(a);
      const subs: Submission[] = s.results ?? s;
      setSubmissions(subs);
      const initialGrading: Record<number, { score: string; feedback: string }> = {};
      subs.forEach((sub) => {
        initialGrading[sub.id] = {
          score: sub.score?.toString() ?? "",
          feedback: sub.feedback ?? "",
        };
      });
      setGrading(initialGrading);
    }).finally(() => setLoading(false));
  }

  useEffect(() => { loadAll(); }, [assignmentId]);

  async function handleGrade(submissionId: number) {
    setError("");
    const entry = grading[submissionId];
    try {
      await api.patch(`/submissions/${submissionId}/grade/`, {
        score: entry.score ? Number(entry.score) : null,
        feedback: entry.feedback,
      });
      loadAll();
    } catch (err) {
      if (err instanceof ApiError) {
        const firstError = Object.values(err.body)[0];
        setError(Array.isArray(firstError) ? firstError[0] : String(firstError));
      }
    }
  }

  if (loading) return <p>Loading...</p>;
  if (!assignment) return <p>Assignment not found.</p>;

  return (
    <div>
      <h1>{assignment.title}</h1>
      <p className="hint">{assignment.instructions}</p>
      {error && <p className="error">{error}</p>}

      {submissions.length === 0 ? (
        <p>No submissions yet.</p>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
          {submissions.map((sub) => (
            <div key={sub.id} className="stat-card" style={{ gap: "10px" }}>
              <div className="announcement-head">
                <strong>{sub.student_name}</strong>
                {sub.is_late && <span className="tag">Late</span>}
              </div>
              <small>Submitted {new Date(sub.submitted_at).toLocaleString()}</small>

              {sub.text_response && <p>{sub.text_response}</p>}
              {sub.file && (
                <a href={sub.file} target="_blank" rel="noreferrer">View attached file</a>
              )}

              <div className="inline-form" style={{ marginTop: "10px", boxShadow: "none", padding: 0, border: "none" }}>
                <label>
                  Score (/{sub.max_score})
                  <input
                    type="number"
                    min={0}
                    max={sub.max_score}
                    value={grading[sub.id]?.score ?? ""}
                    onChange={(e) =>
                      setGrading((prev) => ({ ...prev, [sub.id]: { ...prev[sub.id], score: e.target.value } }))
                    }
                  />
                </label>
                <label style={{ flex: 1 }}>
                  Feedback
                  <input
                    value={grading[sub.id]?.feedback ?? ""}
                    onChange={(e) =>
                      setGrading((prev) => ({ ...prev, [sub.id]: { ...prev[sub.id], feedback: e.target.value } }))
                    }
                  />
                </label>
                <button onClick={() => handleGrade(sub.id)}>Save Grade</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}