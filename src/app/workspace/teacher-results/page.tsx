import "../academic-sessions/academic-sessions.css";
import "./teacher-results.css";
import { connection } from "next/server";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, ClipboardCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { TeacherScoreEntry } from "./teacher-score-entry";

export const instant = false;

export default async function TeacherResultsPage() {
  await connection();
  const db = await createClient();
  const { data: { user }, error: authError } = await db.auth.getUser();
  if (authError || !user) redirect("/login");
  const { data: memberships, error: memberError } = await db.from("school_memberships")
    .select("school_id,role").eq("user_id", user.id).eq("status", "active").limit(1);
  if (memberError) throw new Error("Unable to load your school membership.");
  if (!memberships?.length) redirect("/onboarding");
  const membership = memberships[0];
  if (membership.role !== "teacher") redirect("/workspace");
  const schoolId = membership.school_id;
  const [school, staffResult] = await Promise.all([
    db.from("schools").select("id,name").eq("id", schoolId).single(),
    db.from("staff").select("id,first_name,last_name,employment_status")
      .eq("school_id", schoolId).eq("profile_id", user.id).maybeSingle()
  ]);
  if (school.error || !school.data) throw new Error("Your school workspace could not be loaded.");
  if (staffResult.error) throw new Error("Unable to load your linked staff profile.");
  const staff = staffResult.data;
  if (!staff || staff.employment_status !== "active") {
    return <main className="academic-shell">
      <header className="academic-topbar"><Link href="/workspace"><ArrowLeft size={17}/> Back to workspace</Link><span><ClipboardCheck size={19}/> SchoolPilot NG</span></header>
      <div className="academic-content">
        <p className="academic-eyebrow">TEACHER WORKSPACE / RESULTS</p><h1>My score entry</h1>
        <section className="academic-panel teacher-empty-state"><h2>Staff profile not linked</h2><p>Your school account needs an active staff profile linked to it before assigned subjects can appear. Ask a school administrator to link your account and teaching responsibilities.</p></section>
      </div>
    </main>;
  }
  const { data: assignments, error: assignmentError } = await db.from("teacher_subject_assignments")
    .select("class_subject_id").eq("school_id", schoolId).eq("staff_id", staff.id);
  if (assignmentError) throw new Error("Unable to load your teaching assignments.");
  const offeringIds = [...new Set((assignments || []).map(x => x.class_subject_id))];
  if (!offeringIds.length) {
    return <main className="academic-shell">
      <header className="academic-topbar"><Link href="/workspace"><ArrowLeft size={17}/> Back to workspace</Link><span><ClipboardCheck size={19}/> SchoolPilot NG</span></header>
      <div className="academic-content">
        <p className="academic-eyebrow">TEACHER WORKSPACE / RESULTS</p><h1>My score entry</h1>
        <section className="academic-panel teacher-empty-state"><h2>No teaching responsibilities assigned</h2><p>Ask your school administrator or HR officer to assign you to a class and subject. Your assigned assessments will appear here.</p></section>
      </div>
    </main>;
  }
  const [offeringsResult, periodsResult] = await Promise.all([
    db.from("class_subjects").select("id,class_id,academic_session_id,subjects(name,code)")
      .eq("school_id", schoolId).in("id", offeringIds),
    db.from("assessment_periods").select("id,title,status,academic_session_id,academic_term_id,class_id,grading_scale_id")
      .eq("school_id", schoolId).eq("status", "draft").order("created_at", { ascending: false }).limit(200)
  ]);
  if (offeringsResult.error || periodsResult.error) throw new Error("Unable to load your assigned assessments.");
  const offerings = (offeringsResult.data || []).map(x => {
    const subject = Array.isArray(x.subjects) ? x.subjects[0] : x.subjects;
    return { id: x.id, class_id: x.class_id, academic_session_id: x.academic_session_id,
      subject_name: subject?.name || "Subject", subject_code: subject?.code || null };
  });
  const periods = (periodsResult.data || []).filter(x =>
    offerings.some(o => o.class_id === x.class_id &&
      (o.academic_session_id === null || o.academic_session_id === x.academic_session_id))
  );
  const periodIds = periods.map(x => x.id);
  const relevantOfferingIds = offerings.filter(o => periods.some(p => p.class_id === o.class_id &&
    (o.academic_session_id === null || o.academic_session_id === p.academic_session_id))).map(o => o.id);
  const [componentsResult, classesResult, sessionsResult, termsResult] = await Promise.all([
    periodIds.length && relevantOfferingIds.length
      ? db.from("assessment_components").select("id,assessment_period_id,class_subject_id,name,maximum_score,sort_order")
          .eq("school_id", schoolId).in("assessment_period_id", periodIds).in("class_subject_id", relevantOfferingIds).order("sort_order")
      : Promise.resolve({ data: [], error: null }),
    db.from("classes").select("id,name").eq("school_id", schoolId),
    db.from("academic_sessions").select("id,name").eq("school_id", schoolId),
    db.from("academic_terms").select("id,name").eq("school_id", schoolId)
  ]);
  if (componentsResult.error || classesResult.error || sessionsResult.error || termsResult.error)
    throw new Error("Unable to load assessment details.");
  const components = componentsResult.data || [];
  const classNames = new Map((classesResult.data || []).map(x => [x.id, x.name]));
  const sessionNames = new Map((sessionsResult.data || []).map(x => [x.id, x.name]));
  const termNames = new Map((termsResult.data || []).map(x => [x.id, x.name]));
  const periodRows = periods.map(p => ({ ...p, class_name: classNames.get(p.class_id) || "Class",
    session_name: sessionNames.get(p.academic_session_id) || "Session",
    term_name: termNames.get(p.academic_term_id) || "Term" }));
  const classIds = [...new Set(periodRows.map(x => x.class_id))];
  const componentIds = components.map(x => x.id);
  const [studentsResult, scoresResult] = await Promise.all([
    classIds.length ? db.from("students").select("id,class_id,admission_number,first_name,last_name,status")
      .eq("school_id", schoolId).eq("status", "active").in("class_id", classIds).order("last_name").limit(5000)
      : Promise.resolve({ data: [], error: null }),
    componentIds.length ? db.from("assessment_scores").select("id,assessment_component_id,student_id,score,notes")
      .eq("school_id", schoolId).in("assessment_component_id", componentIds).limit(20000)
      : Promise.resolve({ data: [], error: null })
  ]);
  if (studentsResult.error || scoresResult.error) throw new Error("Unable to load students or saved scores.");
  return <main className="academic-shell">
    <header className="academic-topbar"><Link href="/workspace"><ArrowLeft size={17}/> Back to workspace</Link><span><ClipboardCheck size={19}/> SchoolPilot NG</span></header>
    <div className="academic-content">
      <p className="academic-eyebrow">TEACHER WORKSPACE / RESULTS</p><h1>My score entry</h1>
      <p className="academic-intro">Enter and save scores only for the class subjects assigned to you. Published assessments are not available for editing.</p>
      <div className="academic-school-tag">{school.data.name} · {staff.first_name} {staff.last_name}</div>
      {!periodRows.length ? <section className="academic-panel teacher-empty-state"><h2>No draft assessments available</h2><p>Your assigned class subjects do not currently have any draft assessments. Contact the school administrator if you expect an assessment to be available.</p></section> :
        <TeacherScoreEntry schoolId={schoolId} periods={periodRows} components={components}
          offerings={offerings.filter(x => relevantOfferingIds.includes(x.id))}
          students={studentsResult.data || []} scores={scoresResult.data || []}/>
      }
    </div>
  </main>;
}
