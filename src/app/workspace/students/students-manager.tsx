"use client";

import { ChangeEvent, FormEvent, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { GraduationCap, Plus, Search, Save, UserCheck, UserX, BookOpen, FileDown, Upload, FileSpreadsheet, AlertTriangle, CheckCircle2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type Student = {
  id: string; admission_number: string; first_name: string; last_name: string;
  date_of_birth: string | null;
  status: "active" | "withdrawn" | "graduated" | "suspended";
  class_id: string | null;
};
type SchoolClass = { id: string; name: string };
type ImportRow = {
  csvRow: number; admission_number: string; first_name: string; last_name: string;
  date_of_birth: string | null; class_id: string | null; class_name: string; issues: string[];
};
const MAX_IMPORT_ROWS = 500;
const statusLabels: Record<Student["status"], string> = {
  active: "Active", withdrawn: "Withdrawn", graduated: "Graduated", suspended: "Suspended",
};

function parseCsv(input: string): string[][] {
  const text = input.replace(/^\uFEFF/, "");
  const rows: string[][] = [];
  let row: string[] = [], cell = "", quoted = false;
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (quoted) {
      if (char === '"') {
        if (text[i + 1] === '"') { cell += '"'; i++; } else quoted = false;
      } else cell += char;
    } else if (char === '"' && cell.length === 0) quoted = true;
    else if (char === ",") { row.push(cell); cell = ""; }
    else if (char === "\n" || char === "\r") {
      if (char === "\r" && text[i + 1] === "\n") i++;
      row.push(cell); cell = "";
      if (row.some(value => value.trim() !== "")) rows.push(row);
      row = [];
    } else cell += char;
  }
  if (quoted) throw new Error("The CSV file contains an unfinished quoted field.");
  row.push(cell);
  if (row.some(value => value.trim() !== "")) rows.push(row);
  return rows;
}
function csvCell(value: string) {
  return /[",\r\n]/.test(value) ? '"' + value.replace(/"/g, '""') + '"' : value;
}
function downloadTemplate() {
  const rows = [
    ["admission_number", "first_name", "last_name", "date_of_birth", "class_name"],
  ];
  const csv = "\uFEFF" + rows.map(row => row.map(csvCell).join(",")).join("\r\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const anchor = document.createElement("a");
  anchor.href = url; anchor.download = "schoolpilot-student-import-template.csv";
  document.body.appendChild(anchor); anchor.click(); anchor.remove(); URL.revokeObjectURL(url);
}
const normalized = (value: string) => value.trim().toLocaleLowerCase();

export function StudentsManager({ schoolId, canManage, initialStudents, classes }: {
  schoolId: string; canManage: boolean; initialStudents: Student[]; classes: SchoolClass[];
}) {
  const router = useRouter();
  const [adm, setAdm] = useState(""); const [first, setFirst] = useState("");
  const [last, setLast] = useState(""); const [dob, setDob] = useState("");
  const [classId, setClassId] = useState(""); const [busy, setBusy] = useState(false);
  const [error, setError] = useState(""); const [success, setSuccess] = useState("");
  const [search, setSearch] = useState(""); const [classFilter, setClassFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [importRows, setImportRows] = useState<ImportRow[]>([]);
  const [importFileName, setImportFileName] = useState("");
  const [importError, setImportError] = useState(""); const [importMessage, setImportMessage] = useState("");
  const [importBusy, setImportBusy] = useState(false);

  const visibleStudents = useMemo(() => {
    const term = search.trim().toLowerCase();
    return initialStudents.filter(s => {
      const matchesTerm = !term || [s.admission_number, s.first_name, s.last_name].some(v => v.toLowerCase().includes(term));
      const matchesClass = classFilter === "all" || (classFilter === "unassigned" ? !s.class_id : s.class_id === classFilter);
      return matchesTerm && matchesClass && (statusFilter === "all" || s.status === statusFilter);
    });
  }, [initialStudents, search, classFilter, statusFilter]);
  async function loadAdmissionNumbers() {
    const db = createClient();
    const existing = new Set<string>();
    let offset = 0;
    while (true) {
      const { data, error } = await db.from("students").select("admission_number")
        .eq("school_id", schoolId).order("id").range(offset, offset + 999);
      if (error) throw new Error("Could not check existing admission numbers. Try again.");
      (data || []).forEach(item => existing.add(normalized(item.admission_number)));
      if (!data || data.length < 1000) break;
      offset += 1000;
    }
    return existing;
  }

  const activeCount = initialStudents.filter(s => s.status === "active").length;
  const unassignedCount = initialStudents.filter(s => !s.class_id && s.status === "active").length;
  const graduatedCount = initialStudents.filter(s => s.status === "graduated").length;
  const validRows = importRows.filter(row => row.issues.length === 0);
  const invalidRows = importRows.length - validRows.length;

  async function addStudent(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); if (!canManage) return;
    setBusy(true); setError(""); setSuccess("");
    try {
      const db = createClient();
      const { error } = await db.from("students").insert({
        school_id: schoolId, admission_number: adm.trim(), first_name: first.trim(),
        last_name: last.trim(), date_of_birth: dob || null, class_id: classId || null, status: "active",
      });
      if (error) {
        if (error.code === "23505") throw new Error("That admission number is already registered in this school.");
        if (error.code === "23503") throw new Error("The selected class is no longer available. Refresh and choose a current class.");
        throw error;
      }
      setAdm(""); setFirst(""); setLast(""); setDob(""); setClassId("");
      setSuccess("Student registered successfully."); router.refresh();
    } catch (x) { setError(x instanceof Error ? x.message : "Could not register this student."); }
    finally { setBusy(false); }
  }

  async function readImportFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    setImportRows([]); setImportError(""); setImportMessage("");
    if (!file) return;
    setImportFileName(file.name);
    if (!file.name.toLowerCase().endsWith(".csv")) {
      setImportError("Choose a .csv file. Save Excel workbooks as CSV UTF-8 first."); event.target.value = ""; return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setImportError("The file is larger than 2 MB. Split it into smaller CSV files."); event.target.value = ""; return;
    }
    try {
      const records = parseCsv(await file.text());
      if (records.length < 2) throw new Error("The file has headings but no student rows.");
      const headers = records[0].map(value => normalized(value).replace(/\s+/g, "_"));
      const required = ["admission_number", "first_name", "last_name"];
      const missing = required.filter(header => !headers.includes(header));
      if (missing.length) throw new Error("Missing required column(s): " + missing.join(", ") + ".");
      const index = (name: string) => headers.indexOf(name);
      const dataRows = records.slice(1);
      if (dataRows.length > MAX_IMPORT_ROWS) throw new Error("This file has " + dataRows.length + " rows. Import up to " + MAX_IMPORT_ROWS + " at a time.");
      const counts = new Map<string, number>();
      dataRows.forEach(row => {
        const key = normalized(row[index("admission_number")] || "");
        if (key) counts.set(key, (counts.get(key) || 0) + 1);
      });
      const existing = await loadAdmissionNumbers();
      const classLookup = new Map<string, SchoolClass[]>();
      classes.forEach(item => {
        const key = normalized(item.name);
        classLookup.set(key, [...(classLookup.get(key) || []), item]);
      });
      const parsed = dataRows.map((values, offset): ImportRow => {
        const get = (name: string) => index(name) < 0 ? "" : (values[index(name)] || "").trim();
        const admission_number = get("admission_number"), first_name = get("first_name");
        const last_name = get("last_name"), date_of_birth = get("date_of_birth"), class_name = get("class_name");
        const issues: string[] = [], key = normalized(admission_number);
        if (!admission_number) issues.push("Admission number is required");
        else {
          if (admission_number.length > 40) issues.push("Admission number exceeds 40 characters");
          if ((counts.get(key) || 0) > 1) issues.push("Admission number is repeated in this file");
          if (existing.has(key)) issues.push("Admission number already exists in this school");
        }
        if (first_name.length < 2 || first_name.length > 80) issues.push("First name must be 2–80 characters");
        if (last_name.length < 2 || last_name.length > 80) issues.push("Last name must be 2–80 characters");
        if (date_of_birth && (!/^\d{4}-\d{2}-\d{2}$/.test(date_of_birth) || Number.isNaN(Date.parse(date_of_birth)) ||
          new Date(date_of_birth + "T00:00:00Z").toISOString().slice(0, 10) !== date_of_birth)) {
          issues.push("Date of birth must be a valid YYYY-MM-DD date");
        }
        let resolvedClassId: string | null = null;
        if (class_name) {
          const matches = classLookup.get(normalized(class_name)) || [];
          if (matches.length === 0) issues.push("Class name not found in this school");
          else if (matches.length > 1) issues.push("Class name is ambiguous; use a unique class name");
          else resolvedClassId = matches[0].id;
        }
        return { csvRow: offset + 2, admission_number, first_name, last_name,
          date_of_birth: date_of_birth || null, class_id: resolvedClassId, class_name, issues };
      });
      setImportRows(parsed);
      if (!parsed.length) setImportError("No student rows were found in this file.");
    } catch (x) { setImportError(x instanceof Error ? x.message : "Could not read this CSV file."); }
  }

  async function importStudents() {
    if (!canManage || validRows.length === 0 || importBusy) return;
    setImportBusy(true); setImportError(""); setImportMessage("");
    try {
      const currentAdmissions = await loadAdmissionNumbers();
      const collision = validRows.find(row => currentAdmissions.has(normalized(row.admission_number)));
      if (collision) throw new Error("Admission number on CSV row " + collision.csvRow + " was registered after preview. Refresh and upload the file again.");
      const db = createClient();
      const payload = validRows.map(row => ({
        school_id: schoolId, admission_number: row.admission_number, first_name: row.first_name,
        last_name: row.last_name, date_of_birth: row.date_of_birth, class_id: row.class_id, status: "active" as const,
      }));
      const { error } = await db.from("students").insert(payload);
      if (error) {
        if (error.code === "23505") throw new Error("A number was registered after preview or conflicts with an existing record. This batch was rejected; refresh and upload again.");
        if (error.code === "23503") throw new Error("A selected class is no longer available. Refresh and review the file again.");
        throw error;
      }
      setImportMessage(payload.length + " student" + (payload.length === 1 ? "" : "s") + " imported successfully. Invalid rows were not imported.");
      setImportRows([]); setImportFileName("");
      const input = document.getElementById("student-csv-file") as HTMLInputElement | null;
      if (input) input.value = "";
      router.refresh();
    } catch (x) { setImportError(x instanceof Error ? x.message : "The student import could not be completed."); }
    finally { setImportBusy(false); }
  }

  return <div className="academic-page-grid">
    {canManage && <section className="academic-panel student-import-panel">
      <div className="academic-panel-heading"><span className="academic-icon"><FileSpreadsheet size={19}/></span>
        <div><h2>Bulk student enrolment</h2><p>Import up to {MAX_IMPORT_ROWS} students from CSV. Review every row before importing.</p></div>
      </div>
      <div className="student-import-actions">
        <button type="button" className="student-template-button" onClick={downloadTemplate}><FileDown size={16}/> Download CSV template</button>
        <label className="student-file-label" htmlFor="student-csv-file"><Upload size={16}/> Choose CSV file</label>
        <input id="student-csv-file" className="student-file-input" type="file" accept=".csv,text/csv" onChange={readImportFile}/>
      </div>
      <p className="student-import-hint">Required: admission_number, first_name, last_name. Optional: date_of_birth (YYYY-MM-DD), class_name. Class names must match a class already set up in this school. Save Excel files as CSV UTF-8.</p>
      {importFileName && <p className="student-import-filename">Selected file: <b>{importFileName}</b></p>}
      {importError && <p className="academic-error" role="alert">{importError}</p>}
      {importMessage && <p className="academic-success" role="status">{importMessage}</p>}
      {importRows.length > 0 && <>
        <div className="student-import-summary">
          <div><b>{importRows.length}</b><span>Rows reviewed</span></div>
          <div><b>{validRows.length}</b><span>Ready to import</span></div>
          <div><b>{invalidRows}</b><span>Need correction</span></div>
        </div>
        <div className="student-import-preview">
          <div className="student-import-preview-head"><b>Validation preview</b><span>Only valid rows will be imported.</span></div>
          {importRows.slice(0, 20).map(row => <div className="student-import-row" key={row.csvRow}>
            <span className="student-import-row-number">Row {row.csvRow}</span>
            <div className="student-import-row-person"><b>{row.last_name}, {row.first_name}</b>
              <small>{row.admission_number || "No admission number"}{row.class_name ? " · " + row.class_name : ""}</small></div>
            {row.issues.length ? <span className="student-import-row-issues"><AlertTriangle size={14}/>{row.issues.join("; ")}</span>
              : <span className="student-import-row-valid"><CheckCircle2 size={14}/> Ready</span>}
          </div>)}
          {importRows.length > 20 && <p className="student-import-hint">Showing first 20 rows; all {importRows.length} rows are included in validation.</p>}
        </div>
        <button type="button" className="academic-submit student-import-submit" onClick={importStudents} disabled={importBusy || validRows.length === 0}>
          <Upload size={16}/>{importBusy ? "Importing…" : "Import " + validRows.length + " valid student" + (validRows.length === 1 ? "" : "s")}
        </button>
      </>}
      <p className="academic-security-note">The database processes the import as one batch. If a database constraint fails, the batch is rejected rather than partially added. School access policies remain enforced by Supabase.</p>
    </section>}

    {canManage && <section className="academic-panel">
      <div className="academic-panel-heading"><span className="academic-icon"><Plus size={19}/></span>
        <div><h2>Register a student</h2><p>Enter the student&apos;s admission details and initial class allocation.</p></div></div>
      <form className="academic-form" onSubmit={addStudent}>
        <label>Admission number<input required minLength={1} maxLength={40} value={adm} onChange={e=>setAdm(e.target.value)} placeholder="e.g. SP/2026/001"/></label>
        <label style={{marginTop:14}}>First name<input required minLength={2} maxLength={80} value={first} onChange={e=>setFirst(e.target.value)} placeholder="Student's first name"/></label>
        <label style={{marginTop:14}}>Last name<input required minLength={2} maxLength={80} value={last} onChange={e=>setLast(e.target.value)} placeholder="Student's surname"/></label>
        <label style={{marginTop:14}}>Date of birth (optional)<input type="date" value={dob} onChange={e=>setDob(e.target.value)}/></label>
        <label style={{marginTop:14}}>Initial class allocation<select value={classId} onChange={e=>setClassId(e.target.value)}>
          <option value="">Not assigned yet</option>{classes.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}
        </select></label>
        {error&&<p className="academic-error" role="alert">{error}</p>}
        {success&&<p className="academic-success" role="status">{success}</p>}
        <button className="academic-submit" disabled={busy}><Plus size={16}/>{busy?"Registering…":"Register student"}</button>
      </form>
      <p className="academic-security-note">Admission numbers must be unique within this school. You can allocate or move a student later.</p>
    </section>}

    <section className="academic-panel student-register-panel">
      <div className="academic-panel-heading"><span className="academic-icon"><GraduationCap size={19}/></span>
        <div><h2>Student register</h2><p>{initialStudents.length} student{initialStudents.length===1?"":"s"} recorded.</p></div></div>
      <div className="student-stat-grid">
        <div><UserCheck size={17}/><b>{activeCount}</b><span>Active</span></div>
        <div><BookOpen size={17}/><b>{unassignedCount}</b><span>Awaiting class</span></div>
        <div><UserX size={17}/><b>{graduatedCount}</b><span>Graduated</span></div>
      </div>
      <div className="student-filter-row">
        <label className="student-search"><Search size={16}/><input aria-label="Search students" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search name or admission number"/></label>
        <select aria-label="Filter by class" value={classFilter} onChange={e=>setClassFilter(e.target.value)}>
          <option value="all">All classes</option><option value="unassigned">Not assigned</option>{classes.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select aria-label="Filter by status" value={statusFilter} onChange={e=>setStatusFilter(e.target.value)}>
          <option value="all">All statuses</option>{Object.entries(statusLabels).map(([value,label])=><option key={value} value={value}>{label}</option>)}
        </select>
      </div>
      {initialStudents.length===0
        ? <div className="academic-empty"><GraduationCap size={27}/><b>No students registered</b><span>Register your first student or use CSV import above.</span></div>
        : visibleStudents.length===0
          ? <div className="academic-empty"><Search size={24}/><b>No matching students</b><span>Try changing the search text or filters.</span></div>
          : <div className="student-record-list">{visibleStudents.map(s=><StudentRecordRow key={s.id} student={s} schoolId={schoolId} canManage={canManage} classes={classes}/>)}</div>}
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
  const [busy, setBusy] = useState(false); const [message, setMessage] = useState("");
  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!canManage || (classId === (student.class_id || "") && status === student.status)) return;
    setBusy(true); setMessage("");
    try {
      const db = createClient();
      const { error } = await db.from("students").update({ class_id: classId || null, status })
        .eq("id", student.id).eq("school_id", schoolId);
      if (error) {
        if (error.code === "23503") throw new Error("That class is no longer available. Refresh and try again.");
        throw error;
      }
      setMessage("Saved"); router.refresh();
    } catch (x) { setMessage(x instanceof Error ? x.message : "Could not update this student."); }
    finally { setBusy(false); }
  }
  const changed = classId !== (student.class_id || "") || status !== student.status;
  return <article className="student-record">
    <div className="student-record-heading">
      <div><Link className="student-profile-link" href={`/workspace/students/${student.id}`}><b>{student.last_name}, {student.first_name}</b></Link><small>{student.admission_number}{student.date_of_birth ? " · DOB " + student.date_of_birth : ""}</small></div>
      <span className={"student-status student-status-" + student.status}>{statusLabels[student.status]}</span>
    </div>
    {canManage ? <form className="student-allocation-form" onSubmit={save}>
      <label>Class allocation<select value={classId} onChange={e=>setClassId(e.target.value)}>
        <option value="">Not assigned yet</option>{classes.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}
      </select></label>
      <label>Student status<select value={status} onChange={e=>setStatus(e.target.value as Student["status"])}>
        {Object.entries(statusLabels).map(([value,label])=><option key={value} value={value}>{label}</option>)}
      </select></label>
      <button type="submit" className="student-save-button" disabled={busy||!changed}><Save size={15}/>{busy?"Saving…":"Save changes"}</button>
      {message&&<span className="student-row-message" role="status">{message}</span>}
    </form> : <p className="student-readonly-class">{classes.find(c=>c.id===student.class_id)?.name||"Class not assigned"}</p>}
  </article>;
}
