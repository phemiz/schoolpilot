"use client";

import { FormEvent, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarDays, Check, CircleDot, Pencil, Plus, Trash2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type Session = {
  id: string;
  name: string;
  starts_on: string | null;
  ends_on: string | null;
  is_current: boolean;
};

type Term = {
  id: string;
  academic_session_id: string;
  name: string;
  term_number: number;
  starts_on: string | null;
  ends_on: string | null;
  is_current: boolean;
};

type Props = { schoolId: string; initialSessions: Session[]; initialTerms: Term[] };

const dateLabel = (value: string | null, fallback: string) =>
  value ? new Date(`${value}T00:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : fallback;

export function AcademicSessions({ schoolId, initialSessions, initialTerms }: Props) {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const [name, setName] = useState("");
  const [startsOn, setStartsOn] = useState("");
  const [endsOn, setEndsOn] = useState("");
  const [termSession, setTermSession] = useState(initialSessions[0]?.id ?? "");
  const [termName, setTermName] = useState("First Term");
  const [termNumber, setTermNumber] = useState("1");
  const [termStart, setTermStart] = useState("");
  const [termEnd, setTermEnd] = useState("");
  const [editingTerm, setEditingTerm] = useState<Term | null>(null);
  const [editTermName, setEditTermName] = useState("");
  const [editTermNumber, setEditTermNumber] = useState("1");
  const [editTermStart, setEditTermStart] = useState("");
  const [editTermEnd, setEditTermEnd] = useState("");
  const [busy, setBusy] = useState(false);
  const [workingId, setWorkingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const termsBySession = useMemo(() => {
    const grouped: Record<string, Term[]> = {};
    for (const term of initialTerms) (grouped[term.academic_session_id] ??= []).push(term);
    return grouped;
  }, [initialTerms]);

  function clearMessages() { setError(""); setSuccess(""); }

  async function addSession(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); clearMessages();
    try {
      if (startsOn && endsOn && endsOn < startsOn) throw new Error("The end date must be on or after the start date.");
      const { error: insertError } = await supabase.from("academic_sessions").insert({
        school_id: schoolId, name: name.trim(), starts_on: startsOn || null, ends_on: endsOn || null, is_current: false,
      });
      if (insertError) throw insertError;
      setName(""); setStartsOn(""); setEndsOn(""); setSuccess("Academic year added."); router.refresh();
    } catch (caught) { setError(caught instanceof Error ? caught.message : "Could not add this academic year."); }
    finally { setBusy(false); }
  }

  async function setCurrentSession(session: Session) {
    setWorkingId(session.id); clearMessages();
    try {
      const { error: rpcError } = await supabase.rpc("set_current_academic_session", { target_school: schoolId, target_session: session.id });
      if (rpcError) throw rpcError;
      setSuccess(`${session.name} is now the current academic year.`); router.refresh();
    } catch (caught) { setError(caught instanceof Error ? caught.message : "Could not change the current academic year."); }
    finally { setWorkingId(null); }
  }

  async function removeSession(session: Session) {
    if (!window.confirm(`Delete academic year "${session.name}" and its terms? This cannot be undone.`)) return;
    setWorkingId(session.id); clearMessages();
    try {
      const { error: deleteError } = await supabase.from("academic_sessions").delete().eq("id", session.id).eq("school_id", schoolId);
      if (deleteError) throw deleteError;
      setSuccess("Academic year deleted."); router.refresh();
    } catch (caught) { setError(caught instanceof Error ? caught.message : "Could not delete this academic year. It may be linked to classes."); }
    finally { setWorkingId(null); }
  }

  async function addTerm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); clearMessages();
    try {
      if (!termSession) throw new Error("Add an academic year before creating terms.");
      if (termStart && termEnd && termEnd < termStart) throw new Error("The term end date must be on or after its start date.");
      const { error: insertError } = await supabase.from("academic_terms").insert({
        school_id: schoolId, academic_session_id: termSession, name: termName.trim(),
        term_number: Number(termNumber), starts_on: termStart || null, ends_on: termEnd || null, is_current: false,
      });
      if (insertError) throw insertError;
      setSuccess("Academic term added."); setTermName(""); setTermStart(""); setTermEnd(""); router.refresh();
    } catch (caught) { setError(caught instanceof Error ? caught.message : "Could not add this academic term."); }
    finally { setBusy(false); }
  }

  async function saveTerm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!editingTerm) return; setBusy(true); clearMessages();
    try {
      if (editTermStart && editTermEnd && editTermEnd < editTermStart) throw new Error("The term end date must be on or after its start date.");
      const { error: updateError } = await supabase.from("academic_terms").update({
        name: editTermName.trim(), term_number: Number(editTermNumber),
        starts_on: editTermStart || null, ends_on: editTermEnd || null,
      }).eq("id", editingTerm.id).eq("school_id", schoolId);
      if (updateError) throw updateError;
      setEditingTerm(null); setSuccess("Academic term updated."); router.refresh();
    } catch (caught) { setError(caught instanceof Error ? caught.message : "Could not update this academic term."); }
    finally { setBusy(false); }
  }

  function beginEdit(term: Term) {
    setEditingTerm(term); setEditTermName(term.name); setEditTermNumber(String(term.term_number));
    setEditTermStart(term.starts_on ?? ""); setEditTermEnd(term.ends_on ?? ""); clearMessages();
  }

  async function setCurrentTerm(term: Term) {
    setWorkingId(term.id); clearMessages();
    try {
      const { error: rpcError } = await supabase.rpc("set_current_academic_term", { target_school: schoolId, target_term: term.id });
      if (rpcError) throw rpcError;
      setSuccess(`${term.name} is now the current term.`); router.refresh();
    } catch (caught) { setError(caught instanceof Error ? caught.message : "Could not change the current term."); }
    finally { setWorkingId(null); }
  }

  async function removeTerm(term: Term) {
    if (!window.confirm(`Delete "${term.name}"?`)) return;
    setWorkingId(term.id); clearMessages();
    try {
      const { error: deleteError } = await supabase.from("academic_terms").delete().eq("id", term.id).eq("school_id", schoolId);
      if (deleteError) throw deleteError;
      setSuccess("Academic term deleted."); router.refresh();
    } catch (caught) { setError(caught instanceof Error ? caught.message : "Could not delete this term."); }
    finally { setWorkingId(null); }
  }

  return (
    <div className="academic-layout">
      <div className="academic-page-grid">
        <section className="academic-panel">
          <div className="academic-panel-heading"><span className="academic-icon"><Plus size={19}/></span><div><h2>Add an academic year</h2><p>Example: 2026/2027 Academic Session.</p></div></div>
          <form className="academic-form" onSubmit={addSession}>
            <label>Academic year name<input required minLength={2} maxLength={100} value={name} onChange={(event) => setName(event.target.value)} placeholder="2026/2027 Academic Session"/></label>
            <div className="academic-date-grid">
              <label>Start date<input type="date" value={startsOn} onChange={(event) => setStartsOn(event.target.value)}/></label>
              <label>End date<input type="date" min={startsOn || undefined} value={endsOn} onChange={(event) => setEndsOn(event.target.value)}/></label>
            </div>
            <button className="academic-submit" disabled={busy}><Plus size={16}/>{busy ? "Saving…" : "Add academic year"}</button>
          </form>
        </section>

        <section className="academic-panel">
          <div className="academic-panel-heading"><span className="academic-icon"><CalendarDays size={19}/></span><div><h2>Academic years</h2><p>{initialSessions.length} academic year{initialSessions.length === 1 ? "" : "s"} recorded.</p></div></div>
          {initialSessions.length === 0 ? <div className="academic-empty"><CalendarDays size={27}/><b>No academic years yet</b><span>Add an academic year to start organising terms.</span></div> : (
            <div className="academic-session-list">
              {initialSessions.map((session) => <article className="academic-session-card" key={session.id}>
                <div className="academic-session-row">
                  <div className="academic-session-name"><b>{session.name}</b><small>{dateLabel(session.starts_on, "Start date not set")} – {dateLabel(session.ends_on, "End date not set")}</small></div>
                  <div className="academic-session-actions">
                    {session.is_current ? <span className="academic-current"><Check size={12}/> Current year</span> : <button type="button" className="academic-text-action" disabled={workingId === session.id} onClick={() => setCurrentSession(session)}>Set current</button>}
                    <button type="button" className="academic-delete" onClick={() => removeSession(session)} disabled={workingId === session.id || session.is_current} title={session.is_current ? "Change the current year before deleting" : "Delete academic year"}><Trash2 size={15}/></button>
                  </div>
                </div>
                <div className="academic-terms">
                  <div className="academic-terms-heading"><b>Terms</b><span>{(termsBySession[session.id] ?? []).length} configured</span></div>
                  {(termsBySession[session.id] ?? []).length === 0 ? <p className="academic-no-terms">No terms added to this academic year yet.</p> : (termsBySession[session.id] ?? []).map((term) => (
                    <div className="academic-term-row" key={term.id}>
                      <div><b>{term.name}</b><small>Term {term.term_number} · {dateLabel(term.starts_on, "No start date")} – {dateLabel(term.ends_on, "No end date")}</small></div>
                      <div className="academic-session-actions">
                        {term.is_current ? <span className="academic-current"><Check size={12}/> Current</span> : <button type="button" className="academic-text-action" disabled={workingId === term.id} onClick={() => setCurrentTerm(term)}>Set current</button>}
                        <button type="button" className="academic-icon-action" title="Edit term" onClick={() => beginEdit(term)}><Pencil size={14}/></button>
                        <button type="button" className="academic-delete" title="Delete term" disabled={workingId === term.id || term.is_current} onClick={() => removeTerm(term)}><Trash2 size={14}/></button>
                      </div>
                    </div>
                  ))}
                </div>
              </article>)}
            </div>
          )}
        </section>
      </div>

      <section className="academic-panel academic-term-create">
        <div className="academic-panel-heading"><span className="academic-icon"><CircleDot size={19}/></span><div><h2>Add a term</h2><p>Configure term names and dates for an academic year. Most Nigerian schools use three terms.</p></div></div>
        <form className="academic-form academic-term-form" onSubmit={addTerm}>
          <label>Academic year<select required value={termSession} onChange={(event) => setTermSession(event.target.value)}><option value="">Select academic year</option>{initialSessions.map((session) => <option key={session.id} value={session.id}>{session.name}</option>)}</select></label>
          <label>Term name<input required minLength={2} maxLength={80} value={termName} onChange={(event) => setTermName(event.target.value)} placeholder="First Term"/></label>
          <label>Term order<select value={termNumber} onChange={(event) => setTermNumber(event.target.value)}>{[1,2,3,4,5,6].map((n) => <option key={n} value={n}>{n}</option>)}</select></label>
          <label>Start date<input type="date" value={termStart} onChange={(event) => setTermStart(event.target.value)}/></label>
          <label>End date<input type="date" min={termStart || undefined} value={termEnd} onChange={(event) => setTermEnd(event.target.value)}/></label>
          <button className="academic-submit" disabled={busy || initialSessions.length === 0}><Plus size={16}/>{busy ? "Saving…" : "Add term"}</button>
        </form>
      </section>

      {editingTerm && <section className="academic-panel academic-edit-panel">
        <div className="academic-panel-heading"><span className="academic-icon"><Pencil size={18}/></span><div><h2>Edit {editingTerm.name}</h2><p>Update the term name, order or dates.</p></div></div>
        <form className="academic-form academic-term-form" onSubmit={saveTerm}>
          <label>Term name<input required minLength={2} maxLength={80} value={editTermName} onChange={(event) => setEditTermName(event.target.value)}/></label>
          <label>Term order<select value={editTermNumber} onChange={(event) => setEditTermNumber(event.target.value)}>{[1,2,3,4,5,6].map((n) => <option key={n} value={n}>{n}</option>)}</select></label>
          <label>Start date<input type="date" value={editTermStart} onChange={(event) => setEditTermStart(event.target.value)}/></label>
          <label>End date<input type="date" min={editTermStart || undefined} value={editTermEnd} onChange={(event) => setEditTermEnd(event.target.value)}/></label>
          <button className="academic-submit" disabled={busy}>Save changes</button>
          <button type="button" className="academic-cancel" onClick={() => setEditingTerm(null)}>Cancel</button>
        </form>
      </section>}

      {(error || success) && <p className={error ? "academic-error" : "academic-success"} role={error ? "alert" : "status"}>{error || success}</p>}
      <p className="academic-security-note">Only authorised school leaders can manage academic years and terms. Database policies enforce school-level access independently of this interface.</p>
    </div>
  );
}
