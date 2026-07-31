import { ProtectedRoute } from "@/components/ProtectedRoute";
import { StudentNav } from "@/components/StudentNav";

export default function StudentLayout({ children }: { children: React.ReactNode }) {
  return (
    <ProtectedRoute allowedRoles={["STUDENT"]}>
      <div className="admin-shell">
        <StudentNav />
        <main className="admin-content">{children}</main>
      </div>
    </ProtectedRoute>
  );
}