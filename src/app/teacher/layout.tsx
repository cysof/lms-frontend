import { ProtectedRoute } from "@/components/ProtectedRoute";
import { TeacherNav } from "@/components/TeacherNav";

export default function TeacherLayout({ children }: { children: React.ReactNode }) {
  return (
    <ProtectedRoute allowedRoles={["TEACHER"]}>
      <div className="admin-shell">
        <TeacherNav />
        <main className="admin-content">{children}</main>
      </div>
    </ProtectedRoute>
  );
}