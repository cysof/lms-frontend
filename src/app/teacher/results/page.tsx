"use client";

import { useEffect, useState } from "react";
import { api, ApiError } from "@/lib/api";

interface TeachingAssignment {
  id: number;
  school_class: number;
  class_name: string;
  subject: number;
  subject_name: string;
  term: number;
}

interface RosterStudent {
  id: number; // StudentProfile id
  full_name: string;
  admission_number: string;
}

interface SubjectResult {
  id: number;
  student: number;
  assignment_score: number;
  quiz_score: number;
  exam_score: number;
  total_score: number;
  grade: string;
  teacher_remark: string;
}

interface RowState {
  resultId: number | null;
  assignment_score: number;
  quiz_score: number;
  exam_score: string;
  total_score: number;
  grade: string;
  teacher_remark: string;
  saving: boolean;
}

export default function TeacherResultsPage() {
  const [teaching, setTeaching] = useState<TeachingAssignment[]>([]);
  const [selectedAssignment, setSelectedAssignment] = useState("");
  const [roster, setRoster] = useState<RosterStudent[]>([]);
  const [rows, setRows] = useState<Record<number, RowState>>({});
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadingRoster, setLoadingRoster] = useState(false);

  useEffect(() => {
    api.get("/academics/class-subject-teachers/")
      .then((data) => setTeaching(data.results ?? data))
      .finally(() => setLoading(false));
  }, []);

  async function handlePick(assignmentId: string) {
    setSelectedAssignment(assignmentId);
    setError("");
    const picked = teaching.find((t) => String(t.id) === assignmentId);
    if (!picked) return;

    setLoadingRoster(true);
    try {
      const [rosterData, resultsData] = await Promise.all([
        api.get(`/class-roster/?school_class=${picked.school_class}`),
        api.get(`/results/subject-results/?subject=${picked.subject}&term=${picked.term}`),
      ]);

      const rosterList: RosterStudent[] = rosterData.results ?? rosterData;
      const results: SubjectResult[] = resultsData.results ?? resultsData;

      setRoster(rosterList);

      const rowMap: Record<number, RowState> = {};
      rosterList.forEach((student) => {
        const existing = results.find((r) => r.student === student.id);
        rowMap[student.id] = existing
          ? {
              resultId: existing.id,
              assignment_score: existing.assignment_score,
              quiz_score: existing.quiz_score,
              exam_score: String(existing.exam_score),
              total_score: existing.total_score,
              grade: existing.grade,
              teacher_remark: existing.teacher_remark,
              saving: false,
            }
          : {
              resultId: null,
              assignment_score: 0,
              quiz_score: 0,
              exam_score: "",
              total_score: 0,
              grade: "",
              teacher_remark: "",
              saving: false,
            };
      });
      setRows(rowMap);
    } finally {
      setLoadingRoster(false);
    }
  }

  function updateRow(studentId: number, field: "exam_score" | "teacher_remark", value: string) {
    setRows((prev) => ({ ...prev, [studentId]: { ...prev[studentId], [field]: value } }));
  }

  async function handleSave(studentId: number) {
    const picked = teaching.find((t) => String(t.id) === selectedAssignment);
    if (!picked) return;

    setRows((prev) => ({ ...prev, [studentId]: { ...prev[studentId], saving: true } }));
    setError("");

    const row = rows[studentId];
    try {
      let saved: SubjectResult;
      if (row.resultId) {
        saved = await api.patch(`/results/subject-results/${row.resultId}/`, {
          exam_score: Number(row.exam_score) || 0,
          teacher_remark: row.teacher_remark,
        });
      } else {
        saved = await api.post("/results/subject-results/", {
          student: studentId,
          subject: picked.subject,
          term: picked.term,
          exam_score: Number(row.exam_score) || 0,
          teacher_remark: row.teacher_remark,
        });
      }
      setRows((prev) => ({
        ...prev,
        [studentId]: {
          resultId: saved.id,
          assignment_score: saved.assignment_score,
          quiz_score: saved.quiz_score,
          exam_score: String(saved.exam_score),
          total_score: saved.total_score,
          grade: saved.grade,
          teacher_remark: saved.teacher_remark,
          saving: false,
        },
      }));
    } catch (err) {
      if (err instanceof ApiError) {
        const firstError = Object.values(err.body)[0];
        setError(Array.isArray(firstError) ? firstError[0] : String(firstError));
      }
      setRows((prev) => ({ ...prev, [studentId]: { ...prev[studentId], saving: false } }));
    }
  }

  async function handleRefreshCA(studentId: number) {
    const row = rows[studentId];
    if (!row.resultId) return; // must be saved once before CA can be refreshed

    setRows((prev) => ({ ...prev, [studentId]: { ...prev[studentId], saving: true } }));
    try {
      const updated = await api.post(`/results/subject-results/${row.resultId}/refresh-ca/`);
      setRows((prev) => ({
        ...prev,
        [studentId]: {
          ...prev[studentId],
          assignment_score: updated.assignment_score,
          quiz_score: updated.quiz_score,
          total_score: updated.total_score,
          grade: updated.grade,
          saving: false,
        },
      }));
    } catch {
      setRows((prev) => ({ ...prev, [studentId]: { ...prev[studentId], saving: false } }));
    }
  }

  if (loading) return <p>Loading...</p>;

  return (
    <div>
      <h1>Results</h1>
      <p className="hint">
        Enter exam scores for your students. "Refresh CA" pulls the latest assignment and quiz
        averages before you finalize a total — save the row once first, then refresh.
      </p>
      {error && <p className="error">{error}</p>}

      <div className="filter-bar">
        <select value={selectedAssignment} onChange={(e) => handlePick(e.target.value)}>
          <option value="">-- Select class & subject --</option>
          {teaching.map((t) => (
            <option key={t.id} value={t.id}>{t.subject_name} — {t.class_name}</option>
          ))}
        </select>
      </div>

      {loadingRoster ? (
        <p>Loading roster...</p>
      ) : roster.length > 0 ? (
        <table className="data-table">
          <thead>
            <tr>
              <th>Student</th>
              <th>Admission No.</th>
              <th>Assignment</th>
              <th>Quiz</th>
              <th>Exam</th>
              <th>Total</th>
              <th>Grade</th>
              <th>Remark</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {roster.map((student) => {
              const row = rows[student.id];
              if (!row) return null;
              return (
                <tr key={student.id}>
                  <td>{student.full_name}</td>
                  <td style={{ fontFamily: "var(--font-mono)" }}>{student.admission_number}</td>
                  <td>{row.assignment_score}</td>
                  <td>{row.quiz_score}</td>
                  <td>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      style={{ width: "70px" }}
                      value={row.exam_score}
                      onChange={(e) => updateRow(student.id, "exam_score", e.target.value)}
                    />
                  </td>
                  <td>{row.total_score}</td>
                  <td>{row.grade || "—"}</td>
                  <td>
                    <input
                      style={{ width: "140px" }}
                      value={row.teacher_remark}
                      onChange={(e) => updateRow(student.id, "teacher_remark", e.target.value)}
                    />
                  </td>
                  <td style={{ display: "flex", gap: "6px" }}>
                    <button onClick={() => handleSave(student.id)} disabled={row.saving}>
                      {row.saving ? "..." : "Save"}
                    </button>
                    <button onClick={() => handleRefreshCA(student.id)} disabled={row.saving || !row.resultId}>
                      Refresh CA
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      ) : selectedAssignment ? (
        <p>No students found in this class yet.</p>
      ) : null}
    </div>
  );
}