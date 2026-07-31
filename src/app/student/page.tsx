"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";

interface Assignment {
  id: number;
  title: string;
  subject_name: string;
  due_date: string;
  is_past_due: boolean;
}

interface Quiz {
  id: number;
  title: string;
  subject_name: string;
  attempt_status: string;
}

interface Announcement {
  id: number;
  title: string;
  is_pinned: boolean;
}

export default function StudentOverview() {
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get("/assignments/"),
      api.get("/quizzes/"),
      api.get("/announcements/"),
    ]).then(([a, q, an]) => {
      setAssignments((a.results ?? a).filter((x: Assignment) => !x.is_past_due).slice(0, 5));
      setQuizzes((q.results ?? q).filter((x: Quiz) => x.attempt_status === "not_started").slice(0, 5));
      setAnnouncements((an.results ?? an).slice(0, 3));
    }).finally(() => setLoading(false));
  }, []);

  if (loading) return <p>Loading...</p>;

  return (
    <div>
      <h1>Overview</h1>

      <h2>Upcoming Assignments</h2>
      {assignments.length === 0 ? <p>Nothing due right now.</p> : (
        <ul className="announcement-list">
          {assignments.map((a) => (
            <li key={a.id}>
              <div className="announcement-head">
                <strong>{a.title}</strong>
                <span className="tag">{a.subject_name}</span>
              </div>
              <small>Due {new Date(a.due_date).toLocaleString()}</small>
            </li>
          ))}
        </ul>
      )}

      <h2>Quizzes Not Yet Taken</h2>
      {quizzes.length === 0 ? <p>No pending quizzes.</p> : (
        <ul className="announcement-list">
          {quizzes.map((q) => (
            <li key={q.id}>
              <div className="announcement-head">
                <strong>{q.title}</strong>
                <span className="tag">{q.subject_name}</span>
              </div>
            </li>
          ))}
        </ul>
      )}

      <h2>Recent Announcements</h2>
      {announcements.length === 0 ? <p>No announcements yet.</p> : (
        <ul className="announcement-list">
          {announcements.map((a) => (
            <li key={a.id} className={a.is_pinned ? "pinned" : ""}>
              <strong>{a.title}</strong>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}