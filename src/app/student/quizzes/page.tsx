"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";

interface Quiz {
  id: number;
  title: string;
  class_name: string;
  subject_name: string;
  duration_minutes: number;
  total_marks: number;
  attempt_status: "not_started" | "in_progress" | "submitted";
  my_score: number | null;
}

const STATUS_LABEL: Record<Quiz["attempt_status"], string> = {
  not_started: "Not started",
  in_progress: "In progress",
  submitted: "Submitted",
};

export default function StudentQuizzesPage() {
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get("/quizzes/")
      .then((data) => setQuizzes(data.results ?? data))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <p>Loading...</p>;

  return (
    <div>
      <h1>Quizzes</h1>

      {quizzes.length === 0 ? (
        <p>No quizzes available for your class yet.</p>
      ) : (
        <table className="data-table">
          <thead>
            <tr>
              <th>Title</th>
              <th>Subject</th>
              <th>Duration</th>
              <th>Marks</th>
              <th>Status</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {quizzes.map((q) => (
              <tr key={q.id}>
                <td>{q.title}</td>
                <td>{q.subject_name}</td>
                <td>{q.duration_minutes} min</td>
                <td>
                  {q.attempt_status === "submitted" && q.my_score !== null
                    ? `${q.my_score} / ${q.total_marks}`
                    : `${q.total_marks} total`}
                </td>
                <td>{STATUS_LABEL[q.attempt_status]}</td>
                <td>
                  <Link href={`/student/quizzes/${q.id}`} className="btn">
                    {q.attempt_status === "submitted" ? "View result" : "Take quiz"}
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}