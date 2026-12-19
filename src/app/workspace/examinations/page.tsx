import "../academic-sessions/academic-sessions.css";
import { connection } from "next/server";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, ClipboardList } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { ExaminationsManager } from "./examinations-manager";
import "./examinations.css";

export const instant = false;

export default async function ExaminationsPage() {
  await connection();
  const db = await createClient();
  const { data: { user }, error: authError } = await db.auth.getUser();
  if (authError || !user) redirect("/login");
  const { data: memberships, error: memberError } = await db.from("school_memberships")
    .select("school_id,role").eq("user_id", user.id).eq("status", "active").limit(1);
  if (memberError) throw new Error("Unable to load your school membership.");
  if (!memberships?.length) redirect("/onboarding");
  const membership = memberships[0];
  if (!["proprietor", "principal", "administrator"].includes(membership.role)) redirect("/workspace");
  const schoolId = membership.school_id;
  const [school,sessions,terms,classes,offerings,students,periods,components,scores,scales,bands] = await Promise.all([
    db.from("schools").select("id,name").eq("id",schoolId).single(),
    db.from("academic_sessions").select("id,name,is_current").eq("school_id",schoolId).order("starts_on",{ascending:false,nullsFirst:false}),
    db.from("academic_terms").select("id,name,academic_session_id,term_number").eq("school_id",schoolId).order("term_number"),
    db.from("classes").select("id,name,academic_session_id").eq("school_id",schoolId).order("name"),
    db.from("class_subjects").select("id,class_id,academic_session_id,subjects(name,code)").eq("school_id",schoolId),
    db.from("students").select("id,class_id,admission_number,first_name,last_name,status").eq("school_id",schoolId).order("last_name").limit(5000),
    db.from("assessment_periods").select("id,title,status,academic_session_id,academic_term_id,class_id,grading_scale_id,published_at").eq("school_id",schoolId).order("created_at",{ascending:false}).limit(100),
    db.from("assessment_components").select("id,assessment_period_id,class_subject_id,name,maximum_score,sort_order").eq("school_id",schoolId).order("sort_order"),
    db.from("assessment_scores").select("id,assessment_component_id,student_id,score,notes").eq("school_id",schoolId).limit(20000),
    db.from("grading_scales").select("id,name,is_default").eq("school_id",schoolId).order("name"),
    db.from("grading_scale_bands").select("id,grading_scale_id,grade,minimum_score,maximum_score,remark,sort_order").eq("school_id",schoolId).order("sort_order")
  ]);
  if (school.error || !school.data) throw new Error("Your school workspace could not be loaded.");
  if ([sessions,terms,classes,offerings,students,periods,components,scores,scales,bands].some(x=>x.error)) throw new Error("Unable to load examination records.");
  const classNames=new Map((classes.data||[]).map(x=>[x.id,x.name]));
  const sessionNames=new Map((sessions.data||[]).map(x=>[x.id,x.name]));
  const termNames=new Map((terms.data||[]).map(x=>[x.id,x.name]));
  const offeringRows=(offerings.data||[]).map(x=>{const s=Array.isArray(x.subjects)?x.subjects[0]:x.subjects;return {id:x.id,class_id:x.class_id,academic_session_id:x.academic_session_id,subject_name:s?.name||"Subject",subject_code:s?.code||null};});
  const periodRows=(periods.data||[]).map(x=>({...x,class_name:classNames.get(x.class_id)||"Class",session_name:sessionNames.get(x.academic_session_id)||"Session",term_name:termNames.get(x.academic_term_id)||"Term"}));
  return <main className="academic-shell">
    <header className="academic-topbar"><Link href="/workspace"><ArrowLeft size={17}/> Back to workspace</Link><span><ClipboardList size={19}/> SchoolPilot NG</span></header>
    <div className="academic-content">
      <p className="academic-eyebrow">ACADEMICS / ASSESSMENT &amp; RESULTS</p>
      <h1>Examinations &amp; report cards</h1>
      <p className="academic-intro">Set up term assessments, enter continuous assessment and examination scores, configure grading bands and publish locked results.</p>
      <div className="academic-school-tag">{school.data.name}</div>
      <ExaminationsManager schoolName={school.data.name} schoolId={schoolId} sessions={sessions.data||[]} terms={terms.data||[]} classes={classes.data||[]} offerings={offeringRows} students={students.data||[]} periods={periodRows} components={components.data||[]} scores={scores.data||[]} scales={scales.data||[]} bands={bands.data||[]}/>
    </div>
  </main>;
}
