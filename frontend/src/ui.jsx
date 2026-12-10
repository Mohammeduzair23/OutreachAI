import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { cx } from "./lib.js";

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
  primary: "bg-zinc-900 text-white shadow-sm hover:bg-zinc-800 hover:shadow-lg hover:shadow-zinc-900/20",
  secondary: "bg-white/70 text-zinc-700 ring-1 ring-zinc-300/80 backdrop-blur hover:bg-white",
  ghost: "text-zinc-600 hover:bg-zinc-100",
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
  slate: "bg-zinc-100 text-zinc-700",
  indigo: "bg-blue-50 text-blue-700 ring-1 ring-blue-100",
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

/** Match score pill: green >= 80, amber 50-79, neutral below (see design spec). */
export function MatchPill({ score, className }) {
  const tone = score >= 80 ? "bg-[#DCFCE7] text-[#15803D]" : score >= 50 ? "bg-[#FEF3C7] text-[#B45309]" : "bg-zinc-100 text-zinc-600";
  return (
    <span className={cx("inline-flex items-center rounded-full px-2.5 py-1 text-xs font-bold tabular", tone, className)}
      aria-label={`Match score ${score} percent`}>{score}% match</span>
  );
}

export function Card({ className, children }) {
  return <div className={cx("glass rounded-2xl p-5", className)}>{children}</div>;
}

export function Skeleton({ className }) {
  return <div className={cx("shimmer rounded-lg", className)} />;
}

export function ScoreRing({ score, size = 48 }) {
  const r = 18, c = 2 * Math.PI * r;
  const [p, setP] = useState(0);
  useEffect(() => { const t = setTimeout(() => setP(score), 60); return () => clearTimeout(t); }, [score]);
  const color = score >= 60 ? "text-emerald-500" : score >= 30 ? "text-blue-500" : score > 0 ? "text-amber-500" : "text-zinc-300";
  return (
    <svg width={size} height={size} viewBox="0 0 44 44" role="img" aria-label={`Match score ${score} out of 100`}>
      <circle cx="22" cy="22" r={r} fill="none" stroke="currentColor" strokeWidth="4" className="text-zinc-200" />
      <circle cx="22" cy="22" r={r} fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round"
        className={color} strokeDasharray={c} strokeDashoffset={c * (1 - p / 100)} transform="rotate(-90 22 22)"
        style={{ transition: "stroke-dashoffset .8s ease" }} />
      <text x="22" y="26.5" textAnchor="middle" fontSize="13" fontWeight="600" className="fill-zinc-700">{score}</text>
    </svg>
  );
}

export function Bar({ label, value, weight, delay = 0 }) {
  const [w, setW] = useState(0);
  useEffect(() => { const t = setTimeout(() => setW(value), 60 + delay); return () => clearTimeout(t); }, [value, delay]);
  return (
    <div>
      <div className="mb-1 flex justify-between text-xs text-zinc-500">
        <span>{label} <span className="text-zinc-400">· weight {weight}%</span></span>
        <span className="font-medium text-zinc-700">{value}</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-zinc-100">
        <div className="h-full rounded-full bg-blue-500 transition-[width] duration-700 ease-out" style={{ width: `${w}%` }} />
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
    <div className="anim-fade fixed inset-0 z-40 flex items-center justify-center bg-zinc-900/30 p-4 backdrop-blur-md" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}
        className="anim-pop glass-strong w-full max-w-lg rounded-2xl p-6">
        <div className="mb-4 flex items-start justify-between">
          <h2 className="text-lg font-semibold">{title}</h2>
          <button onClick={onClose} aria-label="Close" className="rounded px-2 text-xl leading-none text-zinc-400 hover:text-zinc-600">×</button>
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
  const tone = { success: "bg-emerald-600/90", error: "bg-rose-600/90", info: "bg-zinc-800/90" };
  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="pointer-events-none fixed bottom-4 left-4 z-50 flex w-80 max-w-[calc(100vw-2rem)] flex-col gap-2" aria-live="polite">
        {items.map((t) => (
          <div key={t.id} className={cx("anim-in pointer-events-auto rounded-xl px-4 py-3 text-sm text-white shadow-lg ring-1 ring-white/20 backdrop-blur-xl", tone[t.type])}>
            {t.message}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}