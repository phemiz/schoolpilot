"use client";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { BookOpen, Plus, Trash2, Layers, Building2, Link2, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type Cl = {id:string;name:string;level:string|null;academic_session_id:string|null;education_level_id:string|null;department_id:string|null};
type Su = {id:string;name:string;code:string|null};
type Se = {id:string;name:string;is_current:boolean};
type Lv = {id:string;name:string;code:string|null;sort_order:number};
type Dp = {id:string;name:string;code:string|null;description:string|null};
type As = {id:string;class_id:string;subject_id:string;academic_session_id:string|null;class_name:string;subject_name:string;session_name:string};

export function ClassesSubjects({schoolId,canManage,initialClasses,initialSubjects,sessions,levels,departments,assignments}:{schoolId:string;canManage:boolean;initialClasses:Cl[];initialSubjects:Su[];sessions:Se[];levels:Lv[];departments:Dp[];assignments:As[]}) {
 const router=useRouter();
 const [className,setClassName]=useState(""); const [legacyLevel,setLegacyLevel]=useState("");
 const [levelId,setLevelId]=useState(""); const [departmentId,setDepartmentId]=useState("");
 const [classSession,setClassSession]=useState(sessions.find(x=>x.is_current)?.id||"");
 const [subjectName,setSubjectName]=useState(""); const [subjectCode,setSubjectCode]=useState("");
 const [newLevel,setNewLevel]=useState(""); const [levelCode,setLevelCode]=useState(""); const [levelOrder,setLevelOrder]=useState("0");
 const [newDepartment,setNewDepartment]=useState(""); const [departmentCode,setDepartmentCode]=useState("");
 const [assignClass,setAssignClass]=useState(""); const [assignSubject,setAssignSubject]=useState(""); const [assignSession,setAssignSession]=useState(sessions.find(x=>x.is_current)?.id||"");
 const [busy,setBusy]=useState(false); const [error,setError]=useState(""); const [success,setSuccess]=useState("");
 const clearMessages=()=>{setError("");setSuccess("");};
 async function save(e:FormEvent<HTMLFormElement>,table:"classes"|"subjects"|"education_levels"|"academic_departments"|"class_subjects"){
  e.preventDefault(); if(!canManage)return; setBusy(true);clearMessages();
  try{
   const db=createClient(); let payload:Record<string,unknown>;
   if(table==="classes") payload={school_id:schoolId,name:className.trim(),level:legacyLevel.trim()||null,education_level_id:levelId||null,department_id:departmentId||null,academic_session_id:classSession||null};
   else if(table==="subjects") payload={school_id:schoolId,name:subjectName.trim(),code:subjectCode.trim()||null};
   else if(table==="education_levels") payload={school_id:schoolId,name:newLevel.trim(),code:levelCode.trim()||null,sort_order:Number(levelOrder)};
   else if(table==="academic_departments") payload={school_id:schoolId,name:newDepartment.trim(),code:departmentCode.trim()||null};
   else payload={school_id:schoolId,class_id:assignClass,subject_id:assignSubject,academic_session_id:assignSession||null};
   const {error}=await db.from(table).insert(payload as never); if(error)throw error;
   if(table==="classes"){setClassName("");setLegacyLevel("");setLevelId("");setDepartmentId("");setSuccess("Class created.");}
   if(table==="subjects"){setSubjectName("");setSubjectCode("");setSuccess("Subject created.");}
   if(table==="education_levels"){setNewLevel("");setLevelCode("");setLevelOrder("0");setSuccess("Education level added.");}
   if(table==="academic_departments"){setNewDepartment("");setDepartmentCode("");setSuccess("Department added.");}
   if(table==="class_subjects"){setAssignClass("");setAssignSubject("");setSuccess("Subject assigned to class.");}
   router.refresh();
  }catch(x){setError(x instanceof Error?x.message:"Could not save this record.");}
  finally{setBusy(false);}
 }
 async function remove(table:"classes"|"subjects"|"education_levels"|"academic_departments"|"class_subjects",id:string,name:string){
  if(!canManage)return; if(!window.confirm(`Delete "${name}"? If this record is in use, the database will prevent deletion.`))return;
  clearMessages();try{const db=createClient();const {error}=await db.from(table).delete().eq("id",id).eq("school_id",schoolId);if(error)throw error;setSuccess("Record deleted.");router.refresh();}
  catch(x){setError(x instanceof Error?x.message:"Could not delete this record.");}
 }
 const selectedAssignClass=initialClasses.find(x=>x.id===assignClass);
 const heading=(icon:React.ReactNode,title:string,description:string)=><div className="academic-panel-heading"><span className="academic-icon">{icon}</span><div><h2>{title}</h2><p>{description}</p></div></div>;
 const messages=<>{error&&<p className="academic-error" role="alert">{error}</p>}{success&&<p className="academic-success" role="status">{success}</p>}</>;
 const submit=(label:string)=><button className="academic-submit" disabled={busy}><Plus size={15}/>{busy?"Saving…":label}</button>;
 return <div className="academic-layout">
  {!canManage&&<section className="academic-panel"><p className="academic-intro">You have read-only access to the academic structure. Contact your proprietor, principal or administrator to make changes.</p></section>}
  <div className="academic-page-grid">
   <section className="academic-panel">
    {heading(<Building2 size={19}/>,"Departments",`${departments.length} registered · Optional school divisions`)}
    {canManage&&<form className="academic-form" onSubmit={e=>save(e,"academic_departments")}>
     <label>Department name<input required minLength={2} maxLength={100} value={newDepartment} onChange={e=>setNewDepartment(e.target.value)} placeholder="e.g. Sciences"/></label>
     <label style={{marginTop:12}}>Department code (optional)<input maxLength={20} value={departmentCode} onChange={e=>setDepartmentCode(e.target.value)} placeholder="e.g. SCI"/></label>{submit("Add department")}
    </form>}
    <div className="academic-session-list" style={{marginTop:16}}>{departments.length?departments.map(x=><article className="academic-session-row" key={x.id}><div><b>{x.name}</b><small>{x.code||"No code"}</small></div>{canManage&&<button type="button" className="academic-delete" onClick={()=>remove("academic_departments",x.id,x.name)} title="Delete department"><Trash2 size={15}/></button>}</article>):<div className="academic-empty"><Building2 size={24}/><b>No departments yet</b><span>Add divisions such as Sciences, Arts or Commercial.</span></div>}</div>
   </section>
   <section className="academic-panel">
    {heading(<Layers size={19}/>,"Education levels",`${levels.length} registered · School-configurable`)}
    {canManage&&<form className="academic-form" onSubmit={e=>save(e,"education_levels")}>
     <label>Level name<input required minLength={2} maxLength={100} value={newLevel} onChange={e=>setNewLevel(e.target.value)} placeholder="e.g. Junior Secondary"/></label>
     <div className="academic-date-grid"><label>Code (optional)<input maxLength={20} value={levelCode} onChange={e=>setLevelCode(e.target.value)} placeholder="e.g. JSS"/></label><label>Display order<input type="number" min="0" max="999" value={levelOrder} onChange={e=>setLevelOrder(e.target.value)}/></label></div>{submit("Add level")}
    </form>}
    <div className="academic-session-list" style={{marginTop:16}}>{levels.length?levels.map(x=><article className="academic-session-row" key={x.id}><div><b>{x.name}</b><small>{x.code||"No code"} · Order {x.sort_order}</small></div>{canManage&&<button type="button" className="academic-delete" onClick={()=>remove("education_levels",x.id,x.name)} title="Delete level"><Trash2 size={15}/></button>}</article>):<div className="academic-empty"><Layers size={24}/><b>No education levels yet</b><span>Create levels that match your school&apos;s structure.</span></div>}</div>
   </section>
  </div>
  <div className="academic-page-grid">
   <section className="academic-panel">
    {heading(<Plus size={19}/>,"Create a class","Assign an education level, department and academic year.")}
    {canManage&&<form className="academic-form" onSubmit={e=>save(e,"classes")}>
     <label>Class name<input required minLength={2} maxLength={80} value={className} onChange={e=>setClassName(e.target.value)} placeholder="e.g. JSS 1A"/></label>
     <label style={{marginTop:12}}>Education level<select value={levelId} onChange={e=>setLevelId(e.target.value)}><option value="">Not specified</option>{levels.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
     <label style={{marginTop:12}}>Department (optional)<select value={departmentId} onChange={e=>setDepartmentId(e.target.value)}><option value="">No department</option>{departments.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
     <label style={{marginTop:12}}>Academic year<select value={classSession} onChange={e=>setClassSession(e.target.value)}><option value="">Not assigned</option>{sessions.map(x=><option key={x.id} value={x.id}>{x.name}{x.is_current?" (Current)":""}</option>)}</select></label>
     <label style={{marginTop:12}}>Additional level description (optional)<input maxLength={60} value={legacyLevel} onChange={e=>setLegacyLevel(e.target.value)} placeholder="e.g. Science stream"/></label>{submit("Create class")}
    </form>}
    <div className="academic-session-list" style={{marginTop:16}}>{initialClasses.length?initialClasses.map(x=><article className="academic-session-row" key={x.id}><div><b>{x.name}</b><small>{levels.find(l=>l.id===x.education_level_id)?.name||x.level||"Level not specified"}{x.department_id?" · "+(departments.find(dp=>dp.id===x.department_id)?.name||"Department"):""}{x.academic_session_id?" · "+(sessions.find(s=>s.id===x.academic_session_id)?.name||"Academic year"):""}</small></div>{canManage&&<button type="button" className="academic-delete" onClick={()=>remove("classes",x.id,x.name)} title="Delete class"><Trash2 size={15}/></button>}</article>):<div className="academic-empty"><BookOpen size={24}/><b>No classes yet</b><span>Create classes for your school.</span></div>}</div>
   </section>
   <section className="academic-panel">
    {heading(<BookOpen size={19}/>,"Subjects",`${initialSubjects.length} registered · Reusable across classes`)}
    {canManage&&<form className="academic-form" onSubmit={e=>save(e,"subjects")}>
     <label>Subject name<input required minLength={2} maxLength={100} value={subjectName} onChange={e=>setSubjectName(e.target.value)} placeholder="e.g. Mathematics"/></label>
     <label style={{marginTop:12}}>Subject code (optional)<input maxLength={30} value={subjectCode} onChange={e=>setSubjectCode(e.target.value)} placeholder="e.g. MTH 101"/></label>{submit("Add subject")}
    </form>}
    <div className="academic-session-list" style={{marginTop:16}}>{initialSubjects.length?initialSubjects.map(x=><article className="academic-session-row" key={x.id}><div><b>{x.name}</b><small>{x.code||"No subject code"}</small></div>{canManage&&<button type="button" className="academic-delete" onClick={()=>remove("subjects",x.id,x.name)} title="Delete subject"><Trash2 size={15}/></button>}</article>):<div className="academic-empty"><BookOpen size={24}/><b>No subjects yet</b><span>Register subjects offered by your school.</span></div>}</div>
   </section>
  </div>
  <section className="academic-panel">
   {heading(<Link2 size={19}/>,"Assign subjects to classes", "Select which subjects are taught in each class and academic year.")}
   {canManage&&<form className="academic-term-form" onSubmit={e=>save(e,"class_subjects")}>
    <label className="academic-form">Class<select required value={assignClass} onChange={e=>{const id=e.target.value;setAssignClass(id);const selected=initialClasses.find(x=>x.id===id);setAssignSession(selected?.academic_session_id||sessions.find(x=>x.is_current)?.id||"");}}><option value="">Choose class</option>{initialClasses.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
    <label className="academic-form">Subject<select required value={assignSubject} onChange={e=>setAssignSubject(e.target.value)}><option value="">Choose subject</option>{initialSubjects.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
    <label className="academic-form">Academic year<select value={assignSession} disabled={!!selectedAssignClass?.academic_session_id} onChange={e=>setAssignSession(e.target.value)}><option value="">All years / not specified</option>{sessions.map(x=><option key={x.id} value={x.id}>{x.name}{x.is_current?" (Current)":""}</option>)}</select></label>
    {submit("Assign subject")}
   </form>}
   <div className="academic-session-list" style={{marginTop:18}}>{assignments.length?assignments.map(x=><article className="academic-session-row" key={x.id}><div><b>{x.class_name} — {x.subject_name}</b><small>{x.session_name}</small></div>{canManage&&<button type="button" className="academic-delete" onClick={()=>remove("class_subjects",x.id,`${x.class_name} — ${x.subject_name}`)} title="Remove assignment"><X size={15}/></button>}</article>):<div className="academic-empty"><Link2 size={24}/><b>No subject assignments yet</b><span>Assignments will appear here after you add them.</span></div>}</div>
  </section>
  {messages}
 </div>;
}
