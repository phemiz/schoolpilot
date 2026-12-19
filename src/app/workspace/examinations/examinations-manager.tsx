"use client";
import { useMemo,useState } from "react";
import { useRouter } from "next/navigation";
import { Award,BookOpen,CheckCircle2,ClipboardList,LockKeyhole,Plus,Save,ShieldCheck,AlertTriangle } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { PublishedResults } from "./published-results";

type Session={id:string;name:string;is_current:boolean};
type Term={id:string;name:string;academic_session_id:string;term_number:number};
type Cl={id:string;name:string;academic_session_id:string|null};
type Offering={id:string;class_id:string;academic_session_id:string|null;subject_name:string;subject_code:string|null};
type Student={id:string;class_id:string|null;admission_number:string;first_name:string;last_name:string;status:string};
type Period={id:string;title:string;status:string;academic_session_id:string;academic_term_id:string;class_id:string;grading_scale_id:string|null;published_at:string|null;class_name:string;session_name:string;term_name:string};
type Component={id:string;assessment_period_id:string;class_subject_id:string;name:string;maximum_score:number;sort_order:number};
type Score={id:string;assessment_component_id:string;student_id:string;score:number;notes:string|null};
type Scale={id:string;name:string;is_default:boolean};
type Band={id:string;grading_scale_id:string;grade:string;minimum_score:number;maximum_score:number;remark:string;sort_order:number};

