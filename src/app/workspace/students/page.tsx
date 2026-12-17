import "../academic-sessions/academic-sessions.css";
import "./students.css";
import { connection } from "next/server";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, GraduationCap } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { StudentsManager } from "./students-manager";

export const instant = false;

export default async function StudentsPage() {
  await connection();
  const db = await createClient();
  const { data: { user }, error: authError } = await db.auth.getUser();
  if (authError || !user) redirect("/login");

  const { data: memberships, error: membershipError } = await db.from("school_memberships")
    .select("school_id,role").eq("user_id", user.id).eq("status", "active").limit(1);
  if (membershipError) throw new Error("Unable to load your school membership.");
  if (!memberships?.length) redirect("/onboarding");

  const schoolId = memberships[0].school_id;
  const role = memberships[0].role;
  const canManage = ["proprietor", "principal", "administrator"].includes(role);

  const [school, students, classes] = await Promise.all([
    db.from("schools").select("id,name").eq("id", schoolId).single(),
    db.from("students").select("id,admission_number,first_name,last_name,date_of_birth,status,class_id")
      .eq("school_id", schoolId).order("last_name").order("first_name"),
    db.from("classes").select("id,name").eq("school_id", schoolId).order("name"),
  ]);

  if (school.error || !school.data) throw new Error("Your school workspace could not be loaded.");
  if (students.error || classes.error) throw new Error("Unable to load student records.");

  return <main className="academic-shell">
    <header className="academic-topbar"><Link href="/workspace"><ArrowLeft size={17}/> Back to workspace</Link><span><GraduationCap size={19}/> SchoolPilot NG</span></header>
    <div className="academic-content">
      <p className="academic-eyebrow">SCHOOL MANAGEMENT / STUDENTS</p>
      <h1>Student enrolment &amp; class allocation</h1>
      <p className="academic-intro">Register learners, track their enrolment status and manage class placement.</p>
      <div className="academic-school-tag">{school.data.name}</div>
      <StudentsManager schoolId={schoolId} canManage={canManage} initialStudents={students.data || []} classes={classes.data || []}/>
      <p className="academic-security-note">Student records are isolated to this school. Database policies enforce access even if a browser request is altered.</p>
    </div>
  </main>;
}
