import { useEffect, useRef, useState } from "react";
import { api, setSession, useSession } from "./api.js";
import { cx, initials, navigate, profileIsEmpty, usePath } from "./lib.js";
import { Link, Spinner } from "./ui.jsx";
import Auth from "./pages/Auth.jsx";
import Calendar from "./pages/Calendar.jsx";
import Home from "./pages/Home.jsx";
import Onboarding from "./pages/Onboarding.jsx";
import Discover from "./pages/Discover.jsx";
import Draft from "./pages/Draft.jsx";
import Tracker from "./pages/Tracker.jsx";

const PUBLIC = ["/", "/login", "/register"];

const Icon = ({ children }) => (
  <svg className="h-5 w-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
);
const NAV = [
  { to: "/discover", label: "Discover", icon: <Icon><circle cx="11" cy="11" r="7" /><path d="m21 21-4.3-4.3" /></Icon> },
  { to: "/tracker", label: "Tracker", icon: <Icon><rect x="3" y="3" width="7" height="18" rx="1.5" /><rect x="14" y="3" width="7" height="11" rx="1.5" /></Icon> },
  { to: "/calendar", label: "Calendar", icon: <Icon><rect x="3" y="4" width="18" height="18" rx="2" /><path d="M16 2v4M8 2v4M3 10h18" /></Icon> },
  { to: "/onboarding", label: "My profile", icon: <Icon><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></Icon> },
];
const isActive = (path, to) => path.startsWith(to) || (to === "/tracker" && path.startsWith("/drafts/"));

/** Avatar with a dropdown: who is signed in, edit profile, sign out. `side` opens it beside the sidebar. */
function UserMenu({ user, side = false, showName = false }) {
  const [open, setOpen] = useState(false);
  const box = useRef(null);
  useEffect(() => {
    if (!open) return;
    const away = (e) => !box.current?.contains(e.target) && setOpen(false);
    const esc = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", away);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", away); document.removeEventListener("keydown", esc); };
  }, [open]);
  const item = "block w-full px-4 py-2 text-left text-sm text-zinc-700 transition hover:bg-zinc-50";
  return (
    <div ref={box} className="relative">
      <button type="button" onClick={() => setOpen(!open)} aria-haspopup="menu" aria-expanded={open} aria-label="Account menu"
        className={cx("flex w-full items-center gap-3 rounded-xl text-left transition", showName && "p-1.5 hover:bg-zinc-100")}>
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-zinc-900 text-xs font-semibold text-white ring-2 ring-white transition hover:ring-zinc-300 active:scale-95">{initials(user.name)}</span>
        {showName && <span className="min-w-0"><span className="block truncate text-sm font-medium text-zinc-900">{user.name}</span><span className="block truncate text-xs text-zinc-500">{user.email}</span></span>}
      </button>
      {open && (
        <div role="menu" className={cx("anim-up absolute z-50 w-64 glass-strong overflow-hidden rounded-xl py-1", side ? "bottom-0 left-full ml-3" : "right-0 mt-2")}>
          <div className="border-b border-zinc-100 px-4 py-3">
            <div className="truncate text-sm font-semibold text-zinc-900">{user.name}</div>
            <div className="truncate text-xs text-zinc-500">{user.email}</div>
          </div>
          <button role="menuitem" className={item} onClick={() => { setOpen(false); navigate("/onboarding"); }}>Edit profile</button>
          <button role="menuitem" className={cx(item, "text-rose-600 hover:bg-rose-50")} onClick={() => { setSession(null); navigate("/"); }}>Sign out</button>
        </div>
      )}
    </div>
  );
}

function Logo({ label = true }) {
  return (
    <Link to="/discover" className="flex items-center gap-2 text-lg font-bold text-zinc-900">
      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-zinc-900 text-sm text-white">✦</span>
      {label && "OutreachAI"}
    </Link>
  );
}

