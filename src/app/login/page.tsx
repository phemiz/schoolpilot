import Link from "next/link";
import { GraduationCap, ShieldCheck } from "lucide-react";
import { AuthForm } from "../auth-form";

export default function LoginPage() {
  return <main className="auth-page"><section className="auth-aside"><Link href="/" className="brand auth-brand"><span className="brand-mark"><GraduationCap size={23}/></span><span>schoolpilot<span className="brand-ng">NG</span><small>School operations, simplified</small></span></Link><div className="auth-aside-copy"><span className="auth-kicker">ONE CONNECTED SCHOOL WORKSPACE</span><h1>Spend less time managing. More time teaching.</h1><p>Bring your school’s daily operations, people and learning workflows into one organised place.</p><div className="auth-trust"><ShieldCheck size={17}/> Built with privacy and school data protection in mind</div></div><small className="auth-aside-foot">Independent platform for schools in Nigeria.</small></section><section className="auth-main"><div className="auth-card"><div className="auth-mobile-brand"><GraduationCap size={23}/> SchoolPilot NG</div><span className="auth-kicker">WELCOME BACK</span><h2>Sign in to your workspace</h2><p className="auth-intro">Use the email address linked to your school account.</p><AuthForm mode="login"/></div></section></main>;
}
