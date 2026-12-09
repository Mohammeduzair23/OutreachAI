import { useEffect, useState } from "react";
import { api } from "../api.js";
import { cx, timeAgo } from "../lib.js";
import { Avatar, Card, Link, Skeleton, StatCard, useToast } from "../ui.jsx";

const COLUMNS = [
  { key: "DRAFTED", label: "Drafted", manual: false, dot: "bg-slate-400" },
  { key: "TEST_SENT", label: "Test sent", manual: false, dot: "bg-amber-400" },
  { key: "CONTACTED", label: "Contacted", manual: true, dot: "bg-indigo-500" },
  { key: "REPLIED", label: "Replied", manual: true, dot: "bg-emerald-500" },
  { key: "ARCHIVED", label: "Archived", manual: true, dot: "bg-slate-300" },
];
const MANUAL = COLUMNS.filter((c) => c.manual);

export default function Tracker() {
  const toast = useToast();
  const [rows, setRows] = useState(null);
  const [error, setError] = useState("");
  const [over, setOver] = useState(null);
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    api("/api/outreach").then(setRows).catch((e) => setError(e.message));
  }, []);

  async function move(row, status) {
    if (row.status === status) return;
    const before = rows;
    setRows(rows.map((r) => (r.founderId === row.founderId ? { ...r, status, lastEventAt: new Date().toISOString() } : r)));   // optimistic
    try {
      await api("/api/outreach/events", { method: "POST", body: { founderId: row.founderId, eventType: status, generatedEmailId: row.draftId } });
    } catch (e) {
      setRows(before);
      toast.error(e.message);
    }
  }

  function onDrop(e, column) {
    e.preventDefault(); setOver(null); setDragging(false);
    const row = rows.find((r) => r.founderId === e.dataTransfer.getData("text/plain"));
    if (row && column.manual) move(row, column.key);
    else if (row && !column.manual) toast.info("Drafted and Test sent are set automatically.");
  }

  if (error) return <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p>;
  if (!rows) return <div className="grid gap-4 md:grid-cols-5">{COLUMNS.map((c) => <Skeleton key={c.key} className="h-64" />)}</div>;
  if (rows.length === 0) {
    return (
      <Card className="py-14 text-center">
        <div className="mb-3 text-4xl" aria-hidden="true">📬</div>
        <p className="mb-1 text-lg font-semibold">No outreach yet</p>
        <p className="mb-5 text-sm text-slate-500">Write an email to a founder and it will show up here.</p>
        <Link to="/discover" className="inline-block rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500">Find founders</Link>
      </Card>
    );
  }

  const count = (key) => rows.filter((r) => r.status === key).length;
  const reached = count("CONTACTED") + count("REPLIED");
  const replyRate = reached ? Math.round((count("REPLIED") / reached) * 100) : null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Outreach tracker</h1>
        <p className="mt-1 text-sm text-slate-500">Drag a card to Contacted, Replied or Archived, or use its buttons. You send emails yourself; this app only keeps the record.</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-4">
        <StatCard label="Founders" value={rows.length} hint="tracked" />
        <StatCard label="Contacted" value={reached} hint="by you" />
        <StatCard label="Replies" value={count("REPLIED")} />
        <StatCard label="Reply rate" value={replyRate === null ? "–" : `${replyRate}%`} hint={replyRate === null ? "no contacts yet" : `of ${reached}`} />
      </div>

      <div className="grid gap-4 md:grid-cols-5">
        {COLUMNS.map((col) => {
          const cards = rows.filter((r) => r.status === col.key);
          const target = dragging && col.manual;
          return (
            <section key={col.key} aria-label={col.label} onDragOver={(e) => { e.preventDefault(); setOver(col.key); }} onDragLeave={() => setOver(null)} onDrop={(e) => onDrop(e, col)}
              className={cx("min-h-[12rem] rounded-xl p-3 ring-1 transition",
                over === col.key ? (col.manual ? "bg-indigo-50 ring-indigo-300" : "bg-slate-100 ring-slate-300") : target ? "bg-indigo-50/40 ring-indigo-200 ring-dashed" : "bg-slate-100/60 ring-slate-200")}>
              <h2 className="mb-3 flex items-center justify-between text-sm font-semibold text-slate-700">
                <span className="flex items-center gap-2"><span className={cx("h-2 w-2 rounded-full", col.dot)} />{col.label}</span>
                <span className="rounded-full bg-white px-2 py-0.5 text-xs text-slate-500">{cards.length}</span>
              </h2>
              <div className="space-y-2">
                {cards.map((r) => (
                  <article key={r.founderId} draggable onDragStart={(e) => { e.dataTransfer.setData("text/plain", r.founderId); setDragging(true); }} onDragEnd={() => setDragging(false)}
                    className="anim-up cursor-grab rounded-lg bg-white p-3 text-sm shadow-sm ring-1 ring-slate-200 transition hover:shadow-md active:cursor-grabbing">
                    <div className="flex items-center gap-2.5">
                      <Avatar name={r.founderName} size={28} />
                      <div className="min-w-0">
                        <div className="truncate font-medium text-slate-900">{r.founderName}</div>
                        <div className="truncate text-xs text-slate-500">{r.startupName} · {timeAgo(r.lastEventAt)}</div>
                      </div>
                    </div>
                    {r.notes && <p className="mt-2 text-xs text-slate-600">“{r.notes}”</p>}
                    <div className="mt-2 flex flex-wrap gap-1">
                      {r.draftId && <Link to={`/drafts/${r.draftId}`} className="rounded px-1.5 py-0.5 text-xs font-medium text-indigo-600 hover:bg-indigo-50">Open</Link>}
                      {MANUAL.filter((m) => m.key !== r.status).map((m) => (
                        <button key={m.key} onClick={() => move(r, m.key)} className="rounded px-1.5 py-0.5 text-xs text-slate-500 hover:bg-slate-100">→ {m.label}</button>
                      ))}
                    </div>
                  </article>
                ))}
                {cards.length === 0 && <p className="rounded-lg border border-dashed border-slate-300 px-3 py-6 text-center text-xs text-slate-400">{col.manual ? "Drop a card here" : "Set automatically"}</p>}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
