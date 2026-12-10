import { useEffect, useRef, useState } from "react";
import { cx } from "../lib.js";
import { Chip, Link, MatchPill } from "../ui.jsx";

// Illustrative sample data only: fictional companies, not real people.
const SKILLS = ["Java", "Spring Boot", "PostgreSQL", "React", "Python", "APIs", "Machine Learning", "Payments"];
const SAMPLE = [
  { id: "ledgerly", name: "Ledgerly", founder: "Asha", title: "Co-founder & CTO", pitch: "Payments infrastructure for small businesses", tags: ["Java", "Spring Boot", "Payments", "PostgreSQL"] },
  { id: "nimbus", name: "Nimbus Labs", founder: "Rohan", title: "Founder & CEO", pitch: "Developer tools for testing APIs", tags: ["React", "APIs", "Node.js", "TypeScript"] },
  { id: "kisan", name: "Kisan AI", founder: "Meera", title: "Co-founder", pitch: "Farm advisory powered by language models", tags: ["Python", "Machine Learning", "NLP", "React"] },
];

function useReveal() {
  const ref = useRef(null);
  const [shown, setShown] = useState(typeof IntersectionObserver === "undefined");
  useEffect(() => {
    if (shown || !ref.current) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setShown(true); io.disconnect(); } }, { threshold: 0.15 });
    io.observe(ref.current);
    return () => io.disconnect();
  }, [shown]);
  return [ref, shown];
}

function Reveal({ children, className }) {
  const [ref, shown] = useReveal();
  return <div ref={ref} className={cx("transition duration-700 ease-out", shown ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0", className)}>{children}</div>;
}

function Demo() {
  const [skills, setSkills] = useState(["Java", "Spring Boot", "Payments"]);
  const [picked, setPicked] = useState(null);
  const toggle = (s) => setSkills((cur) => (cur.includes(s) ? cur.filter((x) => x !== s) : [...cur, s]));

  const ranked = SAMPLE.map((c) => {
    const hit = c.tags.filter((t) => skills.includes(t));
    return { ...c, hit, score: Math.round((hit.length / c.tags.length) * 100) };
  }).sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));
  const active = ranked.find((c) => c.id === picked) || ranked[0];
  const list = (a) => (a.length > 1 ? `${a.slice(0, -1).join(", ")} and ${a[a.length - 1]}` : a[0]);

  return (
    <div className="glass overflow-hidden rounded-3xl">
      <div className="border-b border-zinc-200 px-5 py-4">
        <div className="mb-2 flex items-center justify-between text-xs">
          <span className="font-medium text-zinc-500">1 · Pick the skills you have</span>
          <span className="text-zinc-400">Illustrative sample, not real people</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {SKILLS.map((s) => (
            <button key={s} type="button" onClick={() => toggle(s)} aria-pressed={skills.includes(s)}
              className={cx("rounded-full px-3 py-1 text-xs font-medium ring-1 transition active:scale-95",
                skills.includes(s) ? "bg-zinc-900 text-white ring-zinc-900" : "bg-white/70 text-zinc-600 ring-zinc-300 backdrop-blur hover:bg-white")}>
              {s}
            </button>
          ))}
        </div>
      </div>
      <div className="grid md:grid-cols-2">
        <div className="space-y-2 border-b border-zinc-200 p-4 md:border-b-0 md:border-r">
          <div className="px-1 text-xs font-medium text-zinc-500">2 · Ranked founders</div>
          {ranked.map((c) => (
            <button key={c.id} type="button" onClick={() => setPicked(c.id)}
              className={cx("w-full rounded-xl p-3 text-left ring-1 transition", c.id === active.id ? "bg-white/90 ring-zinc-400" : "bg-white/50 ring-zinc-200/80 hover:bg-white/80")}>
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="truncate font-semibold">{c.name}</div>
                  <div className="truncate text-xs text-zinc-500">{c.pitch}</div>
                  <div className="mt-0.5 truncate text-xs text-zinc-400">{c.founder} · {c.title}</div>
                </div>
                <MatchPill score={c.score} />
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {c.tags.map((t) => (
                  <span key={t} className={cx("rounded-full px-2 py-0.5 text-xs ring-1 transition",
                    c.hit.includes(t) ? "bg-blue-50 text-blue-700 ring-blue-300" : "bg-zinc-100 text-zinc-500 ring-zinc-200")}>
                    {c.hit.includes(t) && "✓ "}{t}
                  </span>
                ))}
              </div>
            </button>
          ))}
        </div>
        <div className="p-4">
          <div className="mb-2 px-1 text-xs font-medium text-zinc-500">3 · A draft you review before anything is sent</div>
          <div className="rounded-xl ring-1 ring-zinc-200">
            <div className="border-b border-zinc-200 px-4 py-2 text-xs text-zinc-500">To: <span className="text-zinc-900">{active.founder} ({active.name})</span></div>
            <div className="border-b border-zinc-200 px-4 py-2 text-xs text-zinc-500">Subject: <span className="font-medium text-zinc-900">{active.hit.length ? `${active.hit[0]} student curious about ${active.name}` : "Select a skill to see the subject"}</span></div>
            <div className="px-4 py-3 text-[13px] leading-relaxed text-zinc-700">
              {active.hit.length ? (
                <>
                  <p>Hi {active.founder},</p>
                  <p className="mt-2">I work with {list(active.hit)}, which lines up with what {active.name} builds: {active.pitch.toLowerCase()}.</p>
                  <p className="mt-2">Would you be open to a short chat about how I could contribute?</p>
                </>
              ) : <p className="text-zinc-400">No overlap yet. The real tool only mentions skills that match, and never invents a connection.</p>}
            </div>
          </div>
          <p className="mt-2 px-1 text-xs text-zinc-400">In the real app you edit this, send a test to yourself, and nothing goes to founders.</p>
        </div>
      </div>
    </div>
  );
}

