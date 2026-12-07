import { useRef, useState } from "react";
import { api, setSession } from "../api.js";
import { cx, navigate } from "../lib.js";
import { Button, Card } from "../ui.jsx";

const PITCH = [
  ["Tell us your background", "Upload a CV or answer a few questions. You confirm every fact we use."],
  ["See who to contact", "Founders at Indian startups, ranked with the reason each one is relevant."],
  ["Send a true, personal email", "Drafted only from facts you confirmed and sources we can show you."],
];

const COPY = {
  login: { title: "Welcome back", sub: "Sign in to pick up where you left off.", cta: "Sign in" },
  register: { title: "Create your account", sub: "It takes under a minute. No card needed.", cta: "Create account" },
};

const STRENGTH = [
  ["Too short", "bg-slate-200", "text-slate-400"],
  ["Weak", "bg-rose-500", "text-rose-600"],
  ["Fair", "bg-amber-500", "text-amber-600"],
  ["Good", "bg-lime-500", "text-lime-600"],
  ["Strong", "bg-emerald-500", "text-emerald-600"],
];

// Advisory only: the backend enforces just 8-72 characters.
function strength(pw) {
  if (pw.length < 8) return 0;
  return 1 + [pw.length >= 12, /[a-z]/.test(pw) && /[A-Z]/.test(pw), /\d/.test(pw) || /[^A-Za-z0-9]/.test(pw)].filter(Boolean).length;
}

function validate(mode, f) {
  const e = {};
  if (mode === "register" && !f.name.trim()) e.name = "Tell us your name";
  if (!/^\S+@\S+\.\S+$/.test(f.email.trim())) e.email = "Enter a valid email address";
  if (!f.password) e.password = "Enter your password";
  else if (mode === "register" && f.password.length < 8) e.password = "Use at least 8 characters";
  return e;
}

const EyeIcon = ({ off }) => (
  <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
    <circle cx="12" cy="12" r="3" />
    {off && <path d="M4 4l16 16" />}
  </svg>
);

function Field({ label, error, children }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium text-slate-600">{label}</span>
      {children}
      {error && <span role="alert" className="anim-up mt-1 block text-xs text-rose-600">{error}</span>}
    </label>
  );
}

