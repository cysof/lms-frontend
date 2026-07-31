"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api, ApiError } from "@/lib/api";

interface QuizListItem {
  id: number;
  title: string;
  class_name: string;
  subject_name: string;
  duration_minutes: number;
  is_published: boolean;
  question_count: number;
  total_marks: number;
}

export default function QuizzesPage() {
  const [quizzes, setQuizzes] = useState<QuizListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  function load() {
    setLoading(true);
    api
      .get("/quizzes/")
      .then((data) => setQuizzes(data.results ?? data))
      .catch((err) => {
        if (err instanceof ApiError) setError(err.body?.detail || "Failed to load quizzes.");
      })
      .finally(() => setLoading(false));
  }

  useEffect(() => { load(); }, []);

  async function togglePublish(quiz: QuizListItem) {
    setError("");
    try {
      await api.patch(`/quizzes/${quiz.id}/`, { is_published: !quiz.is_published });
      load();
    } catch (err) {
      if (err instanceof ApiError) setError(err.body?.detail || "Could not update quiz.");
    }
  }

  if (loading) return <p>Loading...</p>;

  return (
    <div>
      <div className="announcement-head">
        <h1>Quizzes</h1>
        <Link href="/quizzes/new">
          <button>New Quiz</button>
        </Link>
      </div>
      {error && <p className="error">{error}</p>}

      {quizzes.length === 0 ? (
        <p>No quizzes yet.</p>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
          {quizzes.map((quiz) => (
            <div key={quiz.id} className="stat-card" style={{ gap: "8px" }}>
              <div className="announcement-head">
                <strong>{quiz.title}</strong>
                <span className="tag">{quiz.is_published ? "Published" : "Draft"}</span>
              </div>
              <small>
                {quiz.class_name} · {quiz.subject_name} · {quiz.duration_minutes} min ·{" "}
                {quiz.question_count} question{quiz.question_count === 1 ? "" : "s"} ·{" "}
                {quiz.total_marks} marks
              </small>
              <div className="inline-form" style={{ marginTop: "6px", boxShadow: "none", padding: 0, border: "none" }}>
                <Link href={`/quizzes/${quiz.id}`}>
                  <button>Edit</button>
                </Link>
                <button onClick={() => togglePublish(quiz)}>
                  {quiz.is_published ? "Unpublish" : "Publish"}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}