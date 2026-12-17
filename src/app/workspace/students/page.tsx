import "../academic-sessions/academic-sessions.css";
import { connection } from "next/server";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, GraduationCap } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { StudentsManager } from "./students-manager";
export const instant=false;
export default async function StudentsPage(){
  await connection();
 const db=await createClient();const {data:{user},error:ae}=await db.auth.getUser();if(ae||!user)redirect("/login");
 const {data:ms,error:me}=await db.from("school_memberships").select("school_id").eq("user_id",user.id).eq("status","active").limit(1);if(me)throw new Error("Unable to load your school membership.");if(!ms?.length)redirect("/onboarding");
 const sid=ms[0].school_id;
 const [school,students,classes]=await Promise.all([
  db.from("schools").select("id,name").eq("id",sid).single(),
  db.from("students").select("id,admission_number,first_name,last_name,date_of_birth,status,class_id").eq("school_id",sid).order("last_name"),
  db.from("classes").select("id,name").eq("school_id",sid).order("name")
 ]);
 if(school.error||!school.data)throw new Error("Your school workspace could not be loaded.");if(students.error||classes.error)throw new Error("Unable to load student records.");
 return <main className="academic-shell"><header className="academic-topbar"><Link href="/workspace"><ArrowLeft size={17}/> Back to workspace</Link><span><GraduationCap size={19}/> SchoolPilot NG</span></header><div className="academic-content"><p className="academic-eyebrow">SCHOOL MANAGEMENT / STUDENTS</p><h1>Student records</h1><p className="academic-intro">Register students, assign admission numbers and place them in classes.</p><div className="academic-school-tag">{school.data.name}</div><StudentsManager schoolId={sid} initialStudents={students.data||[]} classes={classes.data||[]}/><p className="academic-security-note">Student records are visible only to authorised school roles under Supabase Row Level Security.</p></div></main>;
}
