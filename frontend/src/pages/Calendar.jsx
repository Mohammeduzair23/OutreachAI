import { useState } from "react";
import { useSession } from "../api.js";
import { loadReminders, saveReminders } from "../calendar.jsx";
import { cx, navigate } from "../lib.js";
import { Button, Card, Modal } from "../ui.jsx";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const pad = (n) => String(n).padStart(2, "0");
export const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/** 6 weeks x 7 days starting on the Sunday on or before the 1st, so the grid never changes height. */
export function monthGrid(year, month) {
  const first = new Date(year, month, 1);
  const start = new Date(year, month, 1 - first.getDay());
  return Array.from({ length: 42 }, (_, i) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + i));
}

function state(r, today) {
  if (r.done) return "done";
  return r.date < today ? "overdue" : "upcoming";
}
const CHIP = {
  upcoming: "border-l-2 border-blue-600 bg-blue-50 text-blue-900",
  overdue: "border-l-2 border-amber-500 bg-amber-50 text-amber-900",
  done: "border-l-2 border-zinc-300 bg-zinc-100 text-zinc-400 line-through",
};

export default function Calendar() {
  const uid = useSession()?.user?.id;
  const [list, setList] = useState(() => loadReminders(uid));
  const [view, setView] = useState("month");
  const now = new Date();
  const [cursor, setCursor] = useState(new Date(now.getFullYear(), now.getMonth(), 1));
  const [picked, setPicked] = useState(null);
  const today = ymd(now);

  const update = (next) => { setList(next); saveReminders(uid, next); };
  const toggleDone = (id) => update(list.map((r) => (r.id === id ? { ...r, done: !r.done } : r)));
  const remove = (id) => { update(list.filter((r) => r.id !== id)); setPicked(null); };
  const byDay = list.reduce((m, r) => ((m[r.date] ||= []).push(r), m), {});
  const shift = (n) => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + n, 1));
  const active = list.find((r) => r.id === picked);
  const label = (r) => `${r.founderName} · ${r.startupName}`;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Follow-ups</h1>
          <p className="text-sm text-zinc-500">Reminders you set for people you want to follow up with. Kept in this browser.</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex rounded-lg bg-zinc-100 p-1 text-sm font-medium" role="tablist">
            {["month", "list"].map((v) => (
              <button key={v} role="tab" aria-selected={view === v} onClick={() => setView(v)}
                className={cx("rounded-md px-3 py-1 capitalize transition", view === v ? "bg-white text-zinc-900 shadow-sm" : "text-zinc-500 hover:text-zinc-700")}>{v}</button>
            ))}
          </div>
          {view === "month" && (
            <div className="flex items-center gap-1 rounded-lg bg-zinc-100 p-1 text-sm font-medium">
              <button aria-label="Previous month" onClick={() => shift(-1)} className="rounded-md px-2 py-1 hover:bg-white">‹</button>
              <button onClick={() => setCursor(new Date(now.getFullYear(), now.getMonth(), 1))} className="rounded-md px-3 py-1 hover:bg-white">Today</button>
              <button aria-label="Next month" onClick={() => shift(1)} className="rounded-md px-2 py-1 hover:bg-white">›</button>
            </div>
          )}
        </div>
      </div>

      {view === "month" && (
        <Card className="overflow-hidden p-0">
          <div className="flex items-center justify-between border-b border-zinc-200 px-4 py-3">
            <h2 className="text-lg font-semibold">{cursor.toLocaleString("en-IN", { month: "long", year: "numeric" })}</h2>
            <span className="text-xs tabular text-zinc-500">{list.filter((r) => !r.done && r.date >= today).length} upcoming</span>
          </div>
          <div className="grid grid-cols-7 border-b border-zinc-200 bg-zinc-50 text-xs font-medium text-zinc-500">
            {DAYS.map((d) => <div key={d} className="px-2 py-2">{d}</div>)}
          </div>
          <div className="grid grid-cols-7">
            {monthGrid(cursor.getFullYear(), cursor.getMonth()).map((d) => {
              const key = ymd(d), inMonth = d.getMonth() === cursor.getMonth(), events = byDay[key] || [];
              return (
                <div key={key} className={cx("min-h-[5.5rem] border-b border-r border-zinc-100 p-1.5 sm:min-h-[6.5rem]", !inMonth && "bg-zinc-50/70")}>
                  <span className={cx("inline-grid h-6 min-w-6 place-items-center rounded-full px-1 text-xs tabular", key === today ? "bg-zinc-900 font-semibold text-white" : inMonth ? "text-zinc-700" : "text-zinc-300")}>{d.getDate()}</span>
                  <div className="mt-1 space-y-1">
                    {events.slice(0, 2).map((r) => (
                      <button key={r.id} onClick={() => setPicked(r.id)} title={label(r)}
                        className={cx("block w-full truncate rounded px-1.5 py-1 text-left text-[11px] leading-tight transition hover:brightness-95", CHIP[state(r, today)])}>
                        <span className="block text-[10px] opacity-70">10:00 am</span>{r.founderName}
                      </button>
                    ))}
                    {events.length > 2 && <button onClick={() => setView("list")} className="px-1 text-[11px] font-medium text-zinc-500 hover:text-zinc-800">+{events.length - 2} more</button>}
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      )}

      {view === "list" && (
        <div className="space-y-2">
          {[...list].sort((a, b) => a.date.localeCompare(b.date)).map((r) => (
            <Card key={r.id} className="anim-up flex flex-wrap items-center gap-3 py-3">
              <div className="w-24 text-sm"><div className="font-semibold tabular">{new Date(`${r.date}T10:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</div><div className="text-xs text-zinc-400">10:00 am</div></div>
              <div className="min-w-0 flex-1"><div className={cx("truncate font-medium", r.done && "text-zinc-400 line-through")}>{r.founderName}</div><div className="truncate text-xs text-zinc-500">{r.startupName}</div></div>
              <span className={cx("rounded-full px-2.5 py-1 text-xs font-medium", { upcoming: "bg-blue-50 text-blue-700", overdue: "bg-amber-50 text-amber-700", done: "bg-zinc-100 text-zinc-500" }[state(r, today)])}>{state(r, today)}</span>
              <Button variant="ghost" onClick={() => toggleDone(r.id)}>{r.done ? "Undo" : "Mark done"}</Button>
              {r.draftId && <Button variant="secondary" onClick={() => navigate(`/drafts/${r.draftId}`)}>Open draft</Button>}
            </Card>
          ))}
        </div>
      )}

      {list.length === 0 && (
        <Card className="py-10 text-center text-sm text-zinc-500">
          No follow-ups yet. Use <span className="font-medium text-zinc-700">📅 Remind me</span> on a Tracker card or a draft to add one.
        </Card>
      )}

      <div className="flex flex-wrap gap-4 text-xs text-zinc-500">
        <span className="flex items-center gap-1.5"><i className="h-3 w-3 rounded-sm border-l-2 border-blue-600 bg-blue-50" />Upcoming</span>
        <span className="flex items-center gap-1.5"><i className="h-3 w-3 rounded-sm border-l-2 border-amber-500 bg-amber-50" />Overdue</span>
        <span className="flex items-center gap-1.5"><i className="h-3 w-3 rounded-sm border-l-2 border-zinc-300 bg-zinc-100" />Done</span>
      </div>

      {active && (
        <Modal title="Follow-up" onClose={() => setPicked(null)}>
          <p className="font-medium">{active.founderName}</p>
          <p className="text-sm text-zinc-500">{active.startupName} · {new Date(`${active.date}T10:00`).toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" })}, 10:00 am</p>
          <div className="mt-5 flex flex-wrap gap-2">
            {active.draftId && <Button onClick={() => { setPicked(null); navigate(`/drafts/${active.draftId}`); }}>Open draft</Button>}
            <Button variant="secondary" onClick={() => { toggleDone(active.id); setPicked(null); }}>{active.done ? "Mark not done" : "Mark done"}</Button>
            <Button variant="ghost" className="text-rose-600" onClick={() => remove(active.id)}>Delete</Button>
          </div>
        </Modal>
      )}
    </div>
  );
}