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
 const db=await createClient(); const {data:{user},error:ae}=await db.auth.getUser(); if(ae||!user) redirect("/login");
 const {data:ms,error:me}=await db.from("school_memberships").select("school_id").eq("user_id",user.id).eq("status","active").limit(1);
 if(me) throw new Error("Unable to load your school membership."); if(!ms?.length) redirect("/onboarding");
 const sid=ms[0].school_id;
 const [s,c,u,t]=await Promise.all([
  db.from("schools").select("id,name").eq("id",sid).single(),
  db.from("classes").select("id,name,level,academic_session_id").eq("school_id",sid).order("name"),
  db.from("subjects").select("id,name,code").eq("school_id",sid).order("name"),
  db.from("academic_sessions").select("id,name,is_current").eq("school_id",sid).order("starts_on",{ascending:false,nullsFirst:false})
 ]);
 if(s.error||!s.data) throw new Error("Your school workspace could not be loaded.");
 if(c.error||u.error||t.error) throw new Error("Unable to load academic setup records.");
 return <main className="academic-shell"><header className="academic-topbar"><Link href="/workspace"><ArrowLeft size={17}/> Back to workspace</Link><span><BookOpen size={19}/> SchoolPilot NG</span></header><div className="academic-content"><p className="academic-eyebrow">SCHOOL SETUP / ACADEMICS</p><h1>Classes & subjects</h1><p className="academic-intro">Set up the classes and subjects used for student enrolment, timetables and academic records.</p><div className="academic-school-tag">{s.data.name}</div><ClassesSubjects schoolId={sid} initialClasses={c.data||[]} initialSubjects={u.data||[]} sessions={t.data||[]}/><p className="academic-security-note">Records are scoped to this school. Supabase Row Level Security checks the signed-in member&apos;s permissions.</p></div></main>;
}
