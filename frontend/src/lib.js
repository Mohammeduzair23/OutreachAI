import { useEffect, useState, useSyncExternalStore } from "react";

export const cx = (...parts) => parts.filter(Boolean).join(" ");
export const profileIsEmpty = (p) => !p.skills.length && !p.education.length && !p.experience.length && !p.interests.length;

// ---- tiny hash router: "#/discover", "#/drafts/<id>" ----
const subscribe = (cb) => { window.addEventListener("hashchange", cb); return () => window.removeEventListener("hashchange", cb); };
const getPath = () => window.location.hash.replace(/^#/, "") || "/";
export const usePath = () => useSyncExternalStore(subscribe, getPath);
export const navigate = (path) => { window.location.hash = path; };

export function useDebounced(value, ms = 300) {
  const [v, setV] = useState(value);
  useEffect(() => { const t = setTimeout(() => setV(value), ms); return () => clearTimeout(t); }, [value, ms]);
  return v;
}

export function timeAgo(iso) {
  const s = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 1000));
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
}

export const initials = (name = "") => name.split(" ").filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join("");

export const known = (v) => (v && v.toUpperCase() !== "UNKNOWN" ? v : null);

// Initial weights of the matching algorithm (see docs/matching.md)
export const WEIGHTS = [
  { key: "skills", label: "Skills", weight: 35 },
  { key: "industry", label: "Interests", weight: 25 },
  { key: "education", label: "Education", weight: 15 },
  { key: "experience", label: "Experience", weight: 15 },
  { key: "location", label: "Location", weight: 10 },
];