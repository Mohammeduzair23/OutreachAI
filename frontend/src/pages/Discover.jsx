import { useCallback, useEffect, useState } from "react";
import { api } from "../api.js";
import { WEIGHTS, cx, known, matchLabel, navigate, profileStrength, useDebounced } from "../lib.js";
import { AvatarPair, Bar, Button, Card, Chip, Link, MatchBadge, Meter, Modal, ScoreRing, Skeleton, StatCard, useToast } from "../ui.jsx";

const PAGE_SIZE = 10;
const SHORT = { skills: "Skills", industry: "Interests", education: "Education", experience: "Experience", location: "Location" };
const ACCENT = { emerald: "bg-emerald-400", indigo: "bg-indigo-400", amber: "bg-amber-400", slate: "bg-slate-200" };

function MiniBars({ components }) {
  return (
    <div className="flex items-end gap-1" aria-hidden="true">
      {WEIGHTS.map((w) => (
        <div key={w.key} title={`${SHORT[w.key]}: ${components[w.key]}`} className="flex h-8 w-2 items-end rounded-sm bg-slate-100">
          <div className="w-full rounded-sm bg-indigo-400 transition-all duration-700" style={{ height: `${Math.max(components[w.key], 4)}%` }} />
        </div>
      ))}
    </div>
  );
}

function Row({ item, rank, onOpen, delay }) {
  const [, tone] = matchLabel(item.score);
  const chips = WEIGHTS.filter((w) => item.components[w.key] > 0);
  return (
    <button onClick={() => onOpen(item.founderId)} style={{ animationDelay: `${delay}ms` }}
      className="anim-up group relative flex w-full items-center gap-4 overflow-hidden rounded-xl bg-white p-4 pl-5 text-left shadow-sm ring-1 ring-slate-200 transition hover:-translate-y-0.5 hover:shadow-md hover:ring-indigo-300">
      <span className={cx("absolute inset-y-0 left-0 w-1", ACCENT[tone])} />
      <span className="hidden w-5 text-center text-sm font-medium tabular-nums text-slate-400 sm:block">{rank}</span>
      <AvatarPair founder={item.founderName} startup={item.startupName} />
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="truncate font-semibold text-slate-900">{item.founderName}</span>
          <MatchBadge score={item.score} />
        </span>
        <span className="block truncate text-sm text-slate-500">{[item.designation, item.startupName].filter(Boolean).join(" · ")}{known(item.location) ? ` · ${item.location}` : ""}</span>
        <span className="mt-1.5 flex flex-wrap items-center gap-1.5">
          {chips.map((w) => <Chip key={w.key} tone="indigo">{SHORT[w.key]} {item.components[w.key]}</Chip>)}
        </span>
        {item.reasons[0]
          ? <span className="mt-1.5 block truncate text-xs text-slate-500">{item.reasons[0]}</span>
          : <span className="mt-1.5 block truncate text-xs text-slate-400">Add skills or interests to see why this founder could be relevant.</span>}
      </span>
      <span className="hidden sm:block"><MiniBars components={item.components} /></span>
      <ScoreRing score={item.score} />
      <svg className="hidden h-5 w-5 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-indigo-500 sm:block" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
        <path fillRule="evenodd" d="M7.3 14.7a1 1 0 0 1 0-1.4L10.6 10 7.3 6.7a1 1 0 0 1 1.4-1.4l4 4a1 1 0 0 1 0 1.4l-4 4a1 1 0 0 1-1.4 0Z" clipRule="evenodd" />
      </svg>
    </button>
  );
}

