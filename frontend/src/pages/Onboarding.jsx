import { useEffect, useRef, useState } from "react";
import { api } from "../api.js";
import { cx, navigate, profileStrength } from "../lib.js";
import { Button, Card, Chip, Meter, Skeleton, Spinner, useToast } from "../ui.jsx";

const EMPTY = { education: [], skills: [], experience: [], interests: [], preferredLocations: [] };
const STEPS = ["Your CV", "Your background", "Confirm"];
const INTEREST_IDEAS = ["Backend Engineering", "AI", "Fintech", "SaaS", "Developer Tools", "Payments"];
const LOCATION_IDEAS = ["India", "Bengaluru", "Mumbai", "Delhi NCR", "Hyderabad", "Pune"];
const field = "w-full rounded-lg border-0 px-3 py-2 text-sm ring-1 ring-slate-300 outline-none focus:ring-2 focus:ring-indigo-500";

/** Type and press Enter / comma to add. Same text (any case) is never added twice. */
function ChipInput({ label, values, onChange, ideas = [], placeholder }) {
  const [text, setText] = useState("");
  const add = (raw) => {
    const v = raw.trim().slice(0, 60);
    if (v && !values.some((x) => x.toLowerCase() === v.toLowerCase())) onChange([...values, v]);
    setText("");
  };
  return (
    <div>
      <label className="mb-1 block text-sm font-medium text-slate-700">{label}</label>
      <div className="flex min-h-[42px] flex-wrap items-center gap-1.5 rounded-lg px-2 py-1.5 ring-1 ring-slate-300 focus-within:ring-2 focus-within:ring-indigo-500">
        {values.map((v) => <Chip key={v} tone="indigo" onRemove={() => onChange(values.filter((x) => x !== v))}>{v}</Chip>)}
        <input value={text} placeholder={values.length ? "" : placeholder} className="min-w-[8rem] flex-1 bg-transparent px-1 py-1 text-sm outline-none"
          onChange={(e) => (e.target.value.includes(",") ? add(e.target.value.replace(",", "")) : setText(e.target.value))}
          onKeyDown={(e) => {
            if (e.key === "Enter") { e.preventDefault(); add(text); }
            else if (e.key === "Backspace" && !text && values.length) onChange(values.slice(0, -1));
          }}
          onBlur={() => text && add(text)} />
      </div>
      {ideas.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {ideas.filter((i) => !values.some((v) => v.toLowerCase() === i.toLowerCase())).map((i) => (
            <Chip key={i} onClick={() => add(i)}>+ {i}</Chip>
          ))}
        </div>
      )}
    </div>
  );
}

function Rows({ title, rows, onChange, blank, children, addLabel }) {
  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <label className="text-sm font-medium text-slate-700">{title}</label>
        <button type="button" onClick={() => onChange([...rows, blank])} className="text-sm font-medium text-indigo-600 hover:text-indigo-500">+ {addLabel}</button>
      </div>
      <div className="space-y-3">
        {rows.map((row, i) => (
          <div key={i} className="anim-up relative rounded-lg bg-slate-50 p-3 ring-1 ring-slate-200">
            <button type="button" aria-label="Remove" onClick={() => onChange(rows.filter((_, j) => j !== i))}
              className="absolute right-2 top-2 rounded px-1.5 text-lg leading-none text-slate-400 hover:text-rose-500">×</button>
            <div className="grid gap-2 pr-6 sm:grid-cols-2">
              {children(row, (patch) => onChange(rows.map((r, j) => (j === i ? { ...r, ...patch } : r))))}
            </div>
          </div>
        ))}
        {rows.length === 0 && <p className="text-sm text-slate-400">Nothing added yet.</p>}
      </div>
    </div>
  );
}

