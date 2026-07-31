"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";

interface Assignment {
  id: number;
  title: string;
  subject_name: string;
  due_date: string;
  max_score: number;
  is_past_due: boolean;
}

interface Submission {
  id: number;
  assignment: number;
  score: number | null;
  submitted_at: string;
}

export default function StudentAssignmentsPage() {
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get("/assignments/"),
      api.get("/submissions/"),
    ]).then(([a, s]) => {
      setAssignments(a.results ?? a);
      setSubmissions(s.results ?? s);
    }).finally(() => setLoading(false));
  }, []);

  function submissionFor(assignmentId: number) {
    return submissions.find((s) => s.assignment === assignmentId);
  }

  if (loading) return <p>Loading...</p>;

  return (
    <div>
      <h1>Assignments</h1>

      {assignments.length === 0 ? (
        <p>No assignments yet for your class.</p>
      ) : (
        <table className="data-table">
          <thead>
            <tr>
              <th>Title</th>
              <th>Subject</th>
              <th>Due</th>
              <th>Status</th>
              <th>Score</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {assignments.map((a) => {
              const sub = submissionFor(a.id);
              return (
                <tr key={a.id}>
                  <td>{a.title}</td>
                  <td>{a.subject_name}</td>
                  <td>
                    {new Date(a.due_date).toLocaleString()}{" "}
                    {a.is_past_due && !sub && <span className="tag">Past due</span>}
                  </td>
                  <td>{sub ? "Submitted" : "Not submitted"}</td>
                  <td>{sub?.score !== undefined && sub?.score !== null ? `${sub.score} / ${a.max_score}` : "—"}</td>
                  <td>
                    <Link href={`/student/assignments/${a.id}`} className="btn">
                      {sub ? "View" : "Submit"}
                    </Link>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </div>
  );
}