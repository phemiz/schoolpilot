import "../workspace/academic-sessions/academic-sessions.css";
import "../workspace/staff/staff-invitations.css";
import Link from "next/link";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { ArrowLeft,MailCheck,ShieldCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { AcceptInvitationForm } from "./accept-invitation-form";

export const instant=false;
export default async function AcceptInvitationPage({searchParams}:{searchParams:Promise<{token?:string}>}){
 await connection();
 const {token}=await searchParams;
 const safeToken=typeof token==="string"?token:"";
 const db=await createClient();
 const {data:{user},error}=await db.auth.getUser();
 if(error)redirect("/login");
 const nextPath="/accept-invitation?token="+encodeURIComponent(safeToken);
 return <main className="academic-shell"><header className="academic-topbar"><Link href="/"><ArrowLeft size={17}/> SchoolPilot NG</Link><span><MailCheck size={19}/> Teacher invitation</span></header><div className="academic-content accept-invitation-content"><p className="academic-eyebrow">SCHOOL ACCESS / TEACHER ACCOUNT</p><h1>Accept your school invitation</h1>
 {!safeToken?<section className="academic-panel teacher-empty-state"><h2>Invitation link is incomplete</h2><p>Ask your school administrator to create a new invitation link.</p></section>:
 !user?<section className="academic-panel invitation-auth-panel"><span className="academic-icon"><ShieldCheck size={20}/></span><h2>Sign in or create your account</h2><p>Use the exact email address that received this invitation. New accounts must confirm their email before acceptance.</p><div className="invitation-auth-actions"><Link className="academic-submit" href={"/login?next="+encodeURIComponent(nextPath)}>Sign in to accept</Link><Link className="academic-secondary-link" href={"/signup?next="+encodeURIComponent(nextPath)}>Create an account</Link></div></section>:
 <AcceptInvitationForm token={safeToken}/>
 }
 </div></main>;
}
