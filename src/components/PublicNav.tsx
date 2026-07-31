"use client";

import Image from "next/image";
import Link from "next/link";

export function PublicNav() {
  return (
    <nav className="public-nav">
      <div className="public-nav-brand">
        <Image src="/images/gss-logo.jpeg" alt="GSS Lafia crest" width={36} height={36} className="nav-logo" />
        <span>Lafia Online Learning</span>
      </div>
      <Link href="/login" className="btn">Login</Link>
    </nav>
  );
}