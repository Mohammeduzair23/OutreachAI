import { useEffect, useState } from "react";
import { api } from "../api.js";
import { CalendarButton } from "../calendar.jsx";
import { cx, initials, timeAgo } from "../lib.js";
import { Button, Card, Link, Skeleton, useToast } from "../ui.jsx";

const COLUMNS = [
  { key: "DRAFTED", label: "Drafted", manual: false, dot: "bg-zinc-400" },
  { key: "TEST_SENT", label: "Test sent", manual: false, dot: "bg-blue-500" },
  { key: "CONTACTED", label: "Contacted", manual: true, dot: "bg-amber-500" },
  { key: "REPLIED", label: "Replied", manual: true, dot: "bg-emerald-500" },
  { key: "ARCHIVED", label: "Archived", manual: true, dot: "bg-zinc-300" },
];
const MANUAL = COLUMNS.filter((c) => c.manual);
const REMINDABLE = ["DRAFTED", "TEST_SENT", "CONTACTED"];   // follow-up reminders make no sense once replied or archived

export default function Tracker() {
  const toast = useToast();
  const [rows, setRows] = useState(null);
  const [error, setError] = useState("");
  const [over, setOver] = useState(null);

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
    e.preventDefault(); setOver(null);
    const row = rows.find((r) => r.founderId === e.dataTransfer.getData("text/plain"));
    if (row && column.manual) move(row, column.key);
    else if (row && !column.manual) toast.info("Drafted and Test sent are set automatically.");
  }

  if (error) return <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p>;
  if (!rows) return <div className="grid gap-4 md:grid-cols-5">{COLUMNS.map((c) => <Skeleton key={c.key} className="h-64" />)}</div>;
  if (rows.length === 0) {
    return (
      <Card className="py-12 text-center">
        <p className="mb-1 text-lg font-semibold">No outreach yet</p>
        <p className="mb-4 text-sm text-zinc-500">Write an email to a founder and it will show up here.</p>
        <Link to="/discover" className="inline-block rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800">Find founders</Link>
      </Card>
    );
  }

  const count = (k) => rows.filter((r) => r.status === k).length;
  const reached = count("CONTACTED") + count("REPLIED");
  const stats = [["People", rows.length], ["Contacted", reached], ["Replied", count("REPLIED")], ["Reply rate", reached ? `${Math.round((count("REPLIED") / reached) * 100)}%` : "–"]];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Outreach tracker</h1>
          <p className="max-w-xl text-sm text-zinc-500">Drag a card to Contacted, Replied or Archived, or use its buttons. You send emails yourself; this app only keeps the record.</p>
        </div>
        <dl className="flex gap-2">
          {stats.map(([k, v]) => (
            <div key={k} className="rounded-xl bg-white px-4 py-2 text-center shadow-sm ring-1 ring-zinc-200">
              <dd className="text-lg font-semibold tabular">{v}</dd>
              <dt className="text-xs text-zinc-500">{k}</dt>
            </div>
          ))}
        </dl>
      </div>
      <div className="-mx-4 flex snap-x gap-4 overflow-x-auto px-4 pb-2 md:mx-0 md:grid md:grid-cols-5 md:overflow-visible md:px-0">
        {COLUMNS.map((col) => {
          const cards = rows.filter((r) => r.status === col.key);
          return (
            <section key={col.key} onDragOver={(e) => { e.preventDefault(); setOver(col.key); }} onDragLeave={() => setOver(null)} onDrop={(e) => onDrop(e, col)}
              className={cx("min-h-[14rem] min-w-[16rem] shrink-0 snap-start rounded-xl p-3 ring-1 transition md:min-w-0", over === col.key ? (col.manual ? "bg-zinc-100 ring-zinc-900" : "bg-zinc-100 ring-zinc-300") : "bg-zinc-100/60 ring-zinc-200")}>
              <h2 className="mb-3 flex items-center justify-between text-sm font-semibold text-zinc-700"><span className="flex items-center gap-2"><span className={cx("h-2 w-2 rounded-full", col.dot)} />{col.label}</span><span className="rounded-full bg-white px-2 py-0.5 text-xs tabular text-zinc-500">{cards.length}</span></h2>
              <div className="space-y-2">
                {cards.map((r) => (
                  <article key={r.founderId} draggable onDragStart={(e) => e.dataTransfer.setData("text/plain", r.founderId)}
                    className="anim-up cursor-grab rounded-lg bg-white p-3 text-sm shadow-sm ring-1 ring-zinc-200 transition hover:shadow-md hover:ring-zinc-300 active:cursor-grabbing">
                    <div className="flex items-center gap-2.5">
                      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-zinc-100 text-xs font-semibold text-zinc-700">{initials(r.startupName)}</span>
                      <div className="min-w-0">
                        <div className="truncate font-medium text-zinc-900">{r.founderName}</div>
                        <div className="truncate text-xs text-zinc-500">{r.startupName} · {timeAgo(r.lastEventAt)}</div>
                      </div>
                    </div>
                    {r.notes && <p className="mt-1.5 text-xs text-zinc-600">“{r.notes}”</p>}
                    <div className="mt-2 flex flex-wrap gap-1">
                      {r.draftId && <Link to={`/drafts/${r.draftId}`} className="rounded px-1.5 py-0.5 text-xs font-medium text-zinc-900 hover:bg-zinc-100">Open</Link>}
                      {REMINDABLE.includes(r.status) && <CalendarButton founderName={r.founderName} startupName={r.startupName} draftId={r.draftId} label="📅 Remind me"
                        className="rounded px-1.5 py-0.5 text-xs font-medium text-blue-600 hover:bg-blue-50" />}
                      {MANUAL.filter((m) => m.key !== r.status).map((m) => (
                        <button key={m.key} onClick={() => move(r, m.key)} className="rounded px-1.5 py-0.5 text-xs text-zinc-500 hover:bg-zinc-100">→ {m.label}</button>
                      ))}
                    </div>
                  </article>
                ))}
                {cards.length === 0 && <div className="rounded-lg border border-dashed border-zinc-300 py-6 text-center text-xs text-zinc-400">{col.manual ? "Drop a card here" : "Fills automatically"}</div>}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
