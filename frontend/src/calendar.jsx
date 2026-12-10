import { useState } from "react";
import { createPortal } from "react-dom";
import { useSession } from "./api.js";
import { Button, Modal } from "./ui.jsx";

/* Reminders live in this browser only (localStorage, per user): there is no backend table for them. */
const storeKey = (uid) => `outreachai.reminders.${uid}`;

export function loadReminders(uid) {
  try { return JSON.parse(localStorage.getItem(storeKey(uid)) || "[]"); } catch { return []; }
}

export function saveReminders(uid, list) {
  try { localStorage.setItem(storeKey(uid), JSON.stringify(list)); return true; } catch { return false; }
}

/** Adds a reminder unless the same founder + day already exists. Returns the stored list. */
export function addReminder(uid, r) {
  const list = loadReminders(uid);
  if (!list.some((x) => x.founderName === r.founderName && x.startupName === r.startupName && x.date === r.date)) {
    list.push({ id: crypto.randomUUID(), done: false, ...r });
    saveReminders(uid, list);
  }
  return list;
}

const pad = (n) => String(n).padStart(2, "0");
const stamp = (d) => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}00`;
const utcStamp = (d) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
const inputDate = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const addDays = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d; };

/** Event runs 30 minutes from 10:00 local time on the chosen day (floating local time, no timezone guessing). */
function range(dateStr) {
  const start = new Date(`${dateStr}T10:00:00`);
  return [start, new Date(start.getTime() + 30 * 60000)];
}

export function googleCalendarUrl({ title, details, dateStr }) {
  const [s, e] = range(dateStr);
  const q = new URLSearchParams({ action: "TEMPLATE", text: title, details, dates: `${stamp(s)}/${stamp(e)}` });
  return `https://calendar.google.com/calendar/render?${q}`;
}

const esc = (t) => t.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
const fold = (line) => line.match(/.{1,73}/g).join("\r\n ");   // RFC 5545 line folding

export function icsFile({ title, details, dateStr }) {
  const [s, e] = range(dateStr);
  const lines = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//OutreachAI//Reminder//EN", "CALSCALE:GREGORIAN", "BEGIN:VEVENT",
    `UID:${crypto.randomUUID()}@outreachai`, `DTSTAMP:${utcStamp(new Date())}`,
    `DTSTART:${stamp(s)}`, `DTEND:${stamp(e)}`,
    `SUMMARY:${esc(title)}`, `DESCRIPTION:${esc(details)}`,
    "BEGIN:VALARM", "TRIGGER:-PT15M", "ACTION:DISPLAY", `DESCRIPTION:${esc(title)}`, "END:VALARM",
    "END:VEVENT", "END:VCALENDAR",
  ];
  return new Blob([lines.map(fold).join("\r\n") + "\r\n"], { type: "text/calendar;charset=utf-8" });
}

function download(blob, name) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Button + dialog to put a follow-up reminder for a founder into the user's own calendar. */
export function CalendarButton({ founderName, startupName, draftId, className, label = "Add to calendar" }) {
  const uid = useSession()?.user?.id;
  const [open, setOpen] = useState(false);
  const [dateStr, setDateStr] = useState(inputDate(addDays(3)));
  const title = `Follow up with ${founderName} (${startupName})`;
  const link = draftId ? ` Draft: ${window.location.origin}/#/drafts/${draftId}` : "";
  const details = `Outreach reminder from OutreachAI.${link}`;
  const valid = /^\d{4}-\d{2}-\d{2}$/.test(dateStr);
  const keep = () => uid && addReminder(uid, { date: dateStr, founderName, startupName, draftId: draftId || null });

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={className}>{label}</button>
      {open && createPortal(
        <Modal title="Add a follow-up reminder" onClose={() => setOpen(false)}>
          <p className="mb-4 text-sm text-zinc-600">{title}. It is also saved on your Calendar page in this browser. Nothing is sent to anyone.</p>
          <label className="block text-sm font-medium text-zinc-700">Remind me on
            <input type="date" value={dateStr} min={inputDate(new Date())} onChange={(e) => setDateStr(e.target.value)}
              className="mt-1 w-full rounded-lg border-0 px-3 py-2 text-sm ring-1 ring-zinc-300 outline-none focus:ring-2 focus:ring-zinc-900" />
          </label>
          <div className="mt-2 flex gap-2">
            {[["In 2 days", 2], ["In 3 days", 3], ["Next week", 7]].map(([t, n]) => (
              <button key={t} type="button" onClick={() => setDateStr(inputDate(addDays(n)))}
                className="rounded-full bg-zinc-100 px-3 py-1 text-xs font-medium text-zinc-600 transition hover:bg-zinc-200 active:scale-95">{t}</button>
            ))}
          </div>
          <p className="mt-3 text-xs text-zinc-400">Set for 10:00 your local time, with a 15-minute alert.</p>
          <div className="mt-5 flex flex-wrap gap-2">
            <a href={valid ? googleCalendarUrl({ title, details, dateStr }) : undefined} target="_blank" rel="noopener noreferrer"
              aria-disabled={!valid} onClick={() => { if (valid) { keep(); setOpen(false); } }}
              className="inline-flex items-center justify-center rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-zinc-800 active:scale-[.98]">Google Calendar</a>
            <Button variant="secondary" disabled={!valid} onClick={() => { download(icsFile({ title, details, dateStr }), "follow-up.ics"); keep(); setOpen(false); }}>Download .ics (Apple, Outlook)</Button>
            <Button variant="ghost" disabled={!valid} onClick={() => { keep(); setOpen(false); }}>Save here only</Button>
          </div>
        </Modal>, document.body)}
    </>
  );
}