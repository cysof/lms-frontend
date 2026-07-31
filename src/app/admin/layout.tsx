import { ProtectedRoute } from "@/components/ProtectedRoute";
import { AdminNav } from "@/components/AdminNav";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <ProtectedRoute allowedRoles={["ADMIN"]}>
      <div className="admin-shell">
        <AdminNav />
        <main className="admin-content">{children}</main>
      </div>
    </ProtectedRoute>
  );
}