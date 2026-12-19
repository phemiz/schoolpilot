import "../academic-sessions/academic-sessions.css";
import "./staff-invitations.css";
import { connection } from "next/server";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft,Users } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { StaffManager } from "./staff-manager";
export const instant=false;
export default async function StaffPage(){
 await connection();
 const db=await createClient();
 const {data:{user},error:ae}=await db.auth.getUser();
 if(ae||!user)redirect("/login");
 const {data:ms,error:me}=await db.from("school_memberships").select("school_id,role").eq("user_id",user.id).eq("status","active").limit(1);
 if(me)throw new Error("Unable to load your school membership.");
 if(!ms?.length)redirect("/onboarding");
 const membership=ms[0];
 if(!["proprietor","principal","administrator","hr_officer"].includes(membership.role))redirect("/workspace");
 const sid=membership.school_id;
 const [school,staff,invitations]=await Promise.all([
  db.from("schools").select("id,name").eq("id",sid).single(),
  db.from("staff").select("id,staff_number,first_name,last_name,job_title,employment_status,profile_id").eq("school_id",sid).order("last_name"),
  db.from("staff_invitations").select("id,staff_id,email,expires_at,created_at,accepted_at,revoked_at").eq("school_id",sid).is("accepted_at",null).is("revoked_at",null).order("created_at",{ascending:false})
 ]);
 if(school.error||!school.data)throw new Error("Your school workspace could not be loaded.");
 if(staff.error)throw new Error("Unable to load staff records.");
 if(invitations.error)throw new Error("Unable to load staff invitations.");
 return <main className="academic-shell"><header className="academic-topbar"><Link href="/workspace"><ArrowLeft size={17}/> Back to workspace</Link><span><Users size={19}/> SchoolPilot NG</span></header><div className="academic-content"><p className="academic-eyebrow">SCHOOL MANAGEMENT / PEOPLE</p><h1>Staff & teachers</h1><p className="academic-intro">Maintain staff records and securely invite teachers to connect their own verified SchoolPilot accounts.</p><div className="academic-school-tag">{school.data.name}</div><StaffManager schoolId={sid} initialStaff={staff.data||[]} initialInvitations={invitations.data||[]}/><p className="academic-security-note">Invitation links expire after seven days and can only be accepted by a verified account using the invited email address. Send links privately; anyone holding an unused link may attempt to accept it only with that matching email.</p></div></main>;
}