function Upload({ onResult }) {
  const toast = useToast();
  const input = useRef(null);
  const [busy, setBusy] = useState(false);
  const [drag, setDrag] = useState(false);
  const [error, setError] = useState("");

  async function send(file) {
    if (!file) return;
    setError("");
    setBusy(true);
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await api("/api/resumes", { method: "POST", form });
      onResult(res);
      toast.success(`Read ${res.originalFilename}`);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <div role="button" tabIndex={0} onClick={() => input.current.click()} onKeyDown={(e) => e.key === "Enter" && input.current.click()}
        onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); send(e.dataTransfer.files[0]); }}
        className={cx("flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-10 text-center transition",
          drag ? "border-indigo-500 bg-indigo-50" : "border-slate-300 hover:border-indigo-400 hover:bg-slate-50")}>
        {busy ? <><Spinner className="h-7 w-7 text-indigo-600" /><p className="mt-3 text-sm text-slate-500">Reading your CV…</p></> : (
          <>
            <div className="mb-2 text-3xl">📄</div>
            <p className="font-medium text-slate-700">Drop your CV here, or click to choose</p>
            <p className="mt-1 text-xs text-slate-500">PDF only, up to 5 MB. Text is read in memory; the file itself is not stored.</p>
          </>
        )}
        <input ref={input} type="file" accept="application/pdf,.pdf" className="hidden" onChange={(e) => { send(e.target.files[0]); e.target.value = ""; }} />
      </div>
      {error && <p role="alert" className="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p>}
    </div>
  );
}

/** Live "what we'll use" panel: updates as the user types, like Mapped's "What Mapped read". */
function FactsPanel({ profile }) {
  const strength = profileStrength(profile);
  const sections = [
    ["Skills", profile.skills], ["Interests", profile.interests], ["Preferred locations", profile.preferredLocations],
  ];
  const edu = profile.education.filter((e) => e.field || e.qualification || e.institution);
  const exp = profile.experience.filter((e) => e.role || e.company);
  return (
    <Card className="lg:sticky lg:top-20">
      <div className="mb-4">
        <div className="mb-1.5 flex items-baseline justify-between">
          <h3 className="font-semibold">Profile strength</h3>
          <span className="text-lg font-bold tabular-nums text-slate-900">{strength.pct}%</span>
        </div>
        <Meter value={strength.pct} />
        <ul className="mt-3 space-y-1 text-xs">
          {strength.sections.map((s) => (
            <li key={s.key} className={cx("flex items-center justify-between", s.done ? "text-slate-700" : "text-slate-400")}>
              <span className="flex items-center gap-1.5"><span aria-hidden="true">{s.done ? "✓" : "○"}</span>{s.label}</span>
              <span>{s.weight}% of the score</span>
            </li>
          ))}
        </ul>
      </div>
      <div className="border-t border-slate-100 pt-4">
        <h3 className="mb-1 font-semibold">What we'll use</h3>
        <p className="mb-4 text-xs text-slate-500">Emails and matches use only what appears here.</p>
        <div className="space-y-4 text-sm">
          <div>
            <div className="mb-1 text-xs font-medium uppercase tracking-wide text-slate-400">Education</div>
            {edu.length ? edu.map((e, i) => <div key={i} className="anim-up">{[e.qualification, e.field].filter(Boolean).join(" in ")}{e.institution ? ` · ${e.institution}` : ""}</div>) : <span className="text-slate-400">Nothing yet</span>}
          </div>
          <div>
            <div className="mb-1 text-xs font-medium uppercase tracking-wide text-slate-400">Experience</div>
            {exp.length ? exp.map((e, i) => <div key={i} className="anim-up">{[e.role, e.company].filter(Boolean).join(" at ")}</div>) : <span className="text-slate-400">Nothing yet</span>}
          </div>
          {sections.map(([t, vals]) => (
            <div key={t}>
              <div className="mb-1 text-xs font-medium uppercase tracking-wide text-slate-400">{t}</div>
              {vals.length ? <div className="flex flex-wrap gap-1.5">{vals.map((v) => <Chip key={v} tone="indigo">{v}</Chip>)}</div> : <span className="text-slate-400">Nothing yet</span>}
            </div>
          ))}
        </div>
      </div>
    </Card>
  );
}

