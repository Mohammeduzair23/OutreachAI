import { useEffect } from "react";
import { setSession, useSession } from "./api.js";
import { cx, navigate, usePath } from "./lib.js";
import { Link } from "./ui.jsx";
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

function Shell({ session, path, children }) {
  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3">
          <Link to="/discover" className="flex items-center gap-2 text-lg font-bold text-slate-900">
            <span className="grid h-7 w-7 place-items-center rounded-lg bg-indigo-600 text-sm text-white">✦</span>
            OutreachAI
          </Link>
          <nav className="order-last flex w-full items-center gap-1 text-sm sm:order-none sm:w-auto">
            {NAV.map((n) => (
              <Link key={n.to} to={n.to}
                className={cx("rounded-lg px-3 py-1.5 font-medium transition",
                  path.startsWith(n.to) ? "bg-indigo-50 text-indigo-700" : "text-slate-600 hover:bg-slate-100")}>
                {n.label}
              </Link>
            ))}
          </nav>
          <div className="flex items-center gap-3 text-sm">
            <span className="hidden text-slate-500 sm:inline">{session.user.name}</span>
            <button onClick={() => { setSession(null); navigate("/login"); }}
              className="rounded-lg px-3 py-1.5 text-slate-600 hover:bg-slate-100">Sign out</button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6">{children}</main>
      <footer className="mx-auto max-w-6xl px-4 pb-8 text-xs text-slate-400">
        Assignment build: test emails only go to your own address. Nothing is ever sent to founders.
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

  if (!session) return <Auth />;

  let page;
  if (path.startsWith("/drafts/")) page = <Draft key={path} id={path.split("/")[2]} />;
  else if (path === "/onboarding") page = <Onboarding />;
  else if (path === "/tracker") page = <Tracker />;
  else page = <Discover />;

  return <Shell session={session} path={path}>{page}</Shell>;
}
