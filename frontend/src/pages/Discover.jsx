import { useCallback, useEffect, useState } from "react";
import { api, useSession } from "../api.js";
import { WEIGHTS, cx, initials, known, navigate, useDebounced } from "../lib.js";
import { Bar, Button, Card, Chip, Link, MatchPill, Modal, ScoreRing, Skeleton, useToast } from "../ui.jsx";

const PAGE_SIZE = 10;
const MAX_BATCH = 10;   // drafts created per click: keeps the batch quick and the review manageable
const SHORT = { skills: "Skills", industry: "Interests", education: "Education", experience: "Experience", location: "Location" };

function MiniBars({ components }) {
  return (
    <div className="flex items-end gap-1" aria-hidden="true">
      {WEIGHTS.map((w) => (
        <div key={w.key} title={`${SHORT[w.key]}: ${components[w.key]}`} className="flex h-8 w-2 items-end rounded-sm bg-zinc-100">
          <div className="w-full rounded-sm bg-blue-400 transition-all duration-700" style={{ height: `${Math.max(components[w.key], 4)}%` }} />
        </div>
      ))}
    </div>
  );
}

function Row({ item, rank, onOpen, delay, checked, drafted, onToggle }) {
  const topReason = item.reasons[0];
  const chips = WEIGHTS.filter((w) => item.components[w.key] > 0);
  return (
    <div className="relative">
    <input type="checkbox" checked={checked} disabled={drafted} onChange={() => onToggle(item.founderId)}
      aria-label={`Select ${item.startupName}`} title={drafted ? "A draft already exists" : "Select to create a draft"}
      className="absolute left-4 top-1/2 z-10 h-4 w-4 -translate-y-1/2 cursor-pointer accent-zinc-900 disabled:cursor-not-allowed disabled:opacity-40" />
    <button onClick={() => onOpen(item.founderId)} style={{ animationDelay: `${delay}ms` }}
      className={cx("anim-up group flex w-full items-center gap-4 rounded-xl p-4 pl-12 text-left shadow-sm ring-1 transition hover:-translate-y-0.5 hover:shadow-md",
        checked ? "bg-white/90 ring-2 ring-zinc-900" : "bg-white/60 ring-zinc-200/70 backdrop-blur-md hover:bg-white/85 hover:ring-zinc-300")}>
      <span className="hidden w-6 text-center text-sm font-medium text-zinc-400 sm:block">{rank}</span>
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-zinc-100 text-sm font-semibold text-zinc-700 transition group-hover:bg-zinc-900 group-hover:text-white">{initials(item.startupName)}</span>
      <span className="min-w-0 flex-1">
        <span className="block truncate font-semibold text-zinc-900">{item.startupName}</span>
        <span className="block truncate text-sm text-zinc-500">{[item.founderName, item.designation].filter(Boolean).join(" · ")}{known(item.location) ? ` · ${item.location}` : ""}</span>
        <span className="mt-1.5 flex flex-wrap items-center gap-1.5">
          {chips.length ? chips.map((w) => <Chip key={w.key} tone="indigo">{SHORT[w.key]} {item.components[w.key]}</Chip>) : <Chip>No overlap with your profile yet</Chip>}
          {drafted && <Chip tone="slate">Drafted ✓</Chip>}
        </span>
        {topReason && <span className="mt-1.5 block truncate text-xs text-zinc-500">{topReason}</span>}
      </span>
      <span className="hidden sm:block"><MiniBars components={item.components} /></span>
      <MatchPill score={item.score} className="self-start" />
    </button>
    </div>
  );
}