export default function Onboarding() {
  const toast = useToast();
  const [step, setStep] = useState(0);
  const [profile, setProfile] = useState(EMPTY);
  const [loaded, setLoaded] = useState(false);
  const [resume, setResume] = useState(null);
  const [confirmed, setConfirmed] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api("/api/profile").then((p) => { setProfile({ ...EMPTY, ...p }); setLoaded(true); })
      .catch((e) => { toast.error(e.message); setLoaded(true); });
  }, []);

  const patch = (p) => setProfile((cur) => ({ ...cur, ...p }));
  const addSkills = (list) => patch({ skills: [...profile.skills, ...list.filter((s) => !profile.skills.some((x) => x.toLowerCase() === s.toLowerCase()))] });

  async function save() {
    setSaving(true);
    try {
      await api("/api/profile", { method: "PUT", body: {
        ...profile,
        education: profile.education.filter((e) => e.field || e.qualification || e.institution),
        experience: profile.experience.filter((e) => e.role || e.company),
      } });
      toast.success("Profile saved");
      navigate("/discover");
    } catch (e) {
      toast.error(e.fields ? Object.values(e.fields).join(" · ") : e.message);
    } finally {
      setSaving(false);
    }
  }

  const suggested = (resume?.suggestedSkills || []).filter((s) => !profile.skills.some((x) => x.toLowerCase() === s.toLowerCase()));

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
      <div>
        <ol className="mb-6 flex items-center gap-2 text-sm">
          {STEPS.map((s, i) => (
            <li key={s} className="flex items-center gap-2">
              <button onClick={() => i <= step && setStep(i)} disabled={i > step}
                className={cx("flex items-center gap-2 rounded-full px-3 py-1.5 font-medium transition",
                  i === step ? "bg-indigo-600 text-white" : i < step ? "bg-indigo-50 text-indigo-700" : "bg-slate-100 text-slate-400")}>
                <span className="grid h-5 w-5 place-items-center rounded-full bg-white/30 text-xs">{i < step ? "✓" : i + 1}</span>{s}
              </button>
              {i < STEPS.length - 1 && <span className="h-px w-6 bg-slate-300" />}
            </li>
          ))}
        </ol>

        {!loaded ? <Skeleton className="h-64" /> : (
          <Card key={step} className="anim-up space-y-6">
            {step === 0 && (
              <>
                <div><h2 className="text-lg font-semibold">Start with your CV</h2><p className="text-sm text-slate-500">We read the text and suggest skills. You decide what to keep.</p></div>
                <Upload onResult={setResume} />
                {resume && (
                  <div className="anim-up space-y-4">
                    <div>
                      <div className="mb-2 text-sm font-medium">Suggested skills <span className="font-normal text-slate-400">(click to add)</span></div>
                      <div className="flex flex-wrap gap-1.5">
                        {suggested.length ? suggested.map((s) => <Chip key={s} tone="emerald" onClick={() => addSkills([s])}>+ {s}</Chip>) : <span className="text-sm text-slate-400">All suggestions added, or none found.</span>}
                      </div>
                      {suggested.length > 1 && <button onClick={() => addSkills(suggested)} className="mt-2 text-sm font-medium text-indigo-600 hover:text-indigo-500">Add all</button>}
                    </div>
                    <details className="rounded-lg bg-slate-50 p-3 text-sm ring-1 ring-slate-200">
                      <summary className="cursor-pointer font-medium text-slate-700">Text we read ({resume.extractedText.length} characters)</summary>
                      <pre className="mt-2 max-h-56 overflow-auto whitespace-pre-wrap text-xs text-slate-600">{resume.extractedText}</pre>
                    </details>
                  </div>
                )}
                <div className="flex justify-between">
                  <span />
                  <Button onClick={() => setStep(1)}>{resume ? "Continue" : "Skip, enter manually"}</Button>
                </div>
              </>
            )}

            {step === 1 && (
              <>
                <div><h2 className="text-lg font-semibold">Your background</h2><p className="text-sm text-slate-500">Add or correct anything. Education and experience are never guessed from your CV.</p></div>
                <Rows title="Education" addLabel="Add education" rows={profile.education} onChange={(education) => patch({ education })}
                  blank={{ institution: "", qualification: "", field: "", status: "Pursuing" }}>
                  {(r, set) => (
                    <>
                      <input className={field} placeholder="Institution" maxLength={200} value={r.institution || ""} onChange={(e) => set({ institution: e.target.value })} />
                      <input className={field} placeholder="Qualification (e.g. B.Tech)" maxLength={160} value={r.qualification || ""} onChange={(e) => set({ qualification: e.target.value })} />
                      <input className={field} placeholder="Field (e.g. Information Science)" maxLength={160} value={r.field || ""} onChange={(e) => set({ field: e.target.value })} />
                      <select className={field} value={r.status || "Pursuing"} onChange={(e) => set({ status: e.target.value })}>
                        <option>Pursuing</option><option>Completed</option>
                      </select>
                    </>
                  )}
                </Rows>
                <ChipInput label="Skills" values={profile.skills} onChange={(skills) => patch({ skills })} placeholder="Java, Spring Boot, React…" />
                <Rows title="Experience" addLabel="Add experience" rows={profile.experience} onChange={(experience) => patch({ experience })}
                  blank={{ company: "", role: "", duration: "", description: "" }}>
                  {(r, set) => (
                    <>
                      <input className={field} placeholder="Company" maxLength={200} value={r.company || ""} onChange={(e) => set({ company: e.target.value })} />
                      <input className={field} placeholder="Role" maxLength={160} value={r.role || ""} onChange={(e) => set({ role: e.target.value })} />
                      <input className={cx(field, "sm:col-span-2")} placeholder="Duration (e.g. Aug 2025 – Jan 2026)" maxLength={80} value={r.duration || ""} onChange={(e) => set({ duration: e.target.value })} />
                      <textarea className={cx(field, "sm:col-span-2")} rows={2} placeholder="What you built or did" maxLength={1000} value={r.description || ""} onChange={(e) => set({ description: e.target.value })} />
                    </>
                  )}
                </Rows>
                <ChipInput label="Interests" values={profile.interests} onChange={(interests) => patch({ interests })} ideas={INTEREST_IDEAS} placeholder="What kind of startup excites you?" />
                <ChipInput label="Preferred locations" values={profile.preferredLocations} onChange={(preferredLocations) => patch({ preferredLocations })} ideas={LOCATION_IDEAS} placeholder="Where do you want to work?" />
                <div className="flex justify-between">
                  <Button variant="ghost" onClick={() => setStep(0)}>Back</Button>
                  <Button onClick={() => setStep(2)}>Review</Button>
                </div>
              </>
            )}

            {step === 2 && (
              <>
                <div><h2 className="text-lg font-semibold">Confirm your facts</h2><p className="text-sm text-slate-500">This is exactly what we'll use for matching and for your emails. The panel on the right shows the same list.</p></div>
                <label className="flex cursor-pointer items-start gap-3 rounded-lg bg-indigo-50 p-4 text-sm ring-1 ring-indigo-100">
                  <input type="checkbox" className="mt-0.5 h-4 w-4 accent-indigo-600" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} />
                  <span>I've checked these details and they're accurate. Emails will only mention facts listed here.</span>
                </label>
                <div className="flex justify-between">
                  <Button variant="ghost" onClick={() => setStep(1)}>Back</Button>
                  <Button disabled={!confirmed} loading={saving} onClick={save}>Save and find founders</Button>
                </div>
              </>
            )}
          </Card>
        )}
      </div>
      <FactsPanel profile={profile} />
    </div>
  );
}
