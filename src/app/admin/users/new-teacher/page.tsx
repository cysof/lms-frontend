"use client";

import { useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import { api, ApiError } from "@/lib/api";

export default function NewTeacherPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    email: "", first_name: "", last_name: "", password: "",
    staff_id: "", phone_number: "",
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  function update(field: string, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await api.post("/admin/create-teacher/", form);
      router.push("/admin/users");
    } catch (err) {
      if (err instanceof ApiError) {
        const firstError = Object.values(err.body)[0];
        setError(Array.isArray(firstError) ? firstError[0] : String(firstError));
      } else {
        setError("Failed to create teacher.");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <h1>Add Teacher</h1>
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
        <label>Staff ID
          <input required value={form.staff_id} onChange={(e) => update("staff_id", e.target.value)} />
        </label>
        <label>Phone Number
          <input value={form.phone_number} onChange={(e) => update("phone_number", e.target.value)} />
        </label>
        <label>Password
          <input type="password" required minLength={8} value={form.password} onChange={(e) => update("password", e.target.value)} />
        </label>
        <button type="submit" disabled={loading}>{loading ? "Creating..." : "Create Teacher"}</button>
      </form>
    </div>
  );
}