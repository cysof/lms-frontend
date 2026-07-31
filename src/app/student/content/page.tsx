"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";

interface ContentItem {
  id: number;
  title: string;
  description: string;
  content_type: "NOTE" | "VIDEO" | "LINK";
  file_url: string | null;
  video_url: string;
  external_link: string;
  subject_name: string;
  uploaded_by_name: string;
  created_at: string;
}

interface Subject {
  id: number;
  name: string;
}

const TYPE_LABEL: Record<ContentItem["content_type"], string> = {
  NOTE: "Note",
  VIDEO: "Video",
  LINK: "Link",
};

export default function StudentContentPage() {
  const [items, setItems] = useState<ContentItem[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [subjectFilter, setSubjectFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [loading, setLoading] = useState(true);

  function loadItems() {
    setLoading(true);
    const params = new URLSearchParams();
    if (subjectFilter) params.set("subject", subjectFilter);
    if (typeFilter) params.set("content_type", typeFilter);
    const query = params.toString() ? `?${params.toString()}` : "";

    api
      .get(`/content/items/${query}`)
      .then((data) => setItems(data.results ?? data))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    api.get("/academics/subjects/").then((data) => setSubjects(data.results ?? data));
  }, []);

  useEffect(() => { loadItems(); }, [subjectFilter, typeFilter]);

  function openContent(item: ContentItem) {
    if (item.content_type === "NOTE" && item.file_url) window.open(item.file_url, "_blank");
    if (item.content_type === "VIDEO" && item.video_url) window.open(item.video_url, "_blank");
    if (item.content_type === "LINK" && item.external_link) window.open(item.external_link, "_blank");
  }

  return (
    <div>
      <h1>Content</h1>
      <p className="hint">Notes, videos, and links shared by your teachers for your class.</p>

      <div className="filter-bar" style={{ display: "flex", gap: "10px" }}>
        <select value={subjectFilter} onChange={(e) => setSubjectFilter(e.target.value)}>
          <option value="">All subjects</option>
          {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
        <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
          <option value="">All types</option>
          <option value="NOTE">Notes</option>
          <option value="VIDEO">Videos</option>
          <option value="LINK">Links</option>
        </select>
      </div>

      {loading ? (
        <p>Loading...</p>
      ) : items.length === 0 ? (
        <p>No content available yet for this subject/type.</p>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          {items.map((item) => (
            <div key={item.id} className="stat-card" style={{ gap: "8px", cursor: "pointer" }} onClick={() => openContent(item)}>
              <div className="announcement-head">
                <strong>{item.title}</strong>
                <span className="tag">{TYPE_LABEL[item.content_type]}</span>
              </div>
              {item.description && <p>{item.description}</p>}
              <small>{item.subject_name} · By {item.uploaded_by_name} · {new Date(item.created_at).toLocaleDateString()}</small>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}