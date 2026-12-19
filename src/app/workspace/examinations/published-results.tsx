"use client";

import { useMemo, useState } from "react";
import { Printer, FileText } from "lucide-react";

type Student = { id:string; admission_number:string; first_name:string; last_name:string };
type Component = { id:string; assessment_period_id:string; class_subject_id:string; name:string; maximum_score:number };
type Score = { id:string; assessment_component_id:string; student_id:string; score:number };
type Offering = { id:string; subject_name:string; subject_code:string|null };
type Band = { id:string; grading_scale_id:string; grade:string; minimum_score:number; maximum_score:number; remark:string; sort_order:number };
type SubjectResult = { offering:Offering; score:number; maximum:number; percent:number; grade:string; remark:string; complete:boolean };
type StudentResult = { student:Student; subjects:SubjectResult[]; total:number; maximum:number; percent:number; grade:string; complete:boolean; position:number|null };

function rounded(value:number){ return Math.round((value + Number.EPSILON) * 100) / 100; }
function gradeFor(percent:number,bands:Band[]){ return bands.find(b=>percent>=Number(b.minimum_score)&&percent<=Number(b.maximum_score)); }

export function PublishedResults({schoolName,periodTitle,className,sessionName,termName,students,components,scores,offerings,bands}:{
 schoolName:string;periodTitle:string;className:string;sessionName:string;termName:string;
 students:Student[];components:Component[];scores:Score[];offerings:Offering[];bands:Band[];
}) {
 const [studentId,setStudentId]=useState(students[0]?.id||"");
 const subjects=useMemo(()=>{
   const offeringMap=new Map(offerings.map(x=>[x.id,x]));
   const grouped=new Map<string,Component[]>();
   components.forEach(c=>grouped.set(c.class_subject_id,[...(grouped.get(c.class_subject_id)||[]),c]));
   return [...grouped.entries()].map(([id,items])=>({id,items,offering:offeringMap.get(id)||{id,subject_name:"Subject",subject_code:null}})).sort((a,b)=>a.offering.subject_name.localeCompare(b.offering.subject_name));
 },[components,offerings]);
 const results=useMemo<StudentResult[]>(()=>{
   const scoreMap=new Map(scores.map(x=>[x.assessment_component_id+":"+x.student_id,Number(x.score)]));
   const raw=students.map(student=>{
     const subjectResults:SubjectResult[]=subjects.map(subject=>{
       const maximum=subject.items.reduce((sum,c)=>sum+Number(c.maximum_score),0);
       const entered=subject.items.filter(c=>scoreMap.has(c.id+":"+student.id));
       const score=entered.reduce((sum,c)=>sum+(scoreMap.get(c.id+":"+student.id)||0),0);
       const complete=entered.length===subject.items.length&&subject.items.length>0;
       const percent=complete&&maximum>0?rounded(score/maximum*100):0;
       const band=complete?gradeFor(percent,bands):undefined;
       return {offering:subject.offering,score:rounded(score),maximum:rounded(maximum),percent,grade:band?.grade||"—",remark:band?.remark||(complete?"No grade band configured":"Incomplete"),complete};
     });
     const total=rounded(subjectResults.reduce((sum,s)=>sum+s.score,0));
     const maximum=rounded(subjectResults.reduce((sum,s)=>sum+s.maximum,0));
     const complete=subjectResults.length>0&&subjectResults.every(s=>s.complete);
     const percent=complete&&maximum>0?rounded(total/maximum*100):0;
     const band=complete?gradeFor(percent,bands):undefined;
     return {student,subjects:subjectResults,total,maximum,percent,grade:band?.grade||"—",complete,position:null as number|null};
   });
   const ranked=raw.filter(x=>x.complete).sort((a,b)=>b.percent-a.percent||a.student.last_name.localeCompare(b.student.last_name)||a.student.first_name.localeCompare(b.student.first_name));
   let previous:number|null=null,position=0;
   ranked.forEach((row,index)=>{if(previous===null||row.percent!==previous)position=index+1;row.position=position;previous=row.percent;});
   return raw.sort((a,b)=>a.student.last_name.localeCompare(b.student.last_name)||a.student.first_name.localeCompare(b.student.first_name));
 },[students,subjects,scores,bands]);
 const selected=results.find(x=>x.student.id===studentId)||results[0]||null;
 const completeCount=results.filter(x=>x.complete).length;
 const positionLabel=(position:number|null)=>position===null?"Pending":position+(position===1?"st":position===2?"nd":position===3?"rd":"th");
 return <section className="academic-panel published-results-panel">
   <div className="academic-panel-heading"><span className="academic-icon"><FileText size={19}/></span><div><h2>Consolidated results &amp; report cards</h2><p>Calculated from published component scores. Totals are not manually entered.</p></div></div>
   {!students.length||!components.length?<div className="academic-empty"><FileText size={24}/><b>No report data available</b><span>This class currently has no students or subject components attached to this assessment.</span></div>:<>
     <div className="results-summary-strip"><span><b>{results.length}</b> students</span><span><b>{completeCount}</b> complete results</span><span><b>{results.length-completeCount}</b> pending results</span></div>
     <div className="results-table-wrap"><table className="results-summary-table"><thead><tr><th>Student</th>{subjects.map(s=><th key={s.id}>{s.offering.subject_name}</th>)}<th>Total</th><th>Overall</th><th>Grade</th><th>Position</th></tr></thead>
       <tbody>{results.map(row=><tr key={row.student.id}><td><b>{row.student.last_name}, {row.student.first_name}</b><small>{row.student.admission_number}</small></td>{row.subjects.map((s,i)=><td key={i}>{s.complete?<><b>{s.score}/{s.maximum}</b><small>{s.grade} · {s.percent}%</small></>:"Pending"}</td>)}<td>{row.complete?<b>{row.total}/{row.maximum}</b>:"Pending"}</td><td>{row.complete?row.percent+"%":"Pending"}</td><td>{row.grade}</td><td>{positionLabel(row.position)}</td></tr>)}</tbody>
     </table></div>
     <div className="report-card-controls"><label>Individual report card<select value={selected?.student.id||""} onChange={e=>setStudentId(e.target.value)}>{results.map(row=><option key={row.student.id} value={row.student.id}>{row.student.last_name}, {row.student.first_name} ({row.student.admission_number})</option>)}</select></label><button type="button" className="academic-submit" onClick={()=>window.print()}><Printer size={16}/> Print / Save as PDF</button></div>
     {selected&&<article className="examination-print-card">
       <header className="report-card-header"><div><p className="report-card-kicker">STUDENT ACADEMIC REPORT</p><h2>{schoolName}</h2><p>{periodTitle}</p></div><div className="report-card-session">{sessionName}<br/>{termName}</div></header>
       <div className="report-card-student"><div><small>Student name</small><b>{selected.student.last_name}, {selected.student.first_name}</b></div><div><small>Admission number</small><b>{selected.student.admission_number}</b></div><div><small>Class</small><b>{className}</b></div></div>
       <h3>Subject performance</h3>
       <table className="report-card-table"><thead><tr><th>Subject</th><th>Score</th><th>Percentage</th><th>Grade</th><th>Remark</th></tr></thead><tbody>{selected.subjects.map((s,i)=><tr key={i}><td>{s.offering.subject_name}</td><td>{s.complete?s.score+" / "+s.maximum:"Pending"}</td><td>{s.complete?s.percent+"%":"—"}</td><td>{s.grade}</td><td>{s.remark}</td></tr>)}</tbody></table>
       <div className="report-card-overall"><div><small>Overall total</small><b>{selected.complete?selected.total+" / "+selected.maximum:"Pending"}</b></div><div><small>Overall percentage</small><b>{selected.complete?selected.percent+"%":"Pending"}</b></div><div><small>Overall grade</small><b>{selected.grade}</b></div><div><small>Class position</small><b>{positionLabel(selected.position)}</b></div></div>
       {!selected.complete&&<p className="report-card-pending">This report is incomplete. One or more subject components have no recorded score. Class position is assigned only when all components have scores.</p>}
       <footer className="report-card-footer"><span>Class teacher: ____________________</span><span>Principal: ____________________</span><span>Date: ____________________</span></footer>
       <p className="report-card-note">Generated from published assessment records. Grading follows the school&apos;s configured scale.</p>
     </article>}
   </>}
 </section>;
}
