import "../academic-sessions/academic-sessions.css";
import { connection } from "next/server";
import Link from "next/link";
import {redirect} from "next/navigation";
import {ArrowLeft,Building2} from "lucide-react";
import {createClient} from "@/lib/supabase/server";
import {SchoolSettings} from "./school-settings";
export const instant=false;
export default async function SettingsPage(){
  await connection();
 const db=await createClient();const {data:{user},error:ae}=await db.auth.getUser();if(ae||!user)redirect("/login");
 const {data:ms,error:me}=await db.from("school_memberships").select("school_id,role").eq("user_id",user.id).eq("status","active").limit(1);if(me)throw new Error("Unable to load your school membership.");if(!ms?.length)redirect("/onboarding");
 const sid=ms[0].school_id;const [school,branches]=await Promise.all([db.from("schools").select("id,name,slug,email,phone,country_code,timezone,status").eq("id",sid).single(),db.from("branches").select("id,name,address").eq("school_id",sid).order("name")]);
 if(school.error||!school.data)throw new Error("Your school profile could not be loaded.");if(branches.error)throw new Error("Unable to load school branches.");
 return <main className="academic-shell"><header className="academic-topbar"><Link href="/workspace"><ArrowLeft size={17}/> Back to workspace</Link><span><Building2 size={19}/> SchoolPilot NG</span></header><div className="academic-content"><p className="academic-eyebrow">SCHOOL MANAGEMENT / CONFIGURATION</p><h1>School profile & branches</h1><p className="academic-intro">Manage your school&apos;s contact information, regional settings and branch locations.</p><div className="academic-school-tag">{school.data.name}</div><SchoolSettings school={school.data} initialBranches={branches.data||[]} canEdit={["proprietor","principal"].includes(ms[0].role)} canManageBranches={["proprietor","principal","administrator"].includes(ms[0].role)}/><p className="academic-security-note">Only proprietors and principals can update the school profile. Branch management is restricted to proprietor, principal and administrator roles by database policy.</p></div></main>;
}
