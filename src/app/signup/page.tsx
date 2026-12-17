import Link from "next/link";
import { GraduationCap, ShieldCheck } from "lucide-react";
import { AuthForm } from "../auth-form";

export default function SignupPage() {
  return <main className="auth-page"><section className="auth-aside"><Link href="/" className="brand auth-brand"><span className="brand-mark"><GraduationCap size={23}/></span><span>schoolpilot<span className="brand-ng">NG</span><small>School operations, simplified</small></span></Link><div className="auth-aside-copy"><span className="auth-kicker">YOUR SCHOOL, BETTER ORGANISED</span><h1>A calmer way to run your school.</h1><p>Start with your school profile, then invite the right people and set up your academic workspace.</p><div className="auth-trust"><ShieldCheck size={17}/> Your school data belongs to your school</div></div><small className="auth-aside-foot">Independent platform for schools in Nigeria.</small></section><section className="auth-main"><div className="auth-card"><div className="auth-mobile-brand"><GraduationCap size={23}/> SchoolPilot NG</div><span className="auth-kicker">GET STARTED</span><h2>Create your account</h2><p className="auth-intro">Create your administrator account to register a school.</p><AuthForm mode="signup"/></div></section></main>;
}
