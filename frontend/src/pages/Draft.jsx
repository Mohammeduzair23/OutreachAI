import { useEffect, useState } from "react";
import { api } from "../api.js";
import { known, navigate, useDebounced } from "../lib.js";
import { Button, Card, Chip, Link, Skeleton, StatusPill, useToast } from "../ui.jsx";

export default function Draft({ id }) {
  const toast = useToast();
  const [draft, setDraft] = useState(null);
  const [founder, setFounder] = useState(null);
  const [profile, setProfile] = useState(null);
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [saveState, setSaveState] = useState("saved");
  const [reviewed, setReviewed] = useState(false);
  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState("");
  const [note, setNote] = useState("");
  const [recording, setRecording] = useState(false);
  const [error, setError] = useState("");

  const dSubject = useDebounced(subject, 800);
  const dBody = useDebounced(body, 800);

  useEffect(() => {
    let live = true;
    (async () => {
      try {
        const d = await api(`/api/drafts/${id}`);
        if (!live) return;
        setDraft(d); setSubject(d.subject); setBody(d.body);
        const [f, p] = await Promise.all([api(`/api/founders/${d.founderId}`), api("/api/profile")]);
        if (live) { setFounder(f); setProfile(p); }
      } catch (e) { if (live) setError(e.message); }
    })();
    return () => { live = false; };
  }, [id]);

  // Autosave once typing has settled. Skips while the debounced value is still catching up.
  useEffect(() => {
    if (!draft || subject !== dSubject || body !== dBody) return;
    if (dSubject === draft.subject && dBody === draft.body) return;
    if (!dSubject.trim() || !dBody.trim()) { setSaveState("invalid"); return; }
    setSaveState("saving");
    api(`/api/drafts/${id}`, { method: "PUT", body: { subject: dSubject, body: dBody } })
      .then((d) => { setDraft(d); setSaveState("saved"); setReviewed(false); })
      .catch((e) => { setSaveState("error"); toast.error(e.message); });
  }, [dSubject, dBody]);

  if (error) return <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{error} <Link to="/discover" className="underline">Back to Discover</Link></p>;
  if (!draft) return <div className="grid gap-6 lg:grid-cols-5"><Skeleton className="h-96 lg:col-span-3" /><Skeleton className="h-96 lg:col-span-2" /></div>;

  const typing = subject !== dSubject || body !== dBody;
  const saveLabel = saveState === "saving" ? "Saving…" : typing ? "Editing…" : saveState === "invalid" ? "Subject and body can't be empty"
    : saveState === "error" ? "Couldn't save" : "All changes saved";
  const canSend = reviewed && !typing && saveState === "saved";

  async function copy() {
    try { await navigator.clipboard.writeText(`Subject: ${subject}\n\n${body}`); toast.success("Copied to clipboard"); }
    catch { toast.error("Couldn't copy. Select the text and copy it manually."); }
  }

  async function testSend() {
    setSending(true); setNotice("");
    try {
      const d = await api(`/api/drafts/${id}/test-send`, { method: "POST", body: { reviewed: true } });
      setDraft(d);
      toast.success("Test email sent to your own address");
    } catch (e) {
      if (e.status === 503 || e.status === 502) setNotice(e.message); else toast.error(e.message);
    } finally { setSending(false); }
  }

  async function markContacted() {
    setRecording(true);
    try {
      await api("/api/outreach/events", { method: "POST", body: { founderId: draft.founderId, eventType: "CONTACTED", generatedEmailId: draft.id, notes: note || null } });
      toast.success("Recorded as contacted");
      navigate("/tracker");
    } catch (e) { toast.error(e.message); setRecording(false); }
  }

  const mailto = `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  const input = "w-full rounded-lg border-0 px-3 py-2 text-sm ring-1 ring-slate-300 outline-none focus:ring-2 focus:ring-indigo-500";
  const used = profile && [...profile.skills, ...profile.interests];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <Link to="/discover" className="text-sm text-slate-500 hover:text-slate-700">← Back to founders</Link>
          <h1 className="text-2xl font-bold">Email to {draft.founderName} <span className="font-normal text-slate-400">at {draft.startupName}</span></h1>
        </div>
        <StatusPill status={draft.status} />
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        <div className="space-y-4 lg:col-span-3">
          <Card className="anim-up space-y-3">
            <input aria-label="Subject" className={`${input} font-medium`} value={subject} maxLength={300} onChange={(e) => setSubject(e.target.value)} />
            <textarea aria-label="Email body" className={`${input} leading-relaxed`} rows={16} value={body} maxLength={5000} onChange={(e) => setBody(e.target.value)} />
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span className={saveState === "error" || saveState === "invalid" ? "text-rose-600" : ""}>{saveLabel}</span>
              <span>{body.trim().split(/\s+/).filter(Boolean).length} words · {body.length}/5000</span>
            </div>
          </Card>

          <Card className="anim-up space-y-4">
            <h2 className="font-semibold">Review and send</h2>
            <p className="text-sm text-slate-500">This draft is built from your confirmed facts and the sources on the right. Read it, fix anything that isn't right, then use one of these.</p>
            <label className="flex cursor-pointer items-start gap-3 text-sm">
              <input type="checkbox" className="mt-0.5 h-4 w-4 accent-indigo-600" checked={reviewed} onChange={(e) => setReviewed(e.target.checked)} />
              I've read this email and it only says things that are true.
            </label>
            <div className="flex flex-wrap gap-2">
              <Button disabled={!canSend} loading={sending} onClick={testSend}>Send test to my email</Button>
              <Button variant="secondary" onClick={copy}>Copy</Button>
              <a href={mailto} className="inline-flex items-center rounded-lg bg-white px-4 py-2 text-sm font-medium text-slate-700 ring-1 ring-slate-300 transition hover:bg-slate-50">Open in my mail app</a>
            </div>
            {notice && <p role="status" className="anim-up rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900 ring-1 ring-amber-100">{notice}</p>}
          </Card>

          <Card className="anim-up space-y-3">
            <h2 className="font-semibold">Sent it yourself?</h2>
            <p className="text-sm text-slate-500">Record it so you can track replies. This only saves a note here; nothing is sent from this app.</p>
            <input className={input} placeholder="Optional note (e.g. sent from my Gmail)" value={note} maxLength={2000} onChange={(e) => setNote(e.target.value)} />
            <Button variant="secondary" loading={recording} onClick={markContacted}>Mark as contacted</Button>
          </Card>
        </div>

        <aside className="space-y-4 lg:col-span-2">
          <Card className="anim-up space-y-3">
            <h2 className="font-semibold">Facts this email uses</h2>
            {!founder || !profile ? <Skeleton className="h-40" /> : (
              <div className="space-y-4 text-sm">
                <div>
                  <div className="mb-1 text-xs font-medium uppercase tracking-wide text-slate-400">About {founder.startup.name}</div>
                  <p className="text-slate-600">{founder.startup.description}</p>
                  <p className="mt-1 text-slate-500">{[known(founder.startup.industry), known(founder.startup.location)].filter(Boolean).join(" · ")}</p>
                  <ul className="mt-2 space-y-1">
                    {[...founder.startup.sources, ...founder.founderSources].map((s, i) => (
                      <li key={i}><a href={s.url} target="_blank" rel="noopener noreferrer" className="break-all text-indigo-600 hover:underline">{s.name || s.url}</a></li>
                    ))}
                  </ul>
                </div>
                <div>
                  <div className="mb-1 text-xs font-medium uppercase tracking-wide text-slate-400">Your confirmed facts</div>
                  {used.length ? <div className="flex flex-wrap gap-1.5">{used.map((v) => <Chip key={v} tone="indigo">{v}</Chip>)}</div> : <span className="text-slate-400">Nothing yet</span>}
                  <Link to="/onboarding" className="mt-2 block text-indigo-600 hover:underline">Edit your profile</Link>
                </div>
                <div className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-500 ring-1 ring-slate-200">
                  Skills and interests are only mentioned when they matched this startup. We don't claim shared history, hiring plans or founder interests.
                </div>
              </div>
            )}
          </Card>
        </aside>
      </div>
    </div>
  );
}
