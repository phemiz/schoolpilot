import Link from "next/link";
import { GraduationCap, ShieldCheck } from "lucide-react";
import { connection } from "next/server";
import { AuthForm } from "../auth-form";

export const instant=false;

export default async function SignupPage({searchParams}:{searchParams:Promise<{next?:string}>}) {
  await connection();
  const {next}=await searchParams;
  const isInvitation=typeof next==="string"&&next.startsWith("/accept-invitation");
  return <main className="auth-page"><section className="auth-aside"><Link href="/" className="brand auth-brand"><span className="brand-mark"><GraduationCap size={23}/></span><span>schoolpilot<span className="brand-ng">NG</span><small>School operations, simplified</small></span></Link><div className="auth-aside-copy"><span className="auth-kicker">{isInvitation?"JOIN YOUR SCHOOL":"YOUR SCHOOL, BETTER ORGANISED"}</span><h1>{isInvitation?"Your school workspace is waiting.":"A calmer way to run your school."}</h1><p>{isInvitation?"Create your account using the email address that received the invitation. Confirm it before accepting your teacher access.":"Start with your school profile, then invite the right people and set up your academic workspace."}</p><div className="auth-trust"><ShieldCheck size={17}/> Your school data belongs to your school</div></div><small className="auth-aside-foot">Independent platform for schools in Nigeria.</small></section><section className="auth-main"><div className="auth-card"><div className="auth-mobile-brand"><GraduationCap size={23}/> SchoolPilot NG</div><span className="auth-kicker">GET STARTED</span><h2>{isInvitation?"Create your teacher account":"Create your account"}</h2><p className="auth-intro">{isInvitation?"Use the invited email address. Email confirmation is required before you can join the school.":"Create your administrator account to register a school."}</p><AuthForm mode="signup"/></div></section></main>;
}
