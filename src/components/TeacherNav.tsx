"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/lib/auth-context";

const links = [
  { href: "/teacher", label: "Overview" },
  { href: "/teacher/content", label: "Content" },
  { href: "/teacher/assignments", label: "Assignments" },
  { href: "/teacher/quizzes", label: "Quizzes" },
  { href: "/teacher/results", label: "Results" },
];

export function TeacherNav() {
  const pathname = usePathname();
  const { user, logout } = useAuth();

  return (
    <nav className="admin-nav">
      <div className="admin-nav-header">
        <strong>GSS Lafia — Teacher</strong>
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