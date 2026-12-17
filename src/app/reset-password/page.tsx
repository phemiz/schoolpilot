import Link from "next/link";
import { GraduationCap } from "lucide-react";
import { ResetPasswordForm } from "./reset-password-form";
export default function ResetPasswordPage(){return <main className="auth-page"><section className="auth-main"><div className="auth-card"><div className="auth-mobile-brand"><GraduationCap size={23}/> SchoolPilot NG</div><span className="auth-kicker">ACCOUNT RECOVERY</span><h2>Choose a new password</h2><p className="auth-intro">Enter a new password for your SchoolPilot account.</p><ResetPasswordForm/><p className="auth-switch"><Link href="/login">Return to sign in</Link></p></div></section></main>;}
