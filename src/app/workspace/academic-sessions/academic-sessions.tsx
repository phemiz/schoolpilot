"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarDays, Plus, Trash2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type Session = {
  id: string;
  name: string;
  starts_on: string | null;
  ends_on: string | null;
  is_current: boolean;
};

export function AcademicSessions({ schoolId, initialSessions }: { schoolId: string; initialSessions: Session[] }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [startsOn, setStartsOn] = useState("");
  const [endsOn, setEndsOn] = useState("");
  const [busy, setBusy] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function addSession(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setSuccess("");
    try {
      if (startsOn && endsOn && endsOn < startsOn) throw new Error("The end date must be on or after the start date.");
      const supabase = createClient();
      const { error: insertError } = await supabase.from("academic_sessions").insert({
        school_id: schoolId,
        name: name.trim(),
        starts_on: startsOn || null,
        ends_on: endsOn || null,
        is_current: false,
      });
      if (insertError) throw insertError;
      setName("");
      setStartsOn("");
      setEndsOn("");
      setSuccess("Academic session added.");
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not add this academic session.");
    } finally {
      setBusy(false);
    }
  }

  async function removeSession(session: Session) {
    if (!window.confirm(`Delete the academic session "${session.name}"?`)) return;
    setDeleting(session.id);
    setError("");
    setSuccess("");
    try {
      const supabase = createClient();
      const { error: deleteError } = await supabase.from("academic_sessions").delete().eq("id", session.id).eq("school_id", schoolId);
      if (deleteError) throw deleteError;
      setSuccess("Academic session deleted.");
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not delete this academic session. It may already be linked to a class.");
    } finally {
      setDeleting(null);
    }
  }

  return (
    <div className="academic-page-grid">
      <section className="academic-panel">
        <div className="academic-panel-heading"><span className="academic-icon"><Plus size={19}/></span><div><h2>Add an academic session</h2><p>For example, 2026/2027 Academic Session.</p></div></div>
        <form className="academic-form" onSubmit={addSession}>
          <label>Session name<input required minLength={2} maxLength={100} value={name} onChange={(event) => setName(event.target.value)} placeholder="2026/2027 Academic Session"/></label>
          <div className="academic-date-grid">
            <label>Start date<input type="date" value={startsOn} onChange={(event) => setStartsOn(event.target.value)}/></label>
            <label>End date<input type="date" min={startsOn || undefined} value={endsOn} onChange={(event) => setEndsOn(event.target.value)}/></label>
          </div>
          {error && <p className="academic-error" role="alert">{error}</p>}
          {success && <p className="academic-success" role="status">{success}</p>}
          <button className="academic-submit" disabled={busy}><Plus size={16}/>{busy ? "Adding sessionâ€¦" : "Add session"}</button>
        </form>
      </section>
      <section className="academic-panel">
        <div className="academic-panel-heading"><span className="academic-icon"><CalendarDays size={19}/></span><div><h2>Academic sessions</h2><p>{initialSessions.length} session{initialSessions.length === 1 ? "" : "s"} recorded for this school.</p></div></div>
        {initialSessions.length === 0 ? <div className="academic-empty"><CalendarDays size={27}/><b>No academic sessions yet</b><span>Add your school&apos;s current session to get started.</span></div> : (
          <div className="academic-session-list">
            {initialSessions.map((session) => <article className="academic-session-row" key={session.id}>
              <div><b>{session.name}</b><small>{session.starts_on || "Start date not set"} â€” {session.ends_on || "End date not set"}</small></div>
              <div className="academic-session-actions">{session.is_current && <span className="academic-current">Current</span>}<button type="button" className="academic-delete" onClick={() => removeSession(session)} disabled={deleting === session.id || session.is_current} title={session.is_current ? "Change the current session before deleting it" : "Delete session"}><Trash2 size={16}/></button></div>
            </article>)}
          </div>
        )}
      </section>
    </div>
  );
}

