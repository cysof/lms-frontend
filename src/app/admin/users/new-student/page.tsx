"use client";

import { useState, useEffect, FormEvent } from "react";
import { useRouter } from "next/navigation";
import { api, ApiError } from "@/lib/api";

interface SchoolClass {
  id: number;
  level: string;
  arm: string;
}

export default function NewStudentPage() {
  const router = useRouter();
  const [classes, setClasses] = useState<SchoolClass[]>([]);
  const [form, setForm] = useState({
    email: "", first_name: "", last_name: "", password: "",
    admission_number: "", current_class: "", guardian_phone: "",
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api.get("/academics/classes/").then((data) => setClasses(data.results ?? data));
  }, []);

  function update(field: string, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await api.post("/admin/create-student/", {
        ...form,
        current_class: form.current_class ? Number(form.current_class) : null,
      });
      router.push("/admin/users");
    } catch (err) {
      if (err instanceof ApiError) {
        const firstError = Object.values(err.body)[0];
        setError(Array.isArray(firstError) ? firstError[0] : String(firstError));
      } else {
        setError("Failed to create student.");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <h1>Add Student</h1>
      {error && <p className="error">{error}</p>}
      <form onSubmit={handleSubmit} className="form-grid">
        <label>First Name
          <input required value={form.first_name} onChange={(e) => update("first_name", e.target.value)} />
        </label>
        <label>Last Name
          <input required value={form.last_name} onChange={(e) => update("last_name", e.target.value)} />
        </label>
        <label>Email
          <input type="email" required value={form.email} onChange={(e) => update("email", e.target.value)} />
        </label>
        <label>Admission Number
          <input required value={form.admission_number} onChange={(e) => update("admission_number", e.target.value)} />
        </label>
        <label>Class
          <select value={form.current_class} onChange={(e) => update("current_class", e.target.value)}>
            <option value="">-- Select class --</option>
            {classes.map((c) => (
              <option key={c.id} value={c.id}>{c.level} {c.arm}</option>
            ))}
          </select>
        </label>
        <label>Guardian Phone
          <input value={form.guardian_phone} onChange={(e) => update("guardian_phone", e.target.value)} />
        </label>
        <label>Password
          <input type="password" required minLength={8} value={form.password} onChange={(e) => update("password", e.target.value)} />
        </label>
        <button type="submit" disabled={loading}>{loading ? "Creating..." : "Create Student"}</button>
      </form>
    </div>
  );
}