function SourceList({ title, sources }) {
  if (!sources?.length) return null;
  return (
    <div>
      <div className="mb-1 text-xs font-medium uppercase tracking-wide text-zinc-400">{title}</div>
      <ul className="space-y-1 text-sm">
        {sources.map((s, i) => (
          <li key={i} className="flex flex-wrap items-baseline gap-x-2">
            <a href={s.url} target="_blank" rel="noopener noreferrer" className="break-all text-blue-600 hover:underline">{s.name || s.url}</a>
            {s.factType && <Chip>{s.factType.toLowerCase()}</Chip>}
            <span className="text-xs text-zinc-400">checked {new Date(s.accessedAt).toLocaleDateString()}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function FounderPanel({ founderId, onClose }) {
  const toast = useToast();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [writing, setWriting] = useState(false);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    setShown(true);
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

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
      <div className={cx("absolute inset-0 bg-zinc-900/40 transition-opacity duration-300", shown ? "opacity-100" : "opacity-0")} onClick={onClose} />
      <aside className={cx("absolute inset-y-0 right-0 flex w-full max-w-xl flex-col bg-white shadow-2xl transition-transform duration-300", shown ? "translate-x-0" : "translate-x-full")}>
        <div className="flex items-center justify-between border-b border-zinc-200 px-5 py-3">
          <span className="text-sm font-medium text-zinc-500">Founder profile</span>
          <button onClick={onClose} aria-label="Close" className="rounded px-2 text-2xl leading-none text-zinc-400 hover:text-zinc-600">×</button>
        </div>
        <div className="flex-1 space-y-6 overflow-y-auto p-5">
          {error && <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p>}
          {!data && !error && <div className="space-y-3"><Skeleton className="h-16" /><Skeleton className="h-32" /><Skeleton className="h-40" /></div>}
          {data && (
            <div className="space-y-6">
              <div className="anim-up flex items-center gap-4">
                <span className="grid h-14 w-14 place-items-center rounded-full bg-zinc-900 text-lg font-semibold text-white">{initials(data.name)}</span>
                <div className="min-w-0 flex-1">
                  <h2 className="text-xl font-bold">{data.name}</h2>
                  <p className="text-sm text-zinc-500">{[data.designation, data.startup.name].filter(Boolean).join(" · ")}</p>
                  {data.linkedinUrl && <a href={data.linkedinUrl} target="_blank" rel="noopener noreferrer" className="text-sm text-blue-600 hover:underline">LinkedIn profile</a>}
                </div>
                <ScoreRing score={data.score} size={56} />
              </div>

              <Card className="anim-up space-y-3 bg-zinc-50 shadow-none">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold">{data.startup.name}</h3>
                  {data.startup.website && <a href={data.startup.website} target="_blank" rel="noopener noreferrer" className="text-sm text-blue-600 hover:underline">Website ↗</a>}
                </div>
                <p className="text-sm text-zinc-600">{data.startup.description}</p>
                <div className="flex flex-wrap gap-1.5 text-xs">
                  {known(data.startup.industry) && <Chip tone="indigo">{data.startup.industry}</Chip>}
                  {known(data.startup.location) && <Chip>{data.startup.location}</Chip>}
                  <Chip>Stage: {known(data.startup.stage) || "unknown"}</Chip>
                </div>
                {data.startup.tags.length > 0 && <div className="flex flex-wrap gap-1.5">{data.startup.tags.map((t) => <Chip key={t} tone="slate">#{t}</Chip>)}</div>}
              </Card>

              <div className="anim-up space-y-3">
                <h3 className="font-semibold">Why this match</h3>
                {WEIGHTS.map((w, i) => <Bar key={w.key} label={w.label} weight={w.weight} value={data.components[w.key]} delay={i * 80} />)}
                {data.reasons.length > 0
                  ? <ul className="list-disc space-y-1 pl-5 text-sm text-zinc-600">{data.reasons.map((r) => <li key={r}>{r}</li>)}</ul>
                  : <p className="text-sm text-zinc-500">Nothing in your profile overlaps with this startup yet. <Link to="/onboarding" className="text-blue-600 hover:underline">Add more details</Link> to improve matches.</p>}
              </div>

              <div className="anim-up space-y-3">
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
        <div className="border-t border-zinc-200 p-4">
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
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [more, setMore] = useState(false);
  const [error, setError] = useState("");
  const [openId, setOpenId] = useState(null);
  const [showHow, setShowHow] = useState(false);
  const [picked, setPicked] = useState(() => new Set());
  const [drafted, setDrafted] = useState(() => new Set());   // founders who already have a draft
  const [creating, setCreating] = useState(null);            // { done, total } while a batch runs

  useEffect(() => {
    api("/api/drafts").then((l) => setDrafted(new Set(l.map((d) => d.founderId)))).catch(() => { /* only used to skip duplicates */ });
  }, []);

  function toggle(id) {
    const next = new Set(picked);
    if (next.has(id)) next.delete(id);
    else if (next.size >= MAX_BATCH) return toast.error(`You can create up to ${MAX_BATCH} drafts at a time`);
    else next.add(id);
    setPicked(next);
  }
  const selectTop = () => setPicked(new Set(items.filter((i) => !drafted.has(i.founderId)).slice(0, 5).map((i) => i.founderId)));

  async function createDrafts() {
    const ids = [...picked].filter((id) => !drafted.has(id));
    setCreating({ done: 0, total: ids.length });
    const made = [];
    for (const founderId of ids) {
      try { made.push((await api("/api/drafts", { method: "POST", body: { founderId } })).id); } catch { /* counted as failed below */ }
      setCreating((c) => ({ ...c, done: c.done + 1 }));
    }
    setCreating(null);
    setPicked(new Set());
    if (!made.length) return toast.error("Could not create the drafts. Please try again.");
    const failed = ids.length - made.length;
    toast.success(`Created ${made.length} draft${made.length > 1 ? "s" : ""}${failed ? `, ${failed} failed` : ""}. Review each one before you use it.`);
    navigate(`/drafts/${made[made.length - 1]}`);   // newest first, so the "n of N" stepper walks through the whole batch
  }

  const dMin = useDebounced(minScore, 300);
  const dLoc = useDebounced(location, 400);
  const close = useCallback(() => setOpenId(null), []);

  const query = (p) => new URLSearchParams({
    page: p, size: PAGE_SIZE, minScore: dMin,
    ...(industry && { industry }), ...(dLoc.trim() && { location: dLoc.trim() }),
  }).toString();

  useEffect(() => {   // industry options for the filter, from the full list once
    api("/api/founders/recommendations?size=50").then((d) => setIndustries([...new Set(d.items.map((i) => i.industry).filter(known))].sort())).catch(() => {});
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
  const firstName = useSession()?.user?.name?.split(" ")[0];
  const top = items[0];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{firstName ? `${firstName}, here are your best matches` : "Founders ranked for you"}</h1>
          <p className="text-sm text-zinc-500">
            {loading ? "Ranking…" : `${total} founder${total === 1 ? "" : "s"} ${filtersOn ? "match your filters" : "in the dataset"}`}
            {" · "}<button onClick={() => setShowHow(true)} className="text-blue-600 hover:underline">How is this scored?</button>
          </p>
        </div>
      </div>

      {!loading && top && top.score > 0 && (
        <div className="anim-up glass-dark flex items-center justify-between gap-3 rounded-2xl px-4 py-3 text-sm text-white">
          <span className="min-w-0 truncate">Best match right now: <strong>{top.startupName}</strong> · {top.founderName}</span>
          <button onClick={() => setOpenId(top.founderId)} className="shrink-0 rounded-lg bg-white px-3 py-1 text-xs font-semibold text-zinc-900 transition hover:bg-zinc-100 active:scale-95">View</button>
        </div>
      )}

      <Card className="grid gap-4 sm:grid-cols-3">
        <label className="text-sm">
          <span className="mb-1 block font-medium text-zinc-700">Industry</span>
          <select value={industry} onChange={(e) => setIndustry(e.target.value)} className="w-full rounded-lg border-0 px-3 py-2 ring-1 ring-zinc-300 outline-none focus:ring-2 focus:ring-zinc-900">
            <option value="">All industries</option>
            {industries.map((i) => <option key={i}>{i}</option>)}
          </select>
        </label>
        <label className="text-sm">
          <span className="mb-1 block font-medium text-zinc-700">Location contains</span>
          <input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="e.g. Bengaluru" className="w-full rounded-lg border-0 px-3 py-2 ring-1 ring-zinc-300 outline-none focus:ring-2 focus:ring-zinc-900" />
        </label>
        <label className="text-sm">
          <span className="mb-1 flex justify-between font-medium text-zinc-700">Minimum score <span className="font-semibold tabular text-zinc-900">{minScore}</span></span>
          <input type="range" min="0" max="100" step="5" value={minScore} onChange={(e) => setMinScore(+e.target.value)} className="w-full accent-zinc-900" />
        </label>
      </Card>

      {picked.size > 0 && (
        <div role="region" aria-label="Create drafts" className="anim-up fixed bottom-20 left-1/2 z-40 glass-dark flex -translate-x-1/2 items-center gap-3 rounded-2xl py-2 pl-5 pr-2 text-sm text-white md:bottom-6">
          <span className="tabular">{picked.size} selected</span>
          <button onClick={() => setPicked(new Set())} disabled={!!creating} className="text-zinc-400 hover:text-white disabled:opacity-40">Clear</button>
          <button onClick={createDrafts} disabled={!!creating}
            className="rounded-xl bg-white px-4 py-2 font-semibold text-zinc-900 transition hover:bg-zinc-100 active:scale-95 disabled:opacity-70">
            {creating ? `Creating ${creating.done}/${creating.total}…` : `Create ${picked.size} draft${picked.size > 1 ? "s" : ""}`}
          </button>
        </div>
      )}

      {allZero && (
        <div className="anim-up rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900 ring-1 ring-amber-100">
          Nothing in your profile overlaps with these startups yet, so everyone scores 0. <Link to="/onboarding" className="font-medium underline">Add skills and interests</Link> to see a real ranking.
        </div>
      )}
      {error && <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p>}

      {!loading && items.length > 0 && (
        <div className="flex items-center justify-between text-sm text-zinc-500">
          <span>Tick founders to create drafts in one go (up to {MAX_BATCH}).</span>
          <span className="flex gap-3">
            <button onClick={selectTop} className="font-medium text-zinc-700 hover:text-zinc-900">Select top 5</button>
            {picked.size > 0 && <button onClick={() => setPicked(new Set())} className="hover:text-zinc-800">Clear</button>}
          </span>
        </div>
      )}

      <div className="space-y-3">
        {loading && Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-24" />)}
        {!loading && items.map((item, i) => <Row key={item.founderId} item={item} rank={i + 1} onOpen={setOpenId} delay={Math.min(i, 8) * 40}
          checked={picked.has(item.founderId)} drafted={drafted.has(item.founderId)} onToggle={toggle} />)}
        {!loading && !error && items.length === 0 && (
          <Card className="py-10 text-center text-zinc-500">
            No founders match these filters.{" "}
            <button className="text-blue-600 hover:underline" onClick={() => { setMinScore(0); setIndustry(""); setLocation(""); }}>Clear filters</button>
          </Card>
        )}
      </div>

      {!loading && items.length < total && <div className="text-center"><Button variant="secondary" loading={more} onClick={loadMore}>Show more ({total - items.length} left)</Button></div>}

      {openId && <FounderPanel founderId={openId} onClose={close} />}
      {showHow && (
        <Modal title="How matches are scored" onClose={() => setShowHow(false)}>
          <p className="mb-3 text-sm text-zinc-600">A fixed formula, not an AI guess: the same profile and data always give the same ranking. Each part is scored 0–100, then weighted.</p>
          <table className="w-full text-sm">
            <tbody>{WEIGHTS.map((w) => <tr key={w.key} className="border-t border-zinc-100"><td className="py-1.5">{w.label}</td><td className="py-1.5 text-right font-medium">{w.weight}%</td></tr>)}</tbody>
          </table>
          <p className="mt-3 text-xs text-zinc-500">These weights are an initial heuristic to tune, not a measure of how suitable you are. We never infer personal connections.</p>
        </Modal>
      )}
    </div>
  );
}