export default function Auth() {
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [touched, setTouched] = useState({});
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const cardRef = useRef(null);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const touch = (k) => () => setTouched((t) => ({ ...t, [k]: true }));

  const errors = validate(mode, form);
  const shown = (k) => touched[k] && errors[k];
  const copy = COPY[mode];
  const score = strength(form.password);

  const shake = () => cardRef.current?.animate(
    [{ transform: "translateX(0)" }, { transform: "translateX(-8px)" }, { transform: "translateX(8px)" },
      { transform: "translateX(-5px)" }, { transform: "translateX(5px)" }, { transform: "translateX(0)" }],
    { duration: 380, easing: "ease-in-out" });

  function switchMode(m) {
    setMode(m);
    setError("");
    setTouched({});
  }

  async function submit(e) {
    e.preventDefault();
    setError("");
    if (Object.keys(errors).length) {
      setTouched({ name: true, email: true, password: true });
      shake();
      return;
    }
    setLoading(true);
    try {
      const body = mode === "login" ? { email: form.email, password: form.password } : form;
      const res = await api(`/api/auth/${mode}`, { method: "POST", body });
      setSession({ token: res.token, user: { id: res.id, name: res.name, email: res.email } });
      const p = await api("/api/profile");
      const empty = !p.skills.length && !p.education.length && !p.experience.length && !p.interests.length;
      navigate(empty ? "/onboarding" : "/discover");
    } catch (err) {
      setError(err.fields ? Object.values(err.fields).join(" · ") : err.message);
      shake();
    } finally {
      setLoading(false);
    }
  }

  const input = (k, extra) => cx(
    "w-full rounded-lg border-0 px-3 py-2 text-sm outline-none ring-1 transition focus:ring-2",
    shown(k) ? "ring-rose-400 focus:ring-rose-500" : "ring-slate-300 focus:ring-indigo-500", extra);
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-gradient-to-br from-indigo-600 to-violet-700 p-12 text-white lg:flex lg:flex-col lg:justify-center">
        <div className="anim-float pointer-events-none absolute -left-16 -top-16 h-72 w-72 rounded-full bg-white/10 blur-3xl" />
        <div className="anim-float pointer-events-none absolute -bottom-20 right-0 h-80 w-80 rounded-full bg-fuchsia-400/20 blur-3xl" style={{ animationDelay: "-4s" }} />
        <div className="relative">
          <div className="mb-10 flex items-center gap-2 text-2xl font-bold"><span className="grid h-9 w-9 place-items-center rounded-xl bg-white/20">✦</span>OutreachAI</div>
          <h1 className="mb-8 max-w-md text-4xl font-bold leading-tight">Cold-email founders at Indian startups, without the guesswork.</h1>
          <ol className="max-w-md space-y-3">
            {PITCH.map(([t, d], i) => (
              <li key={t} className="anim-up flex gap-4 rounded-xl p-3 transition hover:translate-x-1 hover:bg-white/10" style={{ animationDelay: `${i * 120}ms` }}>
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-white/20 text-sm font-semibold">{i + 1}</span>
                <div><div className="font-semibold">{t}</div><div className="text-sm text-indigo-100">{d}</div></div>
              </li>
            ))}
          </ol>
        </div>
      </div>
      <div className="flex items-center justify-center p-6">
        <div ref={cardRef} className="w-full max-w-sm">
          <Card className="anim-up">
            <div className="relative mb-5 grid grid-cols-2 rounded-lg bg-slate-100 p-1 text-sm font-medium">
              <span aria-hidden="true" className="absolute inset-y-1 left-1 w-[calc(50%-4px)] rounded-md bg-white shadow-sm transition-transform duration-300"
                style={{ transform: mode === "register" ? "translateX(100%)" : "none" }} />
              {["login", "register"].map((m) => (
                <button key={m} type="button" onClick={() => switchMode(m)}
                  className={cx("relative rounded-md py-1.5 transition-colors", mode === m ? "text-slate-900" : "text-slate-500 hover:text-slate-700")}>
                  {m === "login" ? "Sign in" : "Create account"}
                </button>
              ))}
            </div>
            <div key={mode} className="anim-up mb-4">
              <h2 className="text-xl font-semibold text-slate-900">{copy.title}</h2>
              <p className="text-sm text-slate-500">{copy.sub}</p>
            </div>
            <form onSubmit={submit} noValidate className="space-y-3">
              {mode === "register" && (
                <div className="anim-up">
                  <Field label="Full name" error={shown("name")}>
                    <input className={input("name")} placeholder="Asha Rao" value={form.name} onChange={set("name")} onBlur={touch("name")} maxLength={120} autoComplete="name" />
                  </Field>
                </div>
              )}
              <Field label="Email" error={shown("email")}>
                <input className={input("email")} type="email" placeholder="you@example.com" value={form.email} onChange={set("email")} onBlur={touch("email")} autoComplete="email" />
              </Field>
              <Field label="Password" error={shown("password")}>
                <div className="relative">
                  <input className={input("password", "pr-10")} type={showPw ? "text" : "password"}
                    placeholder={mode === "register" ? "At least 8 characters" : "Your password"}
                    value={form.password} onChange={set("password")} onBlur={touch("password")} maxLength={72}
                    autoComplete={mode === "login" ? "current-password" : "new-password"} />
                  <button type="button" onClick={() => setShowPw(!showPw)} aria-label={showPw ? "Hide password" : "Show password"}
                    className="absolute inset-y-0 right-0 grid w-10 place-items-center text-slate-400 transition hover:text-slate-700">
                    <EyeIcon off={showPw} />
                  </button>
                </div>
              </Field>
              {mode === "register" && form.password && (
                <div className="anim-up" aria-live="polite">
                  <div className="flex gap-1">
                    {[1, 2, 3, 4].map((i) => (
                      <div key={i} className={cx("h-1.5 flex-1 rounded-full transition-colors duration-300", i <= score ? STRENGTH[score][1] : "bg-slate-200")} />
                    ))}
                  </div>
                  <p className={cx("mt-1 text-xs font-medium", STRENGTH[score][2])}>{STRENGTH[score][0]}</p>
                </div>
              )}
              {error && <p role="alert" className="anim-up rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p>}
              <Button type="submit" loading={loading} className="w-full">{loading ? "Please wait…" : copy.cta}</Button>
            </form>
            <p className="mt-4 text-center text-sm text-slate-500">
              {mode === "login" ? "New here? " : "Already have an account? "}
              <button type="button" onClick={() => switchMode(mode === "login" ? "register" : "login")}
                className="font-medium text-indigo-600 hover:underline">
                {mode === "login" ? "Create an account" : "Sign in"}
              </button>
            </p>
          </Card>
        </div>
      </div>
    </div>
  );
}