export function ExaminationsManager({schoolId,schoolName,sessions,terms,classes,offerings,students,periods,components,scores,scales,bands}:{
 schoolId:string;schoolName:string;sessions:Session[];terms:Term[];classes:Cl[];offerings:Offering[];students:Student[];periods:Period[];components:Component[];scores:Score[];scales:Scale[];bands:Band[];
}) {
 const router=useRouter();
 const [sessionId,setSessionId]=useState(sessions.find(x=>x.is_current)?.id||"");
 const [termId,setTermId]=useState("");const [classId,setClassId]=useState("");
 const [title,setTitle]=useState("End of Term Assessment");const [scaleId,setScaleId]=useState(scales.find(x=>x.is_default)?.id||"");
 const [activePeriod,setActivePeriod]=useState("");const [activeComponent,setActiveComponent]=useState("");
 const [offeringId,setOfferingId]=useState("");const [componentName,setComponentName]=useState("Examination");const [maxScore,setMaxScore]=useState("60");
 const [scaleName,setScaleName]=useState("Standard Nigerian Grading");const [grade,setGrade]=useState("A");const [minScore,setMinScore]=useState("70");const [maxGrade,setMaxGrade]=useState("100");const [remark,setRemark]=useState("Excellent");
 const [draftScores,setDraftScores]=useState<Record<string,string>>({});
 const [busy,setBusy]=useState(false);const [error,setError]=useState("");const [success,setSuccess]=useState("");
 const selectedPeriod=periods.find(x=>x.id===activePeriod)||null;
 const selectedComponent=components.find(x=>x.id===activeComponent)||null;
 const currentComponents=components.filter(x=>x.assessment_period_id===activePeriod);
 const currentStudents=useMemo(()=>students.filter(x=>x.class_id===selectedPeriod?.class_id&&x.status==="active"),[students,selectedPeriod]);
 const reportScoreStudentIds=new Set(scores.filter(x=>currentComponents.some(c=>c.id===x.assessment_component_id)).map(x=>x.student_id));
 const reportStudents=students.filter(x=>x.class_id===selectedPeriod?.class_id||reportScoreStudentIds.has(x.id));
 const currentTerms=terms.filter(x=>x.academic_session_id===sessionId);
 const currentClasses=classes.filter(x=>x.academic_session_id===sessionId);
 const currentOfferings=offerings.filter(x=>x.class_id===selectedPeriod?.class_id&&(x.academic_session_id===null||x.academic_session_id===selectedPeriod?.academic_session_id));
 const currentBands=bands.filter(x=>x.grading_scale_id===(selectedPeriod?.grading_scale_id||scaleId));
 const savedScores=new Map(scores.filter(x=>x.assessment_component_id===activeComponent).map(x=>[x.student_id,String(x.score)]));
 const fail=(e:unknown,fallback:string)=>setError(e instanceof Error?e.message:fallback);
 async function createPeriod(e:React.FormEvent<HTMLFormElement>){
  e.preventDefault();setBusy(true);setError("");setSuccess("");
  try{const db=createClient();const {error}=await db.from("assessment_periods").insert({school_id:schoolId,academic_session_id:sessionId,academic_term_id:termId,class_id:classId,grading_scale_id:scaleId||null,title:title.trim()});if(error)throw error;setSuccess("Assessment created. Select it below to add components.");router.refresh();}
  catch(x){fail(x,"Could not create assessment.");}finally{setBusy(false);}
 }
 async function createScale(e:React.FormEvent<HTMLFormElement>){
  e.preventDefault();setBusy(true);setError("");setSuccess("");
  try{const db=createClient();const {data,error}=await db.from("grading_scales").insert({school_id:schoolId,name:scaleName.trim(),is_default:scales.length===0}).select("id").single();if(error)throw error;setScaleId(data.id);setSuccess("Grading scale created.");router.refresh();}
  catch(x){fail(x,"Could not create grading scale.");}finally{setBusy(false);}
 }
 async function addBand(e:React.FormEvent<HTMLFormElement>){
  e.preventDefault();if(!scaleId){setError("Create or select a grading scale first.");return;}
  setBusy(true);setError("");setSuccess("");
  try{const db=createClient();const {error}=await db.from("grading_scale_bands").insert({school_id:schoolId,grading_scale_id:scaleId,grade:grade.trim(),minimum_score:Number(minScore),maximum_score:Number(maxGrade),remark:remark.trim(),sort_order:bands.filter(x=>x.grading_scale_id===scaleId).length});if(error)throw error;setSuccess("Grade band added.");router.refresh();}
  catch(x){fail(x,"Could not add grade band.");}finally{setBusy(false);}
 }
 async function addComponent(e:React.FormEvent<HTMLFormElement>){
  e.preventDefault();if(!selectedPeriod||selectedPeriod.status!=="draft")return;
  setBusy(true);setError("");setSuccess("");
  try{const db=createClient();const {error}=await db.from("assessment_components").insert({school_id:schoolId,assessment_period_id:activePeriod,class_subject_id:offeringId,name:componentName.trim(),maximum_score:Number(maxScore),sort_order:currentComponents.length});if(error)throw error;setSuccess("Subject component added.");router.refresh();}
  catch(x){fail(x,"Could not add component.");}finally{setBusy(false);}
 }
 async function saveScores(){
  if(!selectedComponent||!selectedPeriod||selectedPeriod.status!=="draft")return;
  setBusy(true);setError("");setSuccess("");
  try{const db=createClient();const rows=currentStudents.filter(s=>draftScores[s.id]!==undefined&&draftScores[s.id].trim()!=="").map(s=>({school_id:schoolId,assessment_component_id:activeComponent,student_id:s.id,score:Number(draftScores[s.id])}));
   if(rows.some(x=>!Number.isFinite(x.score)||x.score<0||x.score>Number(selectedComponent.maximum_score)))throw new Error("Scores must be between zero and the component maximum.");
   if(rows.length){const {error}=await db.from("assessment_scores").upsert(rows,{onConflict:"school_id,assessment_component_id,student_id"});if(error)throw error;}
   setSuccess(rows.length+" score(s) saved. Blank entries were left unchanged.");router.refresh();
  }catch(x){fail(x,"Could not save scores.");}finally{setBusy(false);}
 }
 async function publish(){
  if(!selectedPeriod||currentComponents.length===0){setError("Add at least one subject component before publishing.");return;}
  if(!window.confirm("Publish this assessment? Scores and components will become read-only."))return;
  setBusy(true);setError("");setSuccess("");
  try{const db=createClient();const {error}=await db.from("assessment_periods").update({status:"published"}).eq("id",activePeriod).eq("school_id",schoolId);if(error)throw error;setSuccess("Assessment published and locked.");router.refresh();}
  catch(x){fail(x,"Could not publish assessment.");}finally{setBusy(false);}
 }
 const heading=(icon:React.ReactNode,name:string,desc:string)=><div className="academic-panel-heading"><span className="academic-icon">{icon}</span><div><h2>{name}</h2><p>{desc}</p></div></div>;
 const messages=<>{error&&<p className="academic-error" role="alert"><AlertTriangle size={15}/>{error}</p>}{success&&<p className="academic-success" role="status"><CheckCircle2 size={15}/>{success}</p>}</>;
 return <div className="academic-layout examinations-layout">
  <section className="academic-panel">
   {heading(<ClipboardList size={19}/>,"Create an assessment","Select an academic session, term and class.")}
   {!sessions.length||!terms.length||!classes.length?<div className="academic-empty"><BookOpen size={24}/><b>Academic setup required</b><span>Create sessions, terms and classes linked to those sessions first.</span></div>:
   <form className="examination-form" onSubmit={createPeriod}>
    <label>Academic session<select required value={sessionId} onChange={e=>{setSessionId(e.target.value);setTermId("");setClassId("");}}><option value="">Choose session</option>{sessions.map(x=><option key={x.id} value={x.id}>{x.name}{x.is_current?" (Current)":""}</option>)}</select></label>
    <label>Term<select required value={termId} onChange={e=>setTermId(e.target.value)}><option value="">Choose term</option>{currentTerms.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
    <label>Class<select required value={classId} onChange={e=>setClassId(e.target.value)}><option value="">Choose class</option>{currentClasses.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
    <label>Assessment title<input required minLength={2} maxLength={100} value={title} onChange={e=>setTitle(e.target.value)}/></label>
    <label>Grading scale<select value={scaleId} onChange={e=>setScaleId(e.target.value)}><option value="">No scale selected</option>{scales.map(x=><option key={x.id} value={x.id}>{x.name}{x.is_default?" (Default)":""}</option>)}</select></label>
    <button className="academic-submit" disabled={busy||!sessionId||!termId||!classId}><Plus size={15}/> Create assessment</button>
   </form>}
   {messages}
  </section>

  <section className="academic-panel">
   {heading(<Award size={19}/>,"Grading scales","Set grade letters, percentage ranges and remarks to match your school's policy.")}
   {!scales.length?<form className="examination-form" onSubmit={createScale}><label>Grading scale name<input required value={scaleName} onChange={e=>setScaleName(e.target.value)}/></label><button className="academic-submit" disabled={busy}><Plus size={15}/> Create grading scale</button></form>:
   <><label className="examination-scale-select">Grading scale<select value={scaleId} onChange={e=>setScaleId(e.target.value)}>{scales.map(x=><option key={x.id} value={x.id}>{x.name}{x.is_default?" (Default)":""}</option>)}</select></label>
    <form className="examination-grade-form" onSubmit={addBand}><label>Grade<input required maxLength={8} value={grade} onChange={e=>setGrade(e.target.value)}/></label><label>Minimum %<input type="number" min="0" max="100" step="0.01" required value={minScore} onChange={e=>setMinScore(e.target.value)}/></label><label>Maximum %<input type="number" min="0" max="100" step="0.01" required value={maxGrade} onChange={e=>setMaxGrade(e.target.value)}/></label><label>Remark<input required maxLength={120} value={remark} onChange={e=>setRemark(e.target.value)}/></label><button className="academic-submit" disabled={busy}><Plus size={15}/> Add grade band</button></form>
    <div className="examination-bands">{currentBands.map(x=><div key={x.id}><b>{x.grade}</b><span>{Number(x.minimum_score)}–{Number(x.maximum_score)}%</span><small>{x.remark}</small></div>)}</div>
   </>}
   {messages}
  </section>

  <section className="academic-panel">
   {heading(<ClipboardList size={19}/>,"Assessment register",periods.length+" assessment(s)")}
   {!periods.length?<div className="academic-empty"><ClipboardList size={24}/><b>No assessments yet</b><span>Create an assessment above.</span></div>:
   <div className="examination-period-list">{periods.map(p=><button type="button" key={p.id} className={"examination-period "+(activePeriod===p.id?"selected":"")} onClick={()=>{setActivePeriod(p.id);setActiveComponent("");setDraftScores({});}}><span><b>{p.title}</b><small>{p.class_name} · {p.session_name} · {p.term_name}</small></span><em className={p.status==="published"?"published":"draft"}>{p.status}</em></button>)}</div>}
  </section>

  {selectedPeriod&&<section className="academic-panel">
   {heading(<BookOpen size={19}/>,selectedPeriod.title,selectedPeriod.class_name+" · "+selectedPeriod.session_name+" · "+selectedPeriod.term_name)}
   <div className="examination-status-row"><span className={selectedPeriod.status==="published"?"published":"draft"}>{selectedPeriod.status==="published"?"Published / locked":"Draft / editable"}</span>{selectedPeriod.status==="published"&&<span><LockKeyhole size={14}/> Read-only after publication.</span>}</div>
   {selectedPeriod.status==="draft"&&<form className="examination-form" onSubmit={addComponent}>
    <label>Subject<select required value={offeringId} onChange={e=>setOfferingId(e.target.value)}><option value="">Choose class subject</option>{currentOfferings.map(x=><option key={x.id} value={x.id}>{x.subject_name}{x.subject_code?" ("+x.subject_code+")":""}</option>)}</select></label>
    <label>Component name<input required maxLength={60} value={componentName} onChange={e=>setComponentName(e.target.value)} placeholder="CA 1, CA 2, Examination"/></label>
    <label>Maximum score<input type="number" min="0.01" max="1000" step="0.01" required value={maxScore} onChange={e=>setMaxScore(e.target.value)}/></label>
    <button className="academic-submit" disabled={busy||!offeringId}><Plus size={15}/> Add component</button>
   </form>}
   {!currentComponents.length?<div className="academic-empty"><BookOpen size={24}/><b>No components</b><span>Add subject components such as CA 1, CA 2 or Examination.</span></div>:
   <div className="examination-component-list">{currentComponents.map(c=><button type="button" key={c.id} className={activeComponent===c.id?"selected":""} onClick={()=>{setActiveComponent(c.id);setDraftScores({});}}><span><b>{offerings.find(x=>x.id===c.class_subject_id)?.subject_name||"Subject"}</b><small>{c.name} · Max {Number(c.maximum_score)}</small></span><span>{scores.filter(x=>x.assessment_component_id===c.id).length}/{currentStudents.length} scores</span></button>)}</div>}
   {selectedComponent&&<div className="examination-score-editor">
    <div className="examination-score-heading"><div><h3>{offerings.find(x=>x.id===selectedComponent.class_subject_id)?.subject_name||"Subject"} — {selectedComponent.name}</h3><p>Enter scores out of {Number(selectedComponent.maximum_score)}.</p></div><span>{currentStudents.length} students</span></div>
    {!currentStudents.length?<p className="progression-hint">No active students are assigned to this class.</p>:
    <div className="examination-score-table"><div className="examination-score-header"><span>Student</span><span>Admission no.</span><span>Score</span><span>Grade</span></div>
     {currentStudents.map(s=>{const value=draftScores[s.id]??savedScores.get(s.id)??"";const percent=value!==""?Number(value)/Number(selectedComponent.maximum_score)*100:null;const band=percent===null?null:currentBands.find(x=>percent>=Number(x.minimum_score)&&percent<=Number(x.maximum_score));return <div className="examination-score-row" key={s.id}><b>{s.last_name}, {s.first_name}</b><small>{s.admission_number}</small><input aria-label={"Score for "+s.first_name} type="number" min="0" max={Number(selectedComponent.maximum_score)} step="0.01" disabled={selectedPeriod.status!=="draft"} value={value} onChange={e=>setDraftScores(old=>({...old,[s.id]:e.target.value}))} placeholder="—"/><span>{band?.grade||"—"}</span></div>;})}
    </div>}
    {selectedPeriod.status==="draft"&&<button type="button" className="academic-submit" onClick={saveScores} disabled={busy||!currentStudents.length}><Save size={15}/> Save scores</button>}
   </div>}
   {selectedPeriod.status==="draft"&&<button type="button" className="academic-submit examination-publish" onClick={publish} disabled={busy||!currentComponents.length}><ShieldCheck size={15}/> Publish and lock results</button>}
   {selectedPeriod.status==="published"&&<p className="academic-security-note"><LockKeyhole size={14}/> Published scores are locked. Corrections require a controlled revision workflow.</p>}
  </section>}
  {selectedPeriod?.status==="published"&&<PublishedResults schoolName={schoolName} periodTitle={selectedPeriod.title} className={selectedPeriod.class_name} sessionName={selectedPeriod.session_name} termName={selectedPeriod.term_name} students={reportStudents} components={currentComponents} scores={scores.filter(x=>currentComponents.some(c=>c.id===x.assessment_component_id))} offerings={currentOfferings} bands={currentBands}/>}  <p className="academic-security-note"><ShieldCheck size={14}/> School-scoped records, server-side score validation and role-based access apply. Database policies reserve score entry for assigned teachers; this screen is currently restricted to school administrators.</p>
 </div>;
}
