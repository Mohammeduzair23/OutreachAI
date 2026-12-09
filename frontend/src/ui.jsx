import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { cx, hue, matchLabel } from "./lib.js";

export function Link({ to, className, children, ...rest }) {
  return <a href={"#" + to} className={className} {...rest}>{children}</a>;
}

export function Spinner({ className = "h-5 w-5" }) {
  return (
    <svg className={cx("animate-spin", className)} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" className="opacity-25" />
      <path d="M22 12a10 10 0 0 0-10-10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

const BUTTONS = {
  primary: "bg-indigo-600 text-white hover:bg-indigo-500 shadow-sm",
  secondary: "bg-white text-slate-700 ring-1 ring-slate-300 hover:bg-slate-50",
  ghost: "text-slate-600 hover:bg-slate-100",
};

export function Button({ variant = "primary", loading = false, disabled, className, children, ...rest }) {
  return (
    <button
      disabled={disabled || loading}
      className={cx(
        "inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition active:scale-[.98] disabled:cursor-not-allowed disabled:opacity-50",
        BUTTONS[variant], className)}
      {...rest}
    >
      {loading && <Spinner className="h-4 w-4" />}
      {children}
    </button>
  );
}

const TONES = {
  slate: "bg-slate-100 text-slate-700",
  indigo: "bg-indigo-50 text-indigo-700 ring-1 ring-indigo-100",
  emerald: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-100",
  amber: "bg-amber-50 text-amber-700 ring-1 ring-amber-100",
};

export function Chip({ children, tone = "slate", onRemove, onClick, title, className }) {
  const Tag = onClick ? "button" : "span";
  return (
    <Tag type={onClick ? "button" : undefined} onClick={onClick} title={title}
      className={cx("inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium", TONES[tone],
        onClick && "cursor-pointer transition hover:brightness-95 active:scale-95", className)}>
      {children}
      {onRemove && (
        <button type="button" aria-label={`Remove ${children}`} onClick={onRemove}
          className="-mr-1 ml-0.5 rounded-full px-1 leading-none text-current opacity-60 hover:opacity-100">×</button>
      )}
    </Tag>
  );
}

export function Card({ className, children }) {
  return <div className={cx("rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200", className)}>{children}</div>;
}

export function Skeleton({ className }) {
  return <div className={cx("animate-pulse rounded-lg bg-slate-200/70", className)} />;
}

export function ScoreRing({ score, size = 48 }) {
  const r = 18, c = 2 * Math.PI * r;
  const [p, setP] = useState(0);
  useEffect(() => { const t = setTimeout(() => setP(score), 60); return () => clearTimeout(t); }, [score]);
  const color = score >= 60 ? "text-emerald-500" : score >= 30 ? "text-indigo-500" : score > 0 ? "text-amber-500" : "text-slate-300";
  return (
    <svg width={size} height={size} viewBox="0 0 44 44" role="img" aria-label={`Match score ${score} out of 100`}>
      <circle cx="22" cy="22" r={r} fill="none" stroke="currentColor" strokeWidth="4" className="text-slate-200" />
      <circle cx="22" cy="22" r={r} fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round"
        className={color} strokeDasharray={c} strokeDashoffset={c * (1 - p / 100)} transform="rotate(-90 22 22)"
        style={{ transition: "stroke-dashoffset .8s ease" }} />
      <text x="22" y="26.5" textAnchor="middle" fontSize="13" fontWeight="600" className="fill-slate-700">{score}</text>
    </svg>
  );
}

export function Bar({ label, value, weight, delay = 0 }) {
  const [w, setW] = useState(0);
  useEffect(() => { const t = setTimeout(() => setW(value), 60 + delay); return () => clearTimeout(t); }, [value, delay]);
  return (
    <div>
      <div className="mb-1 flex justify-between text-xs text-slate-500">
        <span>{label} <span className="text-slate-400">· weight {weight}%</span></span>
        <span className="font-medium text-slate-700">{value}</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-slate-100">
        <div className="h-full rounded-full bg-indigo-500 transition-[width] duration-700 ease-out" style={{ width: `${w}%` }} />
      </div>
    </div>
  );
}

const STATUS = {
  DRAFT: ["Draft", "slate"], DRAFTED: ["Drafted", "slate"], TEST_SENT: ["Test sent", "amber"],
  CONTACTED: ["Contacted", "indigo"], REPLIED: ["Replied", "emerald"], ARCHIVED: ["Archived", "slate"],
};
export function StatusPill({ status }) {
  const [label, tone] = STATUS[status] || [status, "slate"];
  return <Chip tone={tone}>{label}</Chip>;
}

export function Modal({ title, onClose, children }) {
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/40 p-4" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}
        className="anim-up w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
        <div className="mb-4 flex items-start justify-between">
          <h2 className="text-lg font-semibold">{title}</h2>
          <button onClick={onClose} aria-label="Close" className="rounded px-2 text-xl leading-none text-slate-400 hover:text-slate-600">×</button>
        </div>
        {children}
      </div>
    </div>
  );
}

// ---- toasts ----
const ToastContext = createContext(null);
export const useToast = () => useContext(ToastContext);

export function ToastProvider({ children }) {
  const [items, setItems] = useState([]);
  const push = useCallback((type, message) => {
    const id = Math.random().toString(36).slice(2);
    setItems((l) => [...l, { id, type, message }]);
    setTimeout(() => setItems((l) => l.filter((t) => t.id !== id)), 4500);
  }, []);
  const api = { success: (m) => push("success", m), error: (m) => push("error", m), info: (m) => push("info", m) };
  const tone = { success: "bg-emerald-600", error: "bg-rose-600", info: "bg-slate-800" };
  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="pointer-events-none fixed bottom-4 left-4 z-50 flex w-80 max-w-[calc(100vw-2rem)] flex-col gap-2" aria-live="polite">
        {items.map((t) => (
          <div key={t.id} className={cx("anim-in pointer-events-auto rounded-lg px-4 py-3 text-sm text-white shadow-lg", tone[t.type])}>
            {t.message}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

// ---- avatars, badges, stats ----
export function Avatar({ name, size = 44, rounded = "rounded-full", className }) {
  const h = hue(name);
  const initials = name.split(" ").filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join("");
  return (
    <span aria-hidden="true" className={cx("grid shrink-0 place-items-center font-semibold text-white", rounded, className)}
      style={{ width: size, height: size, fontSize: size * 0.36, background: `linear-gradient(135deg, hsl(${h} 65% 52%), hsl(${(h + 45) % 360} 65% 42%))` }}>
      {initials}
    </span>
  );
}

/** Founder avatar with a small startup badge, so people are recognised by company at a glance. */
export function AvatarPair({ founder, startup, size = 44 }) {
  return (
    <span className="relative shrink-0" style={{ width: size, height: size }}>
      <Avatar name={founder} size={size} />
      <Avatar name={startup} size={Math.round(size * 0.46)} rounded="rounded-md" className="absolute -bottom-1 -right-1 ring-2 ring-white" />
    </span>
  );
}

export function MatchBadge({ score }) {
  const [label, tone] = matchLabel(score);
  return <Chip tone={tone}>{label}</Chip>;
}

export function StatCard({ label, value, hint, sub, children }) {
  return (
    <div className="rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
      <div className="text-xs font-medium uppercase tracking-wide text-slate-400">{label}</div>
      <div className="mt-1 flex items-baseline gap-2">
        <span className="text-2xl font-bold tracking-tight text-slate-900">{value}</span>
        {hint && <span className="truncate text-sm text-slate-500">{hint}</span>}
      </div>
      {sub && <div className="mt-2 text-xs text-slate-400">{sub}</div>}
      {children}
    </div>
  );
}

export function Tabs({ tabs, value, onChange }) {
  return (
    <div role="tablist" className="inline-flex rounded-lg bg-slate-100 p-1 text-sm font-medium">
      {tabs.map(([key, label]) => (
        <button key={key} role="tab" aria-selected={value === key} onClick={() => onChange(key)}
          className={cx("rounded-md px-3 py-1 transition", value === key ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-700")}>
          {label}
        </button>
      ))}
    </div>
  );
}

/** Horizontal progress bar that animates from 0 on mount. */
export function Meter({ value, className }) {
  const [w, setW] = useState(0);
  useEffect(() => { const t = setTimeout(() => setW(value), 60); return () => clearTimeout(t); }, [value]);
  const color = value >= 80 ? "bg-emerald-500" : value >= 50 ? "bg-indigo-500" : "bg-amber-500";
  return (
    <div className={cx("h-2 overflow-hidden rounded-full bg-slate-100", className)} role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100}>
      <div className={cx("h-full rounded-full transition-[width] duration-700 ease-out", color)} style={{ width: `${w}%` }} />
    </div>
  );
}
