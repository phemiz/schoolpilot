import "../academic-sessions/academic-sessions.css";
import { connection } from "next/server";
import Link from "next/link";
import {redirect} from "next/navigation";
import {ArrowLeft,Users} from "lucide-react";
import {createClient} from "@/lib/supabase/server";
import {StaffManager} from "./staff-manager";
export const instant=false;
export default async function StaffPage(){
  await connection();
 const db=await createClient();const {data:{user},error:ae}=await db.auth.getUser();if(ae||!user)redirect("/login");
 const {data:ms,error:me}=await db.from("school_memberships").select("school_id").eq("user_id",user.id).eq("status","active").limit(1);if(me)throw new Error("Unable to load your school membership.");if(!ms?.length)redirect("/onboarding");
 const sid=ms[0].school_id;const [school,staff]=await Promise.all([db.from("schools").select("id,name").eq("id",sid).single(),db.from("staff").select("id,staff_number,first_name,last_name,job_title,employment_status").eq("school_id",sid).order("last_name")]);
 if(school.error||!school.data)throw new Error("Your school workspace could not be loaded.");if(staff.error)throw new Error("Unable to load staff records.");
 return <main className="academic-shell"><header className="academic-topbar"><Link href="/workspace"><ArrowLeft size={17}/> Back to workspace</Link><span><Users size={19}/> SchoolPilot NG</span></header><div className="academic-content"><p className="academic-eyebrow">SCHOOL MANAGEMENT / PEOPLE</p><h1>Staff & teachers</h1><p className="academic-intro">Maintain staff records, staff numbers, job titles and employment status.</p><div className="academic-school-tag">{school.data.name}</div><StaffManager schoolId={sid} initialStaff={staff.data||[]}/><p className="academic-security-note">Staff records are restricted by school membership and the database&apos;s role-based policies.</p></div></main>;
}