function SourceList({ title, sources }) {
  if (!sources?.length) return null;
  return (
    <div>
      <div className="mb-1 text-xs font-medium uppercase tracking-wide text-slate-400">{title}</div>
      <ul className="space-y-1 text-sm">
        {sources.map((s, i) => (
          <li key={i} className="flex flex-wrap items-baseline gap-x-2">
            <a href={s.url} target="_blank" rel="noopener noreferrer" className="break-all text-indigo-600 hover:underline">{s.name || s.url}</a>
            {s.factType && <Chip>{s.factType.toLowerCase()}</Chip>}
            <span className="text-xs text-slate-400">checked {new Date(s.accessedAt).toLocaleDateString()}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function NavButton({ label, onClick, disabled, children }) {
  return (
    <button onClick={onClick} disabled={disabled} aria-label={label}
      className="grid h-8 w-8 place-items-center rounded-lg text-slate-500 transition hover:bg-slate-100 disabled:opacity-30 disabled:hover:bg-transparent">{children}</button>
  );
}

function FounderPanel({ founderId, ids, onNavigate, onClose }) {
  const toast = useToast();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [writing, setWriting] = useState(false);
  const [shown, setShown] = useState(false);
  const index = ids.indexOf(founderId);
  const go = useCallback((d) => { const next = ids[index + d]; if (next) onNavigate(next); }, [ids, index, onNavigate]);

  useEffect(() => { setShown(true); }, []);
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowRight" || e.key === "ArrowDown") go(1);
      else if (e.key === "ArrowLeft" || e.key === "ArrowUp") go(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, go]);

  useEffect(() => {
    let live = true;
    setData(null); setError("");
    api(`/api/founders/${founderId}`).then((d) => live && setData(d)).catch((e) => live && setError(e.message));
    return () => { live = false; };
  }, [founderId]);

  async function write() {
    setWriting(true);
    try {
      const draft = await api("/api/drafts", { method: "POST", body: { founderId } });
      navigate(`/drafts/${draft.id}`);
    } catch (e) {
      toast.error(e.message);
      setWriting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-40" role="dialog" aria-modal="true" aria-label="Founder profile">
      <div className={cx("absolute inset-0 bg-slate-900/40 backdrop-blur-[1px] transition-opacity duration-300", shown ? "opacity-100" : "opacity-0")} onClick={onClose} />
      <aside className={cx("absolute inset-y-0 right-0 flex w-full max-w-xl flex-col bg-white shadow-2xl transition-transform duration-300", shown ? "translate-x-0" : "translate-x-full")}>
        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-2.5">
          <div className="flex items-center gap-1">
            <NavButton label="Previous founder" onClick={() => go(-1)} disabled={index <= 0}>
              <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path fillRule="evenodd" d="M12.7 5.3a1 1 0 0 1 0 1.4L9.4 10l3.3 3.3a1 1 0 0 1-1.4 1.4l-4-4a1 1 0 0 1 0-1.4l4-4a1 1 0 0 1 1.4 0Z" clipRule="evenodd" /></svg>
            </NavButton>
            <NavButton label="Next founder" onClick={() => go(1)} disabled={index < 0 || index >= ids.length - 1}>
              <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path fillRule="evenodd" d="M7.3 14.7a1 1 0 0 1 0-1.4L10.6 10 7.3 6.7a1 1 0 0 1 1.4-1.4l4 4a1 1 0 0 1 0 1.4l-4 4a1 1 0 0 1-1.4 0Z" clipRule="evenodd" /></svg>
            </NavButton>
            <span className="ml-2 text-xs text-slate-400">{index + 1} of {ids.length} <span className="hidden sm:inline">· use ← → keys</span></span>
          </div>
          <button onClick={onClose} aria-label="Close" className="rounded px-2 text-2xl leading-none text-slate-400 hover:text-slate-600">×</button>
        </div>
        <div className="flex-1 space-y-6 overflow-y-auto p-5">
          {error && <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p>}
          {!data && !error && <div className="space-y-3"><Skeleton className="h-16" /><Skeleton className="h-32" /><Skeleton className="h-40" /></div>}
          {data && (
            <div key={data.founderId} className="anim-up space-y-6">
              <div className="flex items-center gap-4">
                <AvatarPair founder={data.name} startup={data.startup.name} size={56} />
                <div className="min-w-0 flex-1">
                  <h2 className="text-xl font-bold">{data.name}</h2>
                  <p className="text-sm text-slate-500">{[data.designation, data.startup.name].filter(Boolean).join(" · ")}</p>
                  <div className="mt-1 flex items-center gap-3"><MatchBadge score={data.score} />{data.linkedinUrl && <a href={data.linkedinUrl} target="_blank" rel="noopener noreferrer" className="text-sm text-indigo-600 hover:underline">LinkedIn profile</a>}</div>
                </div>
                <ScoreRing score={data.score} size={56} />
              </div>

              <Card className="space-y-3 bg-slate-50 shadow-none">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold">{data.startup.name}</h3>
                  {data.startup.website && <a href={data.startup.website} target="_blank" rel="noopener noreferrer" className="text-sm text-indigo-600 hover:underline">Website ↗</a>}
                </div>
                <p className="text-sm leading-relaxed text-slate-600">{data.startup.description}</p>
                <div className="flex flex-wrap gap-1.5 text-xs">
                  {known(data.startup.industry) && <Chip tone="indigo">{data.startup.industry}</Chip>}
                  {known(data.startup.location) && <Chip>{data.startup.location}</Chip>}
                  <Chip>Stage: {known(data.startup.stage) || "unknown"}</Chip>
                </div>
                {data.startup.tags.length > 0 && <div className="flex flex-wrap gap-1.5">{data.startup.tags.map((t) => <Chip key={t} tone="slate">#{t}</Chip>)}</div>}
              </Card>

              <div className="space-y-3">
                <h3 className="font-semibold">Why this match</h3>
                {WEIGHTS.map((w, i) => <Bar key={w.key} label={w.label} weight={w.weight} value={data.components[w.key]} delay={i * 80} />)}
                {data.reasons.length > 0
                  ? <ul className="list-disc space-y-1 pl-5 text-sm text-slate-600">{data.reasons.map((r) => <li key={r}>{r}</li>)}</ul>
                  : <p className="text-sm text-slate-500">Nothing in your profile overlaps with this startup yet. <Link to="/onboarding" className="text-indigo-600 hover:underline">Add more details</Link> to improve matches.</p>}
              </div>

              <div className="space-y-3">
                <h3 className="font-semibold">Sources</h3>
                <SourceList title="Startup facts" sources={data.startup.sources} />
                <SourceList title="Founder facts" sources={data.founderSources} />
                <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800 ring-1 ring-amber-100">
                  Email: <strong>{data.emailStatus.toLowerCase()}</strong>. We never guess addresses; nothing is ever sent to founders from this app.
                </p>
              </div>
            </div>
          )}
        </div>
        <div className="border-t border-slate-200 bg-white p-4">
          <Button className="w-full" loading={writing} disabled={!data} onClick={write}>Write email to {data ? data.name.split(" ")[0] : "…"}</Button>
        </div>
      </aside>
    </div>
  );
}

export default function Discover() {
  const toast = useToast();
  const [minScore, setMinScore] = useState(0);
  const [industry, setIndustry] = useState("");
  const [location, setLocation] = useState("");
  const [industries, setIndustries] = useState([]);
  const [strength, setStrength] = useState(null);
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [more, setMore] = useState(false);
  const [error, setError] = useState("");
  const [openId, setOpenId] = useState(null);
  const [showHow, setShowHow] = useState(false);

  const dMin = useDebounced(minScore, 300);
  const dLoc = useDebounced(location, 400);
  const close = useCallback(() => setOpenId(null), []);

  const query = (p) => new URLSearchParams({
    page: p, size: PAGE_SIZE, minScore: dMin,
    ...(industry && { industry }), ...(dLoc.trim() && { location: dLoc.trim() }),
  }).toString();

  useEffect(() => {   // industry options + profile strength, once
    api("/api/founders/recommendations?size=50").then((d) => setIndustries([...new Set(d.items.map((i) => i.industry).filter(known))].sort())).catch(() => {});
    api("/api/profile").then((p) => setStrength(profileStrength(p))).catch(() => {});
  }, []);

  useEffect(() => {   // first page whenever filters change
    let live = true;
    setLoading(true); setError("");
    api(`/api/founders/recommendations?${query(0)}`)
      .then((d) => { if (live) { setItems(d.items); setTotal(d.total); setPage(0); } })
      .catch((e) => live && setError(e.message))
      .finally(() => live && setLoading(false));
    return () => { live = false; };
  }, [dMin, industry, dLoc]);

  async function loadMore() {
    setMore(true);
    try {
      const d = await api(`/api/founders/recommendations?${query(page + 1)}`);
      setItems((cur) => [...cur, ...d.items]); setPage(page + 1); setTotal(d.total);
    } catch (e) { toast.error(e.message); } finally { setMore(false); }
  }

  const allZero = !loading && items.length > 0 && items.every((i) => i.score === 0);
  const filtersOn = minScore > 0 || industry || location.trim();
  const best = items[0];
  const select = "w-full rounded-lg border-0 bg-white px-3 py-2 text-sm ring-1 ring-slate-300 outline-none transition focus:ring-2 focus:ring-indigo-500";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Founders ranked for you</h1>
        <p className="mt-1 text-sm text-slate-500">
          Every match shows its reasons and its sources. <button onClick={() => setShowHow(true)} className="font-medium text-indigo-600 hover:underline">How is this scored?</button>
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard label={filtersOn ? "Matching filters" : "Founders"} value={loading ? "–" : total} hint="in the dataset" sub="Every founder links to public sources" />
        <StatCard label="Best match" value={loading || !best ? "–" : best.score} hint={best ? `${best.founderName.split(" ")[0]} · ${best.startupName}` : ""}
          sub={best ? matchLabel(best.score)[0] : "Add skills to get a ranking"} />
        <StatCard label="Profile strength" value={strength ? `${strength.pct}%` : "–"}>
          <Meter value={strength?.pct ?? 0} className="mt-2" />
          {strength && strength.pct < 100 && <Link to="/onboarding" className="mt-2 block text-xs font-medium text-indigo-600 hover:underline">Complete your profile for better matches →</Link>}
        </StatCard>
      </div>

      <Card className="grid gap-4 sm:grid-cols-3">
        <label className="text-sm">
          <span className="mb-1 block font-medium text-slate-700">Industry</span>
          <select value={industry} onChange={(e) => setIndustry(e.target.value)} className={select}>
            <option value="">All industries</option>
            {industries.map((i) => <option key={i}>{i}</option>)}
          </select>
        </label>
        <label className="text-sm">
          <span className="mb-1 block font-medium text-slate-700">Location contains</span>
          <input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="e.g. Bengaluru" className={select} />
        </label>
        <label className="text-sm">
          <span className="mb-1 flex justify-between font-medium text-slate-700">Minimum score <span className="text-indigo-600">{minScore}</span></span>
          <input type="range" min="0" max="100" step="5" value={minScore} onChange={(e) => setMinScore(+e.target.value)} className="mt-2 w-full accent-indigo-600" />
        </label>
      </Card>

      {allZero && (
        <div className="anim-up rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900 ring-1 ring-amber-100">
          Nothing in your profile overlaps with these startups yet, so everyone scores 0. <Link to="/onboarding" className="font-medium underline">Add skills and interests</Link> to see a real ranking.
        </div>
      )}
      {error && <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p>}

      <div className="space-y-3">
        {loading && Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-24" />)}
        {!loading && items.map((item, i) => <Row key={item.founderId} item={item} rank={i + 1} onOpen={setOpenId} delay={Math.min(i, 8) * 40} />)}
        {!loading && !error && items.length === 0 && (
          <Card className="py-12 text-center">
            <div className="mb-2 text-3xl" aria-hidden="true">🔍</div>
            <p className="font-medium text-slate-700">No founders match these filters</p>
            <button className="mt-2 text-sm font-medium text-indigo-600 hover:underline" onClick={() => { setMinScore(0); setIndustry(""); setLocation(""); }}>Clear filters</button>
          </Card>
        )}
      </div>

      {!loading && items.length < total && <div className="text-center"><Button variant="secondary" loading={more} onClick={loadMore}>Show more ({total - items.length} left)</Button></div>}

      {openId && <FounderPanel founderId={openId} ids={items.map((i) => i.founderId)} onNavigate={setOpenId} onClose={close} />}
      {showHow && (
        <Modal title="How matches are scored" onClose={() => setShowHow(false)}>
          <p className="mb-3 text-sm text-slate-600">A fixed formula, not an AI guess: the same profile and data always give the same ranking. Each part is scored 0–100, then weighted.</p>
          <table className="w-full text-sm">
            <tbody>{WEIGHTS.map((w) => <tr key={w.key} className="border-t border-slate-100"><td className="py-1.5">{w.label}</td><td className="py-1.5 text-right font-medium">{w.weight}%</td></tr>)}</tbody>
          </table>
          <p className="mt-3 text-xs text-slate-500">These weights are an initial heuristic to tune, not a measure of how suitable you are. We never infer personal connections.</p>
        </Modal>
      )}
    </div>
  );
}
