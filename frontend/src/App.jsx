import { useCallback, useEffect, useRef, useState } from "react";
import { setSession, useSession } from "./api.js";
import { cx, navigate, usePath, useOutsideClick } from "./lib.js";
import { Avatar, Link } from "./ui.jsx";
import Auth from "./pages/Auth.jsx";
import Onboarding from "./pages/Onboarding.jsx";
import Discover from "./pages/Discover.jsx";
import Draft from "./pages/Draft.jsx";
import Tracker from "./pages/Tracker.jsx";

const NAV = [
  { to: "/discover", label: "Discover" },
  { to: "/tracker", label: "Tracker" },
  { to: "/onboarding", label: "My profile" },
];

function titleFor(path) {
  if (path.startsWith("/drafts/")) return "Email draft";
  return NAV.find((n) => path.startsWith(n.to))?.label ?? "Sign in";
}

function UserMenu({ user }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const close = useCallback(() => setOpen(false), []);
  useOutsideClick(ref, close);
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [close]);

  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen(!open)} aria-haspopup="menu" aria-expanded={open} aria-label="Account menu"
        className="flex items-center gap-2 rounded-full py-1 pl-1 pr-2 transition hover:bg-slate-100">
        <Avatar name={user.name} size={32} />
        <svg className={cx("h-4 w-4 text-slate-400 transition-transform", open && "rotate-180")} viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
          <path fillRule="evenodd" d="M5.3 7.3a1 1 0 0 1 1.4 0L10 10.6l3.3-3.3a1 1 0 1 1 1.4 1.4l-4 4a1 1 0 0 1-1.4 0l-4-4a1 1 0 0 1 0-1.4Z" clipRule="evenodd" />
        </svg>
      </button>
      {open && (
        <div role="menu" className="anim-pop absolute right-0 z-40 mt-2 w-64 rounded-xl bg-white p-1.5 shadow-xl ring-1 ring-slate-200">
          <div className="flex items-center gap-3 px-3 py-2.5">
            <Avatar name={user.name} size={36} />
            <div className="min-w-0">
              <div className="truncate text-sm font-semibold text-slate-900">{user.name}</div>
              <div className="truncate text-xs text-slate-500">{user.email}</div>
            </div>
          </div>
          <div className="my-1 border-t border-slate-100" />
          <Link to="/onboarding" role="menuitem" onClick={close} className="block rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-slate-50">Edit my profile</Link>
          <button role="menuitem" onClick={() => { close(); setSession(null); navigate("/login"); }}
            className="block w-full rounded-lg px-3 py-2 text-left text-sm text-rose-600 hover:bg-rose-50">Sign out</button>
        </div>
      )}
    </div>
  );
}

function Shell({ session, path, children }) {
  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-2.5">
          <Link to="/discover" className="flex items-center gap-2.5 text-[17px] font-bold tracking-tight text-slate-900">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-gradient-to-br from-indigo-500 to-violet-600 text-sm text-white shadow-sm shadow-indigo-500/30">✦</span>
            OutreachAI
          </Link>
          <nav className="order-last flex w-full items-center gap-1 text-sm sm:order-none sm:w-auto" aria-label="Main">
            {NAV.map((n) => {
              const active = path.startsWith(n.to) || (n.to === "/discover" && path.startsWith("/drafts/"));
              return (
                <Link key={n.to} to={n.to} aria-current={active ? "page" : undefined}
                  className={cx("relative rounded-lg px-3 py-1.5 font-medium transition",
                    active ? "text-indigo-700" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900")}>
                  {n.label}
                  {active && <span className="absolute inset-x-3 -bottom-[11px] h-0.5 rounded-full bg-indigo-600" />}
                </Link>
              );
            })}
          </nav>
          <UserMenu user={session.user} />
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8">{children}</main>
      <footer className="mx-auto max-w-6xl border-t border-slate-200 px-4 py-6 text-xs text-slate-400">
        Assignment build · Test emails go only to your own address · Nothing is ever sent to founders · Every fact links to its source
      </footer>
    </div>
  );
}

export default function App() {
  const path = usePath();
  const session = useSession();

  useEffect(() => {
    if (!session && path !== "/login") navigate("/login");
    else if (session && (path === "/" || path === "/login")) navigate("/discover");
  }, [path, session]);

  useEffect(() => { document.title = `${titleFor(path)} · OutreachAI`; }, [path]);

  if (!session) return <Auth />;

  let page;
  if (path.startsWith("/drafts/")) page = <Draft key={path} id={path.split("/")[2]} />;
  else if (path === "/onboarding") page = <Onboarding />;
  else if (path === "/tracker") page = <Tracker />;
  else page = <Discover />;

  return <Shell session={session} path={path}>{page}</Shell>;
}
