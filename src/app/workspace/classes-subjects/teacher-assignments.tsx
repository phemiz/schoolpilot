"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Link2, Plus, Trash2, Users } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type StaffOption = { id: string; staff_number: string; first_name: string; last_name: string; job_title: string | null; employment_status: string };
type ClassSubjectOption = { id: string; class_name: string; subject_name: string; session_name: string };
type Assignment = { id: string; staff_id: string; class_subject_id: string; teacher_name: string; staff_number: string; job_title: string | null; class_name: string; subject_name: string; session_name: string };

export function TeacherAssignments({ schoolId, canManage, staff, classSubjects, assignments }: {
  schoolId: string; canManage: boolean; staff: StaffOption[]; classSubjects: ClassSubjectOption[]; assignments: Assignment[];
}) {
  const router = useRouter();
  const [staffId, setStaffId] = useState("");
  const [classSubjectId, setClassSubjectId] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function addAssignment(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!canManage) return;
    setBusy(true); setError(""); setSuccess("");
    try {
      const db = createClient();
      const { error } = await db.from("teacher_subject_assignments").insert({
        school_id: schoolId, staff_id: staffId, class_subject_id: classSubjectId
      });
      if (error) throw error;
      setStaffId(""); setClassSubjectId("");
      setSuccess("Teacher responsibility assigned.");
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not assign this teaching responsibility.");
    } finally { setBusy(false); }
  }

  async function removeAssignment(a: Assignment) {
    if (!canManage || !window.confirm(`Remove ${a.teacher_name} from ${a.class_name} — ${a.subject_name}?`)) return;
    setError(""); setSuccess("");
    try {
      const db = createClient();
      const { error } = await db.from("teacher_subject_assignments").delete().eq("id", a.id).eq("school_id", schoolId);
      if (error) throw error;
      setSuccess("Teaching responsibility removed.");
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not remove this assignment.");
    }
  }

  const activeStaff = staff.filter(x => x.employment_status === "active");
  return <section className="academic-panel">
    <div className="academic-panel-heading">
      <span className="academic-icon"><Users size={19}/></span>
      <div><h2>Teacher responsibilities</h2><p>Assign active staff to the classes and subjects they teach.</p></div>
    </div>
    {canManage && <form className="academic-term-form" onSubmit={addAssignment}>
      <label className="academic-form">Teacher / staff member
        <select required value={staffId} onChange={e => setStaffId(e.target.value)}>
          <option value="">Choose staff member</option>
          {activeStaff.map(s => <option key={s.id} value={s.id}>{s.last_name}, {s.first_name} · {s.staff_number}{s.job_title ? ` · ${s.job_title}` : ""}</option>)}
        </select>
      </label>
      <label className="academic-form">Class and subject
        <select required value={classSubjectId} onChange={e => setClassSubjectId(e.target.value)}>
          <option value="">Choose class subject</option>
          {classSubjects.map(x => <option key={x.id} value={x.id}>{x.class_name} — {x.subject_name} · {x.session_name}</option>)}
        </select>
      </label>
      <button className="academic-submit" disabled={busy || activeStaff.length === 0 || classSubjects.length === 0}><Plus size={15}/>{busy ? "Saving…" : "Assign teacher"}</button>
    </form>}
    {error && <p className="academic-error" role="alert">{error}</p>}
    {success && <p className="academic-success" role="status">{success}</p>}
    {assignments.length ? <div className="academic-session-list" style={{marginTop:16}}>
      {assignments.map(a => <article className="academic-session-row" key={a.id}>
        <div><b>{a.teacher_name} — {a.class_name}: {a.subject_name}</b><small>{a.staff_number} · {a.job_title || "Job title not set"} · {a.session_name}</small></div>
        {canManage && <button type="button" className="academic-delete" onClick={() => removeAssignment(a)} title="Remove teaching responsibility"><Trash2 size={15}/></button>}
      </article>)}
    </div> : <div className="academic-empty"><Link2 size={24}/><b>No teacher responsibilities yet</b><span>Add staff, create classes and subject assignments, then link teachers to them.</span></div>}
    {canManage && activeStaff.length === 0 && <p className="academic-security-note">There are no active staff records available. Add teachers in Staff &amp; teachers first.</p>}
    {canManage && classSubjects.length === 0 && <p className="academic-security-note">Create at least one class and assign a subject before assigning a teacher.</p>}
  </section>;
}
