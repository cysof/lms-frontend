"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";

interface Counts {
  teachers: number;
  students: number;
  classes: number;
  subjects: number;
}

export default function AdminOverview() {
  const [counts, setCounts] = useState<Counts | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadCounts() {
      try {
        const [teachers, students, classes, subjects] = await Promise.all([
          api.get("/admin/users/?role=TEACHER"),
          api.get("/admin/users/?role=STUDENT"),
          api.get("/academics/classes/"),
          api.get("/academics/subjects/"),
        ]);
        setCounts({
          teachers: teachers.length ?? teachers.count ?? 0,
          students: students.length ?? students.count ?? 0,
          classes: classes.length ?? classes.count ?? 0,
          subjects: subjects.length ?? subjects.count ?? 0,
        });
      } finally {
        setLoading(false);
      }
    }
    loadCounts();
  }, []);

  if (loading) return <p>Loading overview...</p>;

  return (
    <div>
      <h1>Overview</h1>
      <div className="stat-grid">
        <div className="stat-card">
          <span className="stat-value">{counts?.teachers}</span>
          <span className="stat-label">Teachers</span>
        </div>
        <div className="stat-card">
          <span className="stat-value">{counts?.students}</span>
          <span className="stat-label">Students</span>
        </div>
        <div className="stat-card">
          <span className="stat-value">{counts?.classes}</span>
          <span className="stat-label">Classes</span>
        </div>
        <div className="stat-card">
          <span className="stat-value">{counts?.subjects}</span>
          <span className="stat-label">Subjects</span>
        </div>
      </div>
    </div>
  );
}