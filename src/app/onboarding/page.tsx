import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { GraduationCap } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getSupabasePublicEnv } from "@/lib/supabase/env";
import { OnboardingForm } from "./onboarding-form";

export const instant = false;

function SetupFallback() {
  return <main className="auth-page onboarding-page"><section className="auth-main"><div className="auth-card onboarding-card"><Link href="/" className="onboarding-logo"><GraduationCap size={25}/> SchoolPilot NG</Link><p className="auth-intro">Loading your school setup…</p></div></section></main>;
}

async function OnboardingContent() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: memberships } = await supabase.from("school_memberships").select("school_id").eq("user_id", user.id).eq("status", "active").limit(1);
  if (memberships?.length) redirect("/workspace");
  return <main className="auth-page onboarding-page"><section className="auth-main"><div className="auth-card onboarding-card">
    <Link href="/" className="onboarding-logo"><GraduationCap size={25}/> SchoolPilot NG</Link>
    <span className="auth-kicker">SCHOOL SETUP · STEP 1 OF 1</span>
    <h2>Register your school</h2>
    <p className="auth-intro">Create your school workspace. You will become its proprietor and can invite other authorised users later.</p>
    <OnboardingForm/>
  </div></section></main>;
}

export default async function OnboardingPage() {
  await connection();
  if (!getSupabasePublicEnv()) {
    return <main className="auth-page onboarding-page"><section className="auth-main"><div className="auth-card onboarding-card">
      <Link href="/" className="onboarding-logo"><GraduationCap size={25}/> SchoolPilot NG</Link>
      <span className="auth-kicker">SUPABASE CONNECTION REQUIRED</span>
      <h2>One more setup step</h2>
      <p className="auth-intro">The school registration screen is ready. Connect the dedicated SchoolPilot NG Supabase project by adding its Project URL and Publishable key to the local <code>.env.local</code> file, then restart the development server.</p>
      <p className="auth-intro">Do not paste a secret or service-role key into this app or into chat.</p>
      <Link href="/" className="auth-back-link">Return to dashboard preview</Link>
    </div></section></main>;
  }
  return <Suspense fallback={<SetupFallback/>}><OnboardingContent/></Suspense>;
}
