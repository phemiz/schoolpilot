import "../academic-sessions/academic-sessions.css";
import { connection } from "next/server";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, BookOpen } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { ClassesSubjects } from "./classes-subjects";
export const instant = false;

export default async function ClassesSubjectsPage() {
  await connection();
  const db = await createClient();
  const { data: { user }, error: authError } = await db.auth.getUser();
  if (authError || !user) redirect("/login");

  const { data: memberships, error: membershipError } = await db.from("school_memberships")
    .select("school_id,role").eq("user_id", user.id).eq("status", "active").limit(1);
  if (membershipError) throw new Error("Unable to load your school membership.");
  if (!memberships?.length) redirect("/onboarding");
  const schoolId = memberships[0].school_id;
  const canManage = ["proprietor", "principal", "administrator"].includes(memberships[0].role);

  const [school, classes, subjects, sessions, levels, departments, assignments] = await Promise.all([
    db.from("schools").select("id,name").eq("id", schoolId).single(),
    db.from("classes").select("id,name,level,academic_session_id,education_level_id,department_id").eq("school_id", schoolId).order("name"),
    db.from("subjects").select("id,name,code").eq("school_id", schoolId).order("name"),
    db.from("academic_sessions").select("id,name,is_current").eq("school_id", schoolId).order("starts_on", {ascending:false,nullsFirst:false}),
    db.from("education_levels").select("id,name,code,sort_order").eq("school_id", schoolId).order("sort_order").order("name"),
    db.from("academic_departments").select("id,name,code,description").eq("school_id", schoolId).order("name"),
    db.from("class_subjects").select("id,class_id,subject_id,academic_session_id").eq("school_id", schoolId).order("created_at", {ascending:false})
  ]);
  if (school.error || !school.data) throw new Error("Your school workspace could not be loaded.");
  if (classes.error || subjects.error || sessions.error || levels.error || departments.error || assignments.error)
    throw new Error("Unable to load academic setup records.");

  const classNames = new Map((classes.data || []).map(x => [x.id, x.name]));
  const subjectNames = new Map((subjects.data || []).map(x => [x.id, x.name]));
  const sessionNames = new Map((sessions.data || []).map(x => [x.id, x.name]));
  const assignmentRows = (assignments.data || []).map(x => ({
    ...x, class_name: classNames.get(x.class_id) || "Class",
    subject_name: subjectNames.get(x.subject_id) || "Subject",
    session_name: x.academic_session_id ? sessionNames.get(x.academic_session_id) || "Academic year" : "All years"
  }));

  return <main className="academic-shell">
    <header className="academic-topbar"><Link href="/workspace"><ArrowLeft size={17}/> Back to workspace</Link><span><BookOpen size={19}/> SchoolPilot NG</span></header>
    <div className="academic-content">
      <p className="academic-eyebrow">SCHOOL SETUP / ACADEMICS</p>
      <h1>Departments, levels, classes &amp; subjects</h1>
      <p className="academic-intro">Configure your school structure and assign the subjects taught in each class.</p>
      <div className="academic-school-tag">{school.data.name}</div>
      <ClassesSubjects schoolId={schoolId} canManage={canManage}
        initialClasses={classes.data || []} initialSubjects={subjects.data || []}
        sessions={sessions.data || []} levels={levels.data || []}
        departments={departments.data || []} assignments={assignmentRows}/>
      <p className="academic-security-note">Records are isolated to this school. Database policies enforce access even if a browser request is altered.</p>
    </div>
  </main>;
}
