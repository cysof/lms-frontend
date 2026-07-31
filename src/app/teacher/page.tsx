"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";

interface Assignment {
  id: number;
  class_name: string;
  subject_name: string;
}

export default function TeacherOverview() {
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get("/academics/class-subject-teachers/")
      .then((data) => setAssignments(data.results ?? data))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <p>Loading...</p>;

  return (
    <div>
      <h1>Overview</h1>
      <p className="hint">These are the classes and subjects you're currently assigned to teach. This list is set by the school admin.</p>

      {assignments.length === 0 ? (
        <p>You have no class/subject assignments yet. Contact the admin to be assigned.</p>
      ) : (
        <div className="stat-grid">
          {assignments.map((a) => (
            <div key={a.id} className="stat-card">
              <span className="stat-value">{a.subject_name}</span>
              <span className="stat-label">{a.class_name}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}