
"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRightLeft, Award, CheckCircle2, GraduationCap, RefreshCw, ShieldCheck, Users, AlertTriangle } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type Session = { id:string; name:string; starts_on:string|null; ends_on:string|null; is_current:boolean };
type SchoolClass = { id:string; name:string; academic_session_id:string|null };
type Student = { id:string; admission_number:string; first_name:string; last_name:string; class_id:string|null; status:string };
type StudentIdentity = { id:string; admission_number:string; first_name:string; last_name:string };
type History = { id:string; student_id:string; source_session_id:string; target_session_id:string; source_class_id:string; target_class_id:string|null; outcome:string; notes:string|null; created_at:string };
const outcomes = [
  {id:"promoted",label:"Promoted",help:"Move students into the next grade or level.",icon:ArrowRightLeft},
  {id:"repeated",label:"Repeated",help:"Keep students in the same grade in the next academic session.",icon:RefreshCw},
  {id:"graduated",label:"Graduated",help:"Complete the student's school record without a destination class.",icon:Award},
] as const;
type Outcome = typeof outcomes[number]["id"];

export function StudentProgressionManager({schoolId,sessions,classes,students,directory,history}:{
  schoolId:string;sessions:Session[];classes:SchoolClass[];students:Student[];directory:StudentIdentity[];history:History[];
}) {
  const router=useRouter();
  const current=sessions.find(s=>s.is_current);
  const [sourceSession,setSourceSession]=useState(current?.id||"");
  const [sourceClass,setSourceClass]=useState("");
  const [targetSession,setTargetSession]=useState("");
  const [targetClass,setTargetClass]=useState("");
  const [outcome,setOutcome]=useState<Outcome>("promoted");
  const [selected,setSelected]=useState<string[]>([]);
  const [notes,setNotes]=useState("");
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [success,setSuccess]=useState("");

  const sourceClasses=useMemo(()=>classes.filter(c=>c.academic_session_id===sourceSession),[classes,sourceSession]);
  const targetClasses=useMemo(()=>classes.filter(c=>c.academic_session_id===targetSession),[classes,targetSession]);
  const candidates=useMemo(()=>students.filter(s=>s.status==="active"&&s.class_id===sourceClass),[students,sourceClass]);
  const classNames=useMemo(()=>new Map(classes.map(c=>[c.id,c.name])),[classes]);
  const sessionNames=useMemo(()=>new Map(sessions.map(s=>[s.id,s.name])),[sessions]);
  const studentNames=useMemo(()=>new Map(directory.map(s=>[s.id,s.last_name+", "+s.first_name+" ("+s.admission_number+")"])),[directory]);

  function changeSourceSession(value:string){setSourceSession(value);setSourceClass("");setSelected([]);setError("");setSuccess("");}
  function changeSourceClass(value:string){setSourceClass(value);setSelected([]);setError("");setSuccess("");}
  function changeTargetSession(value:string){setTargetSession(value);setTargetClass("");setError("");setSuccess("");}
  function changeOutcome(value:Outcome){setOutcome(value);setError("");setSuccess("");if(value==="graduated"){setTargetSession(sourceSession);setTargetClass("");}}

  function toggleStudent(id:string,checked:boolean){setSelected(old=>checked?[...old,id]:old.filter(x=>x!==id));}
  function toggleAll(checked:boolean){setSelected(checked?candidates.map(s=>s.id):[]);}

  async function processProgression(){
    if(!sourceSession||!sourceClass||selected.length===0){setError("Choose a source session, source class and at least one student.");return;}
    if(outcome==="graduated"){
      if(!window.confirm("Graduate "+selected.length+" selected student(s)? Their status will change to Graduated and they will have no active class allocation."))return;
    } else {
      if(!targetSession||!targetClass){setError("Choose the destination academic session and class.");return;}
      if(targetSession===sourceSession){setError("The destination session must be different from the source session.");return;}
      if(!window.confirm("Process "+selected.length+" student(s) as "+outcome+" into "+(classNames.get(targetClass)||"the selected class")+"? This will update their current class and record the decision."))return;
    }
    setBusy(true);setError("");setSuccess("");
    try{
      const db=createClient();
      const {data,error}=await db.rpc("process_student_progression",{
        p_school_id:schoolId,p_student_ids:selected,p_source_session_id:sourceSession,
        p_target_session_id:outcome==="graduated"?sourceSession:targetSession,
        p_target_class_id:outcome==="graduated"?null:targetClass,
        p_outcome:outcome,p_notes:notes.trim()||null,
      });
      if(error)throw error;
      setSuccess(String(data)+" student record(s) processed. Progression history has been saved.");
      setSelected([]);setNotes("");setSourceClass("");setTargetClass("");setTargetSession("");
      router.refresh();
    }catch(e){setError(e instanceof Error?e.message:"Student progression could not be completed.");}
    finally{setBusy(false);}
  }

  return <div className="academic-page-grid progression-layout">
    <section className="academic-panel">
      <div className="academic-panel-heading"><span className="academic-icon"><ArrowRightLeft size={19}/></span><div><h2>Process class progression</h2><p>Move active students between academic sessions or record graduation.</p></div></div>
      {sessions.length===0?<div className="academic-empty"><GraduationCap size={25}/><b>No academic sessions yet</b><span>Create academic sessions before processing promotions.</span></div>:classes.length===0?<div className="academic-empty"><Users size={25}/><b>No classes set up</b><span>Create classes and link them to their academic sessions first.</span></div>:
      <>
        <div className="progression-form-grid">
          <label>Source academic session<select value={sourceSession} onChange={e=>changeSourceSession(e.target.value)}><option value="">Select source session</option>{sessions.map(s=><option key={s.id} value={s.id}>{s.name}{s.is_current?" (Current)":""}</option>)}</select></label>
          <label>Source class<select value={sourceClass} onChange={e=>changeSourceClass(e.target.value)} disabled={!sourceSession}><option value="">Select source class</option>{sourceClasses.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
        </div>
        {sourceSession&&sourceClasses.length===0&&<p className="progression-hint">No classes are linked to this session. Link classes to an academic session in Classes &amp; Subjects first.</p>}
        {sourceClass&&<div className="progression-candidate-box">
          <div className="progression-candidate-heading"><div><b>Students in {classNames.get(sourceClass)}</b><span>{candidates.length} active student(s) available</span></div><label><input type="checkbox" checked={candidates.length>0&&selected.length===candidates.length} onChange={e=>toggleAll(e.target.checked)}/> Select all</label></div>
          {candidates.length===0?<p className="progression-hint">No active students are currently assigned to this class.</p>:
          <div className="progression-student-list">{candidates.map(s=><label className="progression-student-row" key={s.id}><input type="checkbox" checked={selected.includes(s.id)} onChange={e=>toggleStudent(s.id,e.target.checked)}/><span><b>{s.last_name}, {s.first_name}</b><small>{s.admission_number}</small></span></label>)}</div>}
          <p className="progression-selected-count">{selected.length} selected</p>
        </div>}
        <div className="progression-outcomes"><b>Progression decision</b><div className="progression-outcome-options">{outcomes.map(item=>{const Icon=item.icon;return <button type="button" key={item.id} className={"progression-outcome "+(outcome===item.id?"selected":"")} onClick={()=>changeOutcome(item.id)}><Icon size={18}/><span><b>{item.label}</b><small>{item.help}</small></span></button>})}</div></div>
        {outcome!=="graduated"&&<div className="progression-form-grid">
          <label>Destination academic session<select value={targetSession} onChange={e=>changeTargetSession(e.target.value)}><option value="">Select destination session</option>{sessions.filter(s=>s.id!==sourceSession).map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
          <label>Destination class<select value={targetClass} onChange={e=>setTargetClass(e.target.value)} disabled={!targetSession}><option value="">Select destination class</option>{targetClasses.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
        </div>}
        {outcome==="graduated"&&<p className="progression-hint">Graduation is recorded against the selected source session. Students will be marked Graduated and removed from active class lists.</p>}
        <label className="progression-notes-label">Decision notes (optional)<textarea rows={3} maxLength={500} value={notes} onChange={e=>setNotes(e.target.value)} placeholder="e.g. End-of-year promotion approved by the academic board."/></label>
        {error&&<p className="academic-error" role="alert"><AlertTriangle size={15}/>{error}</p>}
        {success&&<p className="academic-success" role="status"><CheckCircle2 size={15}/>{success}</p>}
        <button type="button" className="academic-submit" onClick={processProgression} disabled={busy||selected.length===0||!sourceClass||(outcome!=="graduated"&&(!targetSession||!targetClass))}>{busy?"Processing…": "Process "+selected.length+" selected student"+(selected.length===1?"":"s")}</button>
      </>}
      <p className="academic-security-note"><ShieldCheck size={14}/> Only proprietors, principals and administrators can process progression. Each batch is validated and saved atomically with its history.</p>
    </section>

    <section className="academic-panel progression-history-panel">
      <div className="academic-panel-heading"><span className="academic-icon"><Award size={19}/></span><div><h2>Progression history</h2><p>Recent promotion, repetition and graduation decisions.</p></div></div>
      {history.length===0?<div className="academic-empty"><Award size={25}/><b>No progression history</b><span>Completed decisions will be recorded here.</span></div>:
      <div className="progression-history-list">{history.map(item=><article className="progression-history-item" key={item.id}><div className="progression-history-top"><b>{item.outcome==="promoted"?"Promoted":item.outcome==="repeated"?"Repeated":"Graduated"}</b><time>{new Date(item.created_at).toLocaleDateString("en-NG")}</time></div><p>{classNames.get(item.source_class_id)||"Previous class"} to {item.target_class_id?classNames.get(item.target_class_id)||"New class":"Graduated"}</p><small>{sessionNames.get(item.source_session_id)||"Previous session"}{item.target_session_id!==item.source_session_id?" to "+(sessionNames.get(item.target_session_id)||"Next session"):""} | {studentNames.get(item.student_id)||"Student record"}</small>{item.notes&&<small>{item.notes}</small>}</article>)}</div>}
    </section>
  </div>;
}