function Shell({ session, path, children }) {
  const [open, setOpen] = useState(() => { try { return localStorage.getItem("outreachai.nav") !== "closed"; } catch { return true; } });
  const toggle = () => {
    setOpen(!open);
    try { localStorage.setItem("outreachai.nav", open ? "closed" : "open"); } catch { /* storage unavailable: just don't persist */ }
  };
  return (
    <div className="min-h-screen md:flex">
      <aside className={cx("sticky top-0 hidden h-screen shrink-0 glass flex-col rounded-none border-y-0 border-l-0 p-3 transition-[width] duration-300 md:flex", open ? "w-56" : "w-[4.5rem]")}>
        <div className="mb-4 flex items-center justify-between px-1.5 pt-1"><Logo label={open} /></div>
        <button type="button" onClick={toggle} aria-label={open ? "Collapse sidebar" : "Expand sidebar"} title={open ? "Collapse" : "Expand"}
          className="mb-3 grid h-8 w-8 place-items-center self-start rounded-lg text-zinc-400 transition hover:bg-zinc-100 hover:text-zinc-700">
          <svg className={cx("h-4 w-4 transition-transform duration-300", open && "rotate-180")} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m9 6 6 6-6 6" /></svg>
        </button>
        <nav className="flex flex-1 flex-col gap-1">
          {NAV.map((n) => (
            <Link key={n.to} to={n.to} title={open ? undefined : n.label}
              className={cx("flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition",
                isActive(path, n.to) ? "bg-zinc-900 text-white shadow-sm" : "text-zinc-600 hover:bg-zinc-100")}>
              {n.icon}{open && <span className="truncate">{n.label}</span>}
            </Link>
          ))}
        </nav>
        <UserMenu user={session.user} side showName={open} />
      </aside>

      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-30 flex items-center justify-between glass-strong rounded-none border-x-0 border-t-0 px-4 py-2.5 md:hidden">
          <Logo />
          <UserMenu user={session.user} />
        </header>
        <main className="mx-auto max-w-6xl px-4 py-6 pb-24 md:pb-8"><div key={path.split("/")[1]} className="anim-up">{children}</div></main>
        <footer className="mx-auto hidden max-w-6xl px-4 pb-8 text-xs text-zinc-400 md:block">
          Assignment build: test emails only go to your own address. Nothing is ever sent to founders.
        </footer>
      </div>

      <nav className="fixed inset-x-0 bottom-0 z-30 glass-strong grid grid-cols-4 rounded-none border-x-0 border-b-0 md:hidden">
        {NAV.map((n) => (
          <Link key={n.to} to={n.to} className={cx("flex flex-col items-center gap-0.5 py-2 text-[11px] font-medium", isActive(path, n.to) ? "text-zinc-900" : "text-zinc-400")}>
            {n.icon}{n.label}
          </Link>
        ))}
      </nav>
    </div>
  );
}

/** Right after sign-in: a new user (empty profile) must set it up first, so they land on the CV drag-and-drop, not on founders. */
function Gate() {
  useEffect(() => {
    let live = true;
    api("/api/profile")
      .then((p) => live && navigate(profileIsEmpty(p) ? "/onboarding" : "/discover"))
      .catch(() => live && navigate("/discover"));
    return () => { live = false; };
  }, []);
  return <div className="grid min-h-screen place-items-center text-zinc-400"><Spinner className="h-8 w-8" /></div>;
}

export default function App() {
  const path = usePath();
  const session = useSession();

  useEffect(() => {
    if (!session && !PUBLIC.includes(path)) navigate("/");
  }, [path, session]);

  if (!session) return path === "/login" || path === "/register" ? <Auth mode={path.slice(1)} /> : <Home />;
  if (PUBLIC.includes(path)) return <Gate />;

  let page;
  if (path.startsWith("/drafts/")) page = <Draft key={path} id={path.split("/")[2]} />;
  else if (path === "/onboarding") page = <Onboarding />;
  else if (path === "/tracker") page = <Tracker />;
  else if (path === "/calendar") page = <Calendar />;
  else page = <Discover />;

  return <Shell session={session} path={path}>{page}</Shell>;
}