const STEPS = [
  ["Add your background", "Upload a CV or fill a short form. You confirm every fact before it is used."],
  ["See who to contact", "Founders ranked by a fixed formula, each with the reasons and source links."],
  ["Review, then send", "A short draft built only from true facts. Edit it, test it on yourself, track what happens."],
];
const TRUST = [
  ["No hidden AI", "Matching is a transparent formula. Same profile, same ranking, every time."],
  ["Every fact has a source", "Founder and startup details link to the public page they came from."],
  ["You stay in control", "Nothing is sent to a founder. Test emails go only to your own address."],
];

export default function Home() {
  return (
    <div className="min-h-screen">
      <header className="glass-strong sticky top-0 z-30 rounded-none border-x-0 border-t-0">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <Link to="/" className="flex items-center gap-2 text-lg font-bold">
            <span className="grid h-7 w-7 place-items-center rounded-lg bg-zinc-900 text-sm text-white">✦</span>OutreachAI
          </Link>
          <nav className="flex items-center gap-2 text-sm font-medium">
            <Link to="/login" className="rounded-lg px-3 py-1.5 text-zinc-600 transition hover:bg-zinc-100">Sign in</Link>
            <Link to="/register" className="rounded-lg bg-zinc-900 px-3.5 py-1.5 text-white transition hover:bg-zinc-800 active:scale-[.98]">Get started</Link>
          </nav>
        </div>
      </header>

      <section className="relative mx-auto max-w-6xl px-4 pb-10 pt-16 text-center sm:pt-24">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 hidden lg:block">
          <div className="glass anim-float absolute left-6 top-28 rounded-2xl px-4 py-3 text-left text-sm shadow-lg"><div className="text-xs text-zinc-500">Match score</div><div className="font-semibold tabular text-emerald-700">92% match</div></div>
          <div className="glass anim-float absolute right-8 top-44 rounded-2xl px-4 py-3 text-left text-sm shadow-lg" style={{ animationDelay: "-5s" }}><div className="text-xs text-zinc-500">Draft</div><div className="font-semibold">Ready to review ✓</div></div>
        </div>
        <div className="anim-up"><Chip tone="slate">Built for people who want to work at Indian startups</Chip></div>
        <h1 className="anim-up mx-auto mt-5 max-w-3xl text-4xl font-bold leading-tight tracking-tight sm:text-6xl" style={{ animationDelay: "80ms" }}>
          Cold-email the right founders, <span className="text-shimmer">without the guesswork.</span>
        </h1>
        <p className="anim-up mx-auto mt-5 max-w-xl text-base text-zinc-600 sm:text-lg" style={{ animationDelay: "160ms" }}>
          Tell us what you can do. We rank Indian startup founders by what you have in common, show why, and help you write a short email that is true.
        </p>
        <div className="anim-up mt-8 flex flex-wrap items-center justify-center gap-3" style={{ animationDelay: "240ms" }}>
          <Link to="/register" className="rounded-lg bg-zinc-900 px-5 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-zinc-800 active:scale-[.98]">Create free account</Link>
          <button type="button" onClick={() => document.getElementById("demo")?.scrollIntoView({ behavior: "smooth" })} className="rounded-lg bg-white px-5 py-2.5 text-sm font-medium text-zinc-700 ring-1 ring-zinc-300 transition hover:bg-zinc-50">Try the demo ↓</button>
        </div>
      </section>

      <section id="demo" className="mx-auto max-w-5xl scroll-mt-20 px-4 pb-16">
        <Reveal><Demo /></Reveal>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-16">
        <Reveal>
          <h2 className="mb-6 text-center text-2xl font-bold">How it works</h2>
          <div className="grid gap-4 sm:grid-cols-3">
            {STEPS.map(([t, d], i) => (
              <div key={t} className="glass rounded-2xl p-5 transition duration-300 hover:-translate-y-1 hover:shadow-xl">
                <span className="grid h-7 w-7 place-items-center rounded-full bg-zinc-100 text-sm font-semibold tabular">{i + 1}</span>
                <h3 className="mt-3 font-semibold">{t}</h3>
                <p className="mt-1 text-sm text-zinc-600">{d}</p>
              </div>
            ))}
          </div>
        </Reveal>
      </section>

      <section className="glass-strong rounded-none border-x-0">
        <Reveal className="mx-auto grid max-w-6xl gap-8 px-4 py-14 sm:grid-cols-3">
          {TRUST.map(([t, d]) => (
            <div key={t}><h3 className="font-semibold">{t}</h3><p className="mt-1 text-sm text-zinc-600">{d}</p></div>
          ))}
        </Reveal>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16 text-center">
        <Reveal>
          <h2 className="text-2xl font-bold sm:text-3xl">Ready to find your first match?</h2>
          <Link to="/register" className="mt-6 inline-block rounded-lg bg-zinc-900 px-5 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-zinc-800 active:scale-[.98]">Get started</Link>
        </Reveal>
      </section>
      <footer className="border-t border-zinc-200 py-6 text-center text-xs text-zinc-400">OutreachAI · Assignment build. Nothing is ever sent to founders.</footer>
    </div>
  );
}