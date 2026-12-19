import "../../academic-sessions/academic-sessions.css";
import "../students.css";
import "./profile.css";
import { connection } from "next/server";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, FileText, GraduationCap, Phone, UserRound } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { GuardianManager } from "./guardian-manager";
import { StudentDocuments } from "./student-documents";

export const instant = false;

export default async function StudentProfilePage({ params }: { params: Promise<{ studentId: string }> }) {
  await connection();
  const { studentId } = await params;
  const db = await createClient();
  const { data: { user }, error: authError } = await db.auth.getUser();
  if (authError || !user) redirect("/login");

  const { data: memberships, error: membershipError } = await db.from("school_memberships")
    .select("school_id,role").eq("user_id", user.id).eq("status", "active").limit(1);
  if (membershipError) throw new Error("Unable to load your school membership.");
  if (!memberships?.length) redirect("/onboarding");
  const { school_id: schoolId, role } = memberships[0];
  const canManage = ["proprietor", "principal", "administrator"].includes(role);
  if (!canManage) redirect("/workspace/students");

  const [school, student, classes, contacts, documents] = await Promise.all([
    db.from("schools").select("id,name").eq("id", schoolId).single(),
    db.from("students").select("id,admission_number,first_name,last_name,date_of_birth,status,class_id,branch_id,created_at")
      .eq("id", studentId).eq("school_id", schoolId).maybeSingle(),
    db.from("classes").select("id,name").eq("school_id", schoolId),
    db.from("student_guardians").select("id,full_name,relationship,phone,email,is_primary,is_emergency_contact,is_pickup_authorized")
      .eq("school_id", schoolId).eq("student_id", studentId).order("created_at"),
    db.from("student_documents").select("id,category,original_name,storage_path,mime_type,file_size,notes,created_at")
      .eq("school_id", schoolId).eq("student_id", studentId).order("created_at",{ascending:false}),
  ]);
  if (school.error || !school.data) throw new Error("Your school workspace could not be loaded.");
  if (student.error) throw new Error("Unable to load this student profile.");
  if (!student.data) notFound();
  const studentRecord = student.data;
  if (contacts.error) throw new Error("Unable to load guardian contacts.");
  if (documents.error) throw new Error("Unable to load student documents.");
  const className = classes.data?.find(item => item.id === studentRecord.class_id)?.name || "Not assigned";
  return <main className="academic-shell">
    <header className="academic-topbar"><Link href="/workspace/students"><ArrowLeft size={17}/> Back to students</Link><span><GraduationCap size={19}/> SchoolPilot NG</span></header>
    <div className="academic-content">
      <p className="academic-eyebrow">SCHOOL MANAGEMENT / STUDENT PROFILE</p>
      <h1>{studentRecord.last_name}, {studentRecord.first_name}</h1>
      <p className="academic-intro">Student details, authorised contacts and admission documents.</p>
      <div className="academic-school-tag">{school.data.name}</div>
      <section className="academic-panel student-profile-panel">
        <div className="academic-panel-heading"><span className="academic-icon"><UserRound size={19}/></span><div><h2>Student information</h2><p>Enrolment record and class placement.</p></div></div>
        <div className="student-profile-grid">
          <div><span>Admission number</span><b>{studentRecord.admission_number}</b></div>
          <div><span>Class</span><b>{className}</b></div>
          <div><span>Date of birth</span><b>{studentRecord.date_of_birth || "Not provided"}</b></div>
          <div><span>Enrolment status</span><b>{studentRecord.status}</b></div>
          <div><span>Student since</span><b>{new Date(studentRecord.created_at).toLocaleDateString("en-NG")}</b></div>
        </div>
      </section>
      <section className="academic-panel student-profile-panel">
        <div className="academic-panel-heading"><span className="academic-icon"><Phone size={19}/></span><div><h2>Parent & guardian contacts</h2><p>Emergency contact and pick-up permissions.</p></div></div>
        <GuardianManager schoolId={schoolId} studentId={studentId} initialContacts={contacts.data || []}/>
      </section>
      <section className="academic-panel student-profile-panel">
        <div className="academic-panel-heading"><span className="academic-icon"><FileText size={19}/></span><div><h2>Admission documents</h2><p>Securely store and retrieve this student&apos;s records.</p></div></div>
        <StudentDocuments schoolId={schoolId} studentId={studentId} initialDocuments={documents.data || []}/>
      </section>
      <p className="academic-security-note">Student documents and contact details are private and restricted to proprietor, principal and administrator roles by database row-level security.</p>
    </div>
  </main>;
}
