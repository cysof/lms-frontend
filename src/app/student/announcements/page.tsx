"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";

interface Announcement {
  id: number;
  title: string;
  body: string;
  audience: string;
  class_name: string | null;
  posted_by_name: string;
  posted_by_role: string;
  is_pinned: boolean;
  created_at: string;
}

export default function StudentAnnouncementsPage() {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get("/announcements/")
      .then((data) => setAnnouncements(data.results ?? data))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <p>Loading...</p>;

  return (
    <div>
      <h1>Announcements</h1>

      {announcements.length === 0 ? (
        <p>No announcements yet.</p>
      ) : (
        <ul className="announcement-list">
          {announcements.map((a) => (
            <li key={a.id} className={a.is_pinned ? "pinned" : ""}>
              <div className="announcement-head">
                <strong>{a.title}</strong>
                <span className="tag">{a.audience === "CLASS" ? a.class_name : a.audience}</span>
              </div>
              <p>{a.body}</p>
              <small>
                By {a.posted_by_name} ({a.posted_by_role}) · {new Date(a.created_at).toLocaleDateString()}
              </small>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}