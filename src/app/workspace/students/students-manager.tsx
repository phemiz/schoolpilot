"use client";

import { FormEvent, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { GraduationCap, Plus, Search, Save, UserCheck, UserX, BookOpen } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type Student = {
  id: string;
  admission_number: string;
  first_name: string;
  last_name: string;
  date_of_birth: string | null;
  status: "active" | "withdrawn" | "graduated" | "suspended";
  class_id: string | null;
};
type SchoolClass = { id: string; name: string };

const statusLabels: Record<Student["status"], string> = {
  active: "Active",
  withdrawn: "Withdrawn",
  graduated: "Graduated",
  suspended: "Suspended",
};

export function StudentsManager({ schoolId, canManage, initialStudents, classes }: {
  schoolId: string;
  canManage: boolean;
  initialStudents: Student[];
  classes: SchoolClass[];
}) {
  const router = useRouter();
  const [adm, setAdm] = useState("");
  const [first, setFirst] = useState("");
  const [last, setLast] = useState("");
  const [dob, setDob] = useState("");
  const [classId, setClassId] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [search, setSearch] = useState("");
  const [classFilter, setClassFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  const visibleStudents = useMemo(() => {
    const term = search.trim().toLowerCase();
    return initialStudents.filter(s => {
      const matchesTerm = !term || [s.admission_number, s.first_name, s.last_name]
        .some(value => value.toLowerCase().includes(term));
      const matchesClass = classFilter === "all" || (classFilter === "unassigned" ? !s.class_id : s.class_id === classFilter);
      const matchesStatus = statusFilter === "all" || s.status === statusFilter;
      return matchesTerm && matchesClass && matchesStatus;
    });
  }, [initialStudents, search, classFilter, statusFilter]);

  const activeCount = initialStudents.filter(s => s.status === "active").length;
  const unassignedCount = initialStudents.filter(s => !s.class_id && s.status === "active").length;
  const graduatedCount = initialStudents.filter(s => s.status === "graduated").length;

  async function addStudent(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!canManage) return;
    setBusy(true); setError(""); setSuccess("");
    try {
      const db = createClient();
      const { error } = await db.from("students").insert({
        school_id: schoolId,
        admission_number: adm.trim(),
        first_name: first.trim(),
        last_name: last.trim(),
        date_of_birth: dob || null,
        class_id: classId || null,
        status: "active",
      });
      if (error) {
        if (error.code === "23505") throw new Error("That admission number is already registered in this school. Use a different number.");
        if (error.code === "23503") throw new Error("The selected class is no longer available. Refresh and choose a current class.");
        throw error;
      }
      setAdm(""); setFirst(""); setLast(""); setDob(""); setClassId("");
      setSuccess("Student registered successfully.");
      router.refresh();
    } catch (x) {
      setError(x instanceof Error ? x.message : "Could not register this student.");
    } finally { setBusy(false); }
  }

  return <div className="academic-page-grid">
    {canManage && <section className="academic-panel">
      <div className="academic-panel-heading">
        <span className="academic-icon"><Plus size={19}/></span>
        <div><h2>Register a student</h2><p>Enter the student&apos;s admission details and initial class allocation.</p></div>
      </div>
      <form className="academic-form" onSubmit={addStudent}>
        <label>Admission number<input required minLength={1} maxLength={40} value={adm} onChange={e=>setAdm(e.target.value)} placeholder="e.g. SP/2026/001"/></label>
        <label style={{marginTop:14}}>First name<input required minLength={2} maxLength={80} value={first} onChange={e=>setFirst(e.target.value)} placeholder="Student's first name"/></label>
        <label style={{marginTop:14}}>Last name<input required minLength={2} maxLength={80} value={last} onChange={e=>setLast(e.target.value)} placeholder="Student's surname"/></label>
        <label style={{marginTop:14}}>Date of birth (optional)<input type="date" value={dob} onChange={e=>setDob(e.target.value)}/></label>
        <label style={{marginTop:14}}>Initial class allocation
          <select value={classId} onChange={e=>setClassId(e.target.value)}>
            <option value="">Not assigned yet</option>
            {classes.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </label>
        {error&&<p className="academic-error" role="alert">{error}</p>}
        {success&&<p className="academic-success" role="status">{success}</p>}
        <button className="academic-submit" disabled={busy}><Plus size={16}/>{busy?"Registering…":"Register student"}</button>
      </form>
      <p className="academic-security-note">Admission numbers must be unique within this school. You can allocate or move a student to another class later.</p>
    </section>}

    <section className="academic-panel student-register-panel">
      <div className="academic-panel-heading">
        <span className="academic-icon"><GraduationCap size={19}/></span>
        <div><h2>Student register</h2><p>{initialStudents.length} student{initialStudents.length===1?"":"s"} recorded.</p></div>
      </div>
      <div className="student-stat-grid">
        <div><UserCheck size={17}/><b>{activeCount}</b><span>Active</span></div>
        <div><BookOpen size={17}/><b>{unassignedCount}</b><span>Awaiting class</span></div>
        <div><UserX size={17}/><b>{graduatedCount}</b><span>Graduated</span></div>
      </div>
      <div className="student-filter-row">
        <label className="student-search"><Search size={16}/><input aria-label="Search students" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search name or admission number"/></label>
        <select aria-label="Filter by class" value={classFilter} onChange={e=>setClassFilter(e.target.value)}>
          <option value="all">All classes</option><option value="unassigned">Not assigned</option>
          {classes.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select aria-label="Filter by status" value={statusFilter} onChange={e=>setStatusFilter(e.target.value)}>
          <option value="all">All statuses</option>
          {Object.entries(statusLabels).map(([value,label])=><option key={value} value={value}>{label}</option>)}
        </select>
      </div>
      {initialStudents.length===0
        ? <div className="academic-empty"><GraduationCap size={27}/><b>No students registered</b><span>Register your first student using the form.</span></div>
        : visibleStudents.length===0
          ? <div className="academic-empty"><Search size={24}/><b>No matching students</b><span>Try changing the search text or filters.</span></div>
          : <div className="student-record-list">
            {visibleStudents.map(s=><StudentRecordRow key={s.id} student={s} schoolId={schoolId} canManage={canManage} classes={classes}/>)}
          </div>}
      <p className="academic-security-note">Student records are retained when a learner withdraws, graduates or is suspended. Use status changes rather than deleting historical records.</p>
    </section>
  </div>;
}

function StudentRecordRow({ student, schoolId, canManage, classes }: {
  student: Student; schoolId: string; canManage: boolean; classes: SchoolClass[];
}) {
  const router = useRouter();
  const [classId, setClassId] = useState(student.class_id || "");
  const [status, setStatus] = useState<Student["status"]>(student.status);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!canManage || (classId === (student.class_id || "") && status === student.status)) return;
    setBusy(true); setMessage("");
    try {
      const db = createClient();
      const { error } = await db.from("students").update({
        class_id: classId || null,
        status,
      }).eq("id", student.id).eq("school_id", schoolId);
      if (error) {
        if (error.code === "23503") throw new Error("That class is no longer available. Refresh and try again.");
        throw error;
      }
      setMessage("Saved");
      router.refresh();
    } catch (x) {
      setMessage(x instanceof Error ? x.message : "Could not update this student.");
    } finally { setBusy(false); }
  }

  const changed = classId !== (student.class_id || "") || status !== student.status;
  return <article className="student-record">
    <div className="student-record-heading">
      <div><b>{student.last_name}, {student.first_name}</b><small>{student.admission_number}{student.date_of_birth ? ` · DOB ${student.date_of_birth}` : ""}</small></div>
      <span className={`student-status student-status-${student.status}`}>{statusLabels[student.status]}</span>
    </div>
    {canManage ? <form className="student-allocation-form" onSubmit={save}>
      <label>Class allocation
        <select value={classId} onChange={e=>setClassId(e.target.value)}>
          <option value="">Not assigned yet</option>
          {classes.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </label>
      <label>Student status
        <select value={status} onChange={e=>setStatus(e.target.value as Student["status"])}>
          {Object.entries(statusLabels).map(([value,label])=><option key={value} value={value}>{label}</option>)}
        </select>
      </label>
      <button type="submit" className="student-save-button" disabled={busy||!changed}><Save size={15}/>{busy?"Saving…":"Save changes"}</button>
      {message&&<span className="student-row-message" role="status">{message}</span>}
    </form> : <p className="student-readonly-class">{classes.find(c=>c.id===student.class_id)?.name||"Class not assigned"}</p>}
  </article>;
}
