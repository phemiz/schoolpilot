import "./academic-sessions.css";
import { connection } from "next/server";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, GraduationCap } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { AcademicSessions } from "./academic-sessions";

export const instant = false;

export default async function AcademicSessionsPage() {
  await connection();
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) redirect("/login");

  const { data: memberships, error: memberError } = await supabase.from("school_memberships")
    .select("school_id,role").eq("user_id", user.id).eq("status", "active").limit(1);
  if (memberError) throw new Error("Unable to load your school membership.");
  if (!memberships?.length) redirect("/onboarding");

  const membership = memberships[0];
  const canManage = ["proprietor", "principal", "administrator"].includes(membership.role);
  const { data: school, error: schoolError } = await supabase.from("schools")
    .select("id,name").eq("id", membership.school_id).single();
  if (schoolError || !school) throw new Error("Your school workspace could not be loaded.");

  const [{ data: sessions, error: sessionsError }, { data: terms, error: termsError }] = await Promise.all([
    supabase.from("academic_sessions").select("id,name,starts_on,ends_on,is_current")
      .eq("school_id", school.id).order("starts_on", { ascending: false, nullsFirst: false }),
    supabase.from("academic_terms").select("id,academic_session_id,name,term_number,starts_on,ends_on,is_current")
      .eq("school_id", school.id).order("term_number", { ascending: true }),
  ]);
  if (sessionsError) throw new Error("Unable to load academic years.");
  if (termsError) throw new Error("Unable to load academic terms.");

  return <main className="academic-shell">
    <header className="academic-topbar"><Link href="/workspace"><ArrowLeft size={17}/> Back to workspace</Link><span><GraduationCap size={19}/> SchoolPilot NG</span></header>
    <div className="academic-content">
      <p className="academic-eyebrow">SCHOOL SETUP / ACADEMICS</p>
      <h1>Academic years &amp; terms</h1>
      <p className="academic-intro">Set up school years, organise term dates and choose the current academic period.</p>
      <div className="academic-school-tag">{school.name}</div>
      {canManage ? <AcademicSessions schoolId={school.id} initialSessions={sessions || []} initialTerms={terms || []}/> :
        <section className="academic-panel"><p className="academic-intro">You can view academic years and terms. Contact your school proprietor, principal or administrator to make changes.</p>
          {(sessions || []).map((session) => <p key={session.id}><strong>{session.name}</strong>{session.is_current ? " · Current year" : ""}</p>)}
        </section>}
    </div>
  </main>;
}
