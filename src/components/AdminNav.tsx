"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/lib/auth-context";

const links = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/users", label: "Users" },
  { href: "/admin/classes", label: "Classes" },
  { href: "/admin/subjects", label: "Subjects" },
  { href: "/admin/terms", label: "Sessions & Terms" },
  { href: "/admin/announcements", label: "Announcements" },
  { href: "/admin/assignments-setup", label: "Teacher Assignments" },
];

export function AdminNav() {
  const pathname = usePathname();
  const { user, logout } = useAuth();

  return (
    <nav className="admin-nav">
      <div className="admin-nav-header">
        <strong>GSS Lafia Admin</strong>
        {user && <span>{user.first_name} {user.last_name}</span>}
      </div>
      <ul>
        {links.map((link) => (
          <li key={link.href}>
            <Link href={link.href} className={pathname === link.href ? "active" : ""}>
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
      <button onClick={logout} className="logout-btn">Logout</button>
    </nav>
  );
}