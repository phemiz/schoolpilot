"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, BookOpen, CheckCircle2, Save } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type Period = { id:string; title:string; status:string; academic_session_id:string; academic_term_id:string; class_id:string; grading_scale_id:string|null; class_name:string; session_name:string; term_name:string };
type Component = { id:string; assessment_period_id:string; class_subject_id:string; name:string; maximum_score:number; sort_order:number };
type Offering = { id:string; class_id:string; academic_session_id:string|null; subject_name:string; subject_code:string|null };
type Student = { id:string; class_id:string|null; admission_number:string; first_name:string; last_name:string; status:string };
type Score = { id:string; assessment_component_id:string; student_id:string; score:number; notes:string|null };

export function TeacherScoreEntry({ schoolId, periods, components, offerings, students, scores }:{
  schoolId:string; periods:Period[]; components:Component[]; offerings:Offering[]; students:Student[]; scores:Score[];
}) {
  const router=useRouter();
  const [periodId,setPeriodId]=useState(periods[0]?.id||"");
  const [componentId,setComponentId]=useState("");
  const [draft,setDraft]=useState<Record<string,string>>({});
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [success,setSuccess]=useState("");
  const period=periods.find(x=>x.id===periodId)||null;
  const periodComponents=components.filter(x=>x.assessment_period_id===periodId);
  const selected=periodComponents.find(x=>x.id===componentId)||periodComponents[0]||null;
  const offering=offerings.find(x=>x.id===selected?.class_subject_id);
  const classStudents=useMemo(()=>students.filter(x=>x.class_id===period?.class_id&&x.status==="active"),[students,period]);
  const saved=new Map(scores.filter(x=>x.assessment_component_id===selected?.id).map(x=>[x.student_id,String(x.score)]));
  async function saveScores(){
    if(!period||period.status!=="draft"||!selected)return;
    setBusy(true);setError("");setSuccess("");
    try{
      const rows=classStudents.filter(s=>draft[s.id]!==undefined&&draft[s.id].trim()!=="")
        .map(s=>({school_id:schoolId,assessment_component_id:selected.id,student_id:s.id,score:Number(draft[s.id])}));
      if(!rows.length)throw new Error("Enter at least one score before saving.");
      if(rows.some(x=>!Number.isFinite(x.score)||x.score<0||x.score>Number(selected.maximum_score)))
        throw new Error("Each score must be between zero and the component maximum.");
      const db=createClient();
      const {error:saveError}=await db.from("assessment_scores").upsert(rows,{onConflict:"school_id,assessment_component_id,student_id"});
      if(saveError)throw saveError;
      setSuccess(rows.length+" score(s) saved. Blank entries were left unchanged.");
      setDraft({});
      router.refresh();
    }catch(reason){setError(reason instanceof Error?reason.message:"Unable to save scores.");}
    finally{setBusy(false);}
  }
  return <section className="academic-panel teacher-score-panel">
    <div className="academic-panel-heading"><span className="academic-icon"><BookOpen size={19}/></span><div><h2>Assigned assessments</h2><p>Select an assessment and component to enter scores.</p></div></div>
    <div className="examination-form teacher-select-grid">
      <label>Assessment<select value={periodId} onChange={e=>{setPeriodId(e.target.value);setComponentId("");setDraft({});setError("");setSuccess("");}}>
        {periods.map(x=><option key={x.id} value={x.id}>{x.title} · {x.class_name} · {x.term_name}</option>)}
      </select></label>
      <label>Subject component<select value={selected?.id||""} onChange={e=>{setComponentId(e.target.value);setDraft({});setError("");setSuccess("");}}>
        {periodComponents.map(x=><option key={x.id} value={x.id}>{offerings.find(o=>o.id===x.class_subject_id)?.subject_name||"Subject"} — {x.name} (max {Number(x.maximum_score)})</option>)}
      </select></label>
    </div>
    {period&&selected?<>
      <div className="teacher-assessment-context"><b>{offering?.subject_name||"Subject"}</b><span>{period.class_name} · {period.session_name} · {period.term_name}</span><span>Maximum score: {Number(selected.maximum_score)}</span></div>
      {!classStudents.length?<div className="academic-empty"><BookOpen size={24}/><b>No active students in this class</b><span>Ask the school administrator to confirm class enrolment.</span></div>:
        <div className="examination-score-table">
          <div className="examination-score-header"><span>Student</span><span>Admission no.</span><span>Score</span><span>Saved</span></div>
          {classStudents.map(s=>{const value=draft[s.id]??saved.get(s.id)??"";return <div className="examination-score-row" key={s.id}>
            <b>{s.last_name}, {s.first_name}</b><small>{s.admission_number}</small>
            <input aria-label={"Score for "+s.first_name+" "+s.last_name} type="number" min="0" max={Number(selected.maximum_score)} step="0.01" value={value}
              onChange={e=>setDraft(old=>({...old,[s.id]:e.target.value}))} placeholder="—"/>
            <span>{saved.has(s.id)?"Yes":"—"}</span>
          </div>;})}
        </div>}
      <button type="button" className="academic-submit teacher-save-button" onClick={saveScores} disabled={busy||!classStudents.length||!Object.keys(draft).length}><Save size={15}/>{busy?"Saving…":"Save scores"}</button>
    </>:<div className="academic-empty"><BookOpen size={24}/><b>No components in this assessment</b><span>Ask the school administrator to add subject components.</span></div>}
    {error&&<p className="academic-error" role="alert"><AlertTriangle size={15}/>{error}</p>}
    {success&&<p className="academic-success" role="status"><CheckCircle2 size={15}/>{success}</p>}
    <p className="academic-security-note">Only assigned class subjects are shown. Score limits and draft-only editing are also enforced by database policies and validation.</p>
  </section>;
}
