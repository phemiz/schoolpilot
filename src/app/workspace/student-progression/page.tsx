import "../academic-sessions/academic-sessions.css";
import { connection } from "next/server";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, GraduationCap } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { StudentProgressionManager } from "./student-progression-manager";
import "./student-progression.css";

export const instant = false;

export default async function StudentProgressionPage() {
  await connection();
  const db = await createClient();
  const { data: { user }, error: authError } = await db.auth.getUser();
  if (authError || !user) redirect("/login");
  const { data: memberships, error: memberError } = await db.from("school_memberships")
    .select("school_id,role").eq("user_id",user.id).eq("status","active").limit(1);
  if(memberError) throw new Error("Unable to load your school membership.");
  if(!memberships?.length) redirect("/onboarding");
  const membership=memberships[0];
  if(!["proprietor","principal","administrator"].includes(membership.role)) redirect("/workspace/students");

  const [school,sessions,classes,students,directory,history]=await Promise.all([
    db.from("schools").select("id,name").eq("id",membership.school_id).single(),
    db.from("academic_sessions").select("id,name,starts_on,ends_on,is_current").eq("school_id",membership.school_id).order("starts_on",{ascending:false,nullsFirst:false}),
    db.from("classes").select("id,name,academic_session_id").eq("school_id",membership.school_id).order("name"),
    db.from("students").select("id,admission_number,first_name,last_name,class_id,status").eq("school_id",membership.school_id).eq("status","active").not("class_id","is",null).order("last_name").limit(5000),
    db.from("students").select("id,admission_number,first_name,last_name").eq("school_id",membership.school_id).order("last_name").limit(10000),
    db.from("student_progression_history").select("id,student_id,source_session_id,target_session_id,source_class_id,target_class_id,outcome,notes,created_at").eq("school_id",membership.school_id).order("created_at",{ascending:false}).limit(100),
  ]);
  if(school.error||!school.data) throw new Error("Your school workspace could not be loaded.");
  if(sessions.error||classes.error||students.error||directory.error||history.error) throw new Error("Unable to load student progression records.");
  return <main className="academic-shell">
    <header className="academic-topbar"><Link href="/workspace"><ArrowLeft size={17}/> Back to workspace</Link><span><GraduationCap size={19}/> SchoolPilot NG</span></header>
    <div className="academic-content">
      <p className="academic-eyebrow">SCHOOL MANAGEMENT / STUDENT PROGRESSION</p>
      <h1>Student promotion &amp; graduation</h1>
      <p className="academic-intro">Promote students, record repeaters and graduate final-year learners with a complete decision history.</p>
      <div className="academic-school-tag">{school.data.name}</div>
      <StudentProgressionManager schoolId={school.data.id} sessions={sessions.data||[]} classes={classes.data||[]} students={students.data||[]} directory={directory.data||[]} history={history.data||[]}/>
    </div>
  </main>;
}
