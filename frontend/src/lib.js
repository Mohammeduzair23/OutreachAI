import { useEffect, useState, useSyncExternalStore } from "react";

export const cx = (...parts) => parts.filter(Boolean).join(" ");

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

/** Closes menus when the user clicks elsewhere. */
export function useOutsideClick(ref, handler) {
  useEffect(() => {
    const on = (e) => ref.current && !ref.current.contains(e.target) && handler();
    document.addEventListener("mousedown", on);
    return () => document.removeEventListener("mousedown", on);
  }, [ref, handler]);
}

/** Stable colour per name, so the same person/startup always gets the same avatar. */
export function hue(str = "") {
  let h = 0;
  for (const c of str) h = (h * 31 + c.charCodeAt(0)) % 360;
  return h;
}

/** Human label + tone for a 0-100 match score. */
export function matchLabel(score) {
  if (score >= 60) return ["Strong match", "emerald"];
  if (score >= 30) return ["Good match", "indigo"];
  if (score > 0) return ["Partial match", "amber"];
  return ["No overlap yet", "slate"];
}

/**
 * Profile strength = the share of the matching score your profile can actually use.
 * Uses the same weights as the algorithm, so "100%" means every scoring section has data.
 */
export function profileStrength(p) {
  const has = {
    skills: p.skills.length > 0,
    industry: p.interests.length > 0,
    education: p.education.some((e) => e.field || e.qualification || e.institution),
    experience: p.experience.some((e) => e.role || e.company),
    location: p.preferredLocations.length > 0,
  };
  const sections = WEIGHTS.map((w) => ({ ...w, done: has[w.key] }));
  return { pct: sections.filter((s) => s.done).reduce((n, s) => n + s.weight, 0), sections };
}
