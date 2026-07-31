"use client";

import { useEffect, useState, FormEvent } from "react";
import { useParams } from "next/navigation";
import { api, ApiError } from "@/lib/api";

interface Assignment {
  id: number;
  title: string;
  instructions: string;
  max_score: number;
  due_date: string;
  is_past_due: boolean;
}

interface Submission {
  id: number;
  file: string | null;
  text_response: string;
  submitted_at: string;
  is_late: boolean;
  score: number | null;
  feedback: string;
}

export default function StudentAssignmentDetailPage() {
  const params = useParams();
  const assignmentId = params.id as string;

  const [assignment, setAssignment] = useState<Assignment | null>(null);
  const [submission, setSubmission] = useState<Submission | null>(null);
  const [textResponse, setTextResponse] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  function loadAll() {
    setLoading(true);
    Promise.all([
      api.get(`/assignments/${assignmentId}/`),
      api.get(`/submissions/?assignment=${assignmentId}`),
    ]).then(([a, s]) => {
      setAssignment(a);
      const subs: Submission[] = s.results ?? s;
      setSubmission(subs[0] ?? null);
    }).finally(() => setLoading(false));
  }

  useEffect(() => { loadAll(); }, [assignmentId]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const body = new FormData();
      body.append("assignment", assignmentId);
      body.append("text_response", textResponse);
      if (file) body.append("file", file);

      const token = localStorage.getItem("access_token");
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/submissions/`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body,
      });

      if (!res.ok) {
        const errBody = await res.json().catch(() => ({}));
        throw new ApiError(res.status, errBody);
      }

      loadAll();
    } catch (err) {
      if (err instanceof ApiError) {
        const firstError = Object.values(err.body)[0];
        setError(Array.isArray(firstError) ? firstError[0] : String(firstError));
      } else {
        setError("Failed to submit assignment.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) return <p>Loading...</p>;
  if (!assignment) return <p>Assignment not found.</p>;

  return (
    <div>
      <h1>{assignment.title}</h1>
      <p className="hint">{assignment.instructions}</p>
      <p>
        Due {new Date(assignment.due_date).toLocaleString()} · Max score: {assignment.max_score}
        {assignment.is_past_due && !submission && <span className="tag" style={{ marginLeft: "8px" }}>Past due</span>}
      </p>
      {error && <p className="error">{error}</p>}

      {submission ? (
        <div className="stat-card" style={{ gap: "10px", maxWidth: "500px" }}>
          <div className="announcement-head">
            <strong>Your submission</strong>
            {submission.is_late && <span className="tag">Late</span>}
          </div>
          {submission.text_response && <p>{submission.text_response}</p>}
          {submission.file && (
            <a href={submission.file} target="_blank" rel="noreferrer">View submitted file</a>
          )}
          <small>Submitted {new Date(submission.submitted_at).toLocaleString()}</small>

          <div style={{ borderTop: "1px solid var(--border)", paddingTop: "10px", marginTop: "4px" }}>
            {submission.score !== null ? (
              <>
                <strong>Score: {submission.score} / {assignment.max_score}</strong>
                {submission.feedback && <p>{submission.feedback}</p>}
              </>
            ) : (
              <p className="hint">Not graded yet.</p>
            )}
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="form-grid">
          <label style={{ gridColumn: "1 / -1" }}>Your response
            <textarea value={textResponse} onChange={(e) => setTextResponse(e.target.value)} />
          </label>
          <label>Attach file (optional)
            <input type="file" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
          </label>
          <button type="submit" disabled={submitting}>{submitting ? "Submitting..." : "Submit Assignment"}</button>
        </form>
      )}
    </div>
  );
}