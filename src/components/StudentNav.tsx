"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/lib/auth-context";

const links = [
  { href: "/student", label: "Overview" },
  { href: "/student/content", label: "Content" },
  { href: "/student/assignments", label: "Assignments" },
  { href: "/student/quizzes", label: "Quizzes" },
  { href: "/student/results", label: "Results" },
  { href: "/student/announcements", label: "Announcements" },
];

export function StudentNav() {
  const pathname = usePathname();
  const { user, logout } = useAuth();

  return (
    <nav className="admin-nav">
      <div className="admin-nav-header">
        <strong>GSS Lafia — Student</strong>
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