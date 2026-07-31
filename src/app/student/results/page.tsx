"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";

interface SubjectResult {
  id: number;
  subject_name: string;
  assignment_score: number;
  quiz_score: number;
  exam_score: number;
  total_score: number;
  grade: string;
  teacher_remark: string;
}

interface TermReport {
  id: number;
  term: number;
  average_score: number;
  position: number | null;
  class_teacher_remark: string;
  is_published: boolean;
  generated_at: string;
  subject_results: SubjectResult[];
}

interface Term {
  id: number;
  name: string;
  session_name: string;
}

export default function StudentResultsPage() {
  const [terms, setTerms] = useState<Term[]>([]);
  const [selectedTerm, setSelectedTerm] = useState("");
  const [report, setReport] = useState<TermReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [reportLoading, setReportLoading] = useState(false);

  useEffect(() => {
    api.get("/academics/terms/").then((data) => {
      const list: Term[] = data.results ?? data;
      setTerms(list);
      if (list.length > 0) setSelectedTerm(String(list[0].id));
    }).finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!selectedTerm) return;
    setReportLoading(true);
    api.get(`/results/term-reports/?term=${selectedTerm}`)
      .then((data) => {
        const list: TermReport[] = data.results ?? data;
        setReport(list[0] ?? null);
      })
      .finally(() => setReportLoading(false));
  }, [selectedTerm]);

  if (loading) return <p>Loading...</p>;

  return (
    <div>
      <h1>Results</h1>

      <div className="filter-bar">
        <select value={selectedTerm} onChange={(e) => setSelectedTerm(e.target.value)}>
          {terms.map((t) => (
            <option key={t.id} value={t.id}>{t.name} — {t.session_name}</option>
          ))}
        </select>
      </div>

      {reportLoading ? (
        <p>Loading report...</p>
      ) : !report ? (
        <p>No report available for this term yet.</p>
      ) : (
        <>
          <div className="stat-grid" style={{ marginBottom: "24px" }}>
            <div className="stat-card">
              <span className="stat-value">{report.average_score}</span>
              <span className="stat-label">Average Score</span>
            </div>
            <div className="stat-card">
              <span className="stat-value">{report.position ?? "—"}</span>
              <span className="stat-label">Class Position</span>
            </div>
          </div>

          <table className="data-table">
            <thead>
              <tr>
                <th>Subject</th>
                <th>Assignment</th>
                <th>Quiz</th>
                <th>Exam</th>
                <th>Total</th>
                <th>Grade</th>
              </tr>
            </thead>
            <tbody>
              {report.subject_results.map((r) => (
                <tr key={r.id}>
                  <td>{r.subject_name}</td>
                  <td>{r.assignment_score}</td>
                  <td>{r.quiz_score}</td>
                  <td>{r.exam_score}</td>
                  <td>{r.total_score}</td>
                  <td>{r.grade}</td>
                </tr>
              ))}
            </tbody>
          </table>

          {report.class_teacher_remark && (
            <div className="stat-card" style={{ marginTop: "18px" }}>
              <strong>Class Teacher's Remark</strong>
              <p>{report.class_teacher_remark}</p>
            </div>
          )}
        </>
      )}
    </div>
  );
}