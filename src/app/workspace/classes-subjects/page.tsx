import "../academic-sessions/academic-sessions.css";
import { connection } from "next/server";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, BookOpen } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { ClassesSubjects } from "./classes-subjects";
import { TeacherAssignments } from "./teacher-assignments";

export const instant = false;

export default async function ClassesSubjectsPage() {
  await connection();
  const db = await createClient();
  const { data: { user }, error: authError } = await db.auth.getUser();
  if (authError || !user) redirect("/login");

  const { data: memberships, error: membershipError } = await db.from("school_memberships")
    .select("school_id,role").eq("user_id", user.id).eq("status", "active").limit(1);
  if (membershipError) throw new Error("Unable to load your school membership.");
  if (!memberships?.length) redirect("/onboarding");
  const schoolId = memberships[0].school_id;
  const role = memberships[0].role;
  const canManage = ["proprietor", "principal", "administrator"].includes(role);
  const canManageTeachers = [...["proprietor", "principal", "administrator"], "hr_officer"].includes(role);

  const [school, classes, subjects, sessions, levels, departments, assignments, staff, teacherAssignments] = await Promise.all([
    db.from("schools").select("id,name").eq("id", schoolId).single(),
    db.from("classes").select("id,name,level,academic_session_id,education_level_id,department_id").eq("school_id", schoolId).order("name"),
    db.from("subjects").select("id,name,code").eq("school_id", schoolId).order("name"),
    db.from("academic_sessions").select("id,name,is_current").eq("school_id", schoolId).order("starts_on", { ascending: false, nullsFirst: false }),
    db.from("education_levels").select("id,name,code,sort_order").eq("school_id", schoolId).order("sort_order").order("name"),
    db.from("academic_departments").select("id,name,code,description").eq("school_id", schoolId).order("name"),
    db.from("class_subjects").select("id,class_id,subject_id,academic_session_id").eq("school_id", schoolId).order("created_at", { ascending: false }),
    canManageTeachers ? db.from("staff").select("id,staff_number,first_name,last_name,job_title,employment_status").eq("school_id", schoolId).order("last_name") : Promise.resolve({ data: [], error: null }),
    canManageTeachers ? db.from("teacher_subject_assignments").select("id,staff_id,class_subject_id").eq("school_id", schoolId).order("created_at", { ascending: false }) : Promise.resolve({ data: [], error: null })
  ]);

  if (school.error || !school.data) throw new Error("Your school workspace could not be loaded.");
  if (classes.error || subjects.error || sessions.error || levels.error || departments.error || assignments.error)
    throw new Error("Unable to load academic setup records.");
  if (staff.error || teacherAssignments.error) throw new Error("Unable to load teacher responsibility records.");

  const classNames = new Map((classes.data || []).map(x => [x.id, x.name]));
  const subjectNames = new Map((subjects.data || []).map(x => [x.id, x.name]));
  const sessionNames = new Map((sessions.data || []).map(x => [x.id, x.name]));
  const assignmentRows = (assignments.data || []).map(x => ({
    ...x,
    class_name: classNames.get(x.class_id) || "Class",
    subject_name: subjectNames.get(x.subject_id) || "Subject",
    session_name: x.academic_session_id ? sessionNames.get(x.academic_session_id) || "Academic year" : "All years"
  }));

  const staffById = new Map((staff.data || []).map(x => [x.id, x]));
  const classSubjectById = new Map(assignmentRows.map(x => [x.id, x]));
  const teacherRows = (teacherAssignments.data || []).flatMap(x => {
    const member = staffById.get(x.staff_id);
    const offering = classSubjectById.get(x.class_subject_id);
    if (!member || !offering) return [];
    return [{
      id: x.id, staff_id: x.staff_id, class_subject_id: x.class_subject_id,
      teacher_name: `${member.first_name} ${member.last_name}`,
      staff_number: member.staff_number, job_title: member.job_title,
      class_name: offering.class_name, subject_name: offering.subject_name,
      session_name: offering.session_name
    }];
  });

  return <main className="academic-shell">
    <header className="academic-topbar"><Link href="/workspace"><ArrowLeft size={17}/> Back to workspace</Link><span><BookOpen size={19}/> SchoolPilot NG</span></header>
    <div className="academic-content">
      <p className="academic-eyebrow">SCHOOL SETUP / ACADEMICS</p>
      <h1>Departments, levels, classes &amp; subjects</h1>
      <p className="academic-intro">Configure your school structure and assign the subjects taught in each class.</p>
      <div className="academic-school-tag">{school.data.name}</div>
      <ClassesSubjects schoolId={schoolId} canManage={canManage}
        initialClasses={classes.data || []} initialSubjects={subjects.data || []}
        sessions={sessions.data || []} levels={levels.data || []}
        departments={departments.data || []} assignments={assignmentRows}/>
      {canManageTeachers && <TeacherAssignments schoolId={schoolId} canManage={canManageTeachers}
        staff={staff.data || []} classSubjects={assignmentRows} assignments={teacherRows}/>}
      <p className="academic-security-note">Records are isolated to this school. Database policies enforce access even if a browser request is altered.</p>
    </div>
  </main>;
}
