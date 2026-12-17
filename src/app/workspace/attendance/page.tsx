import "../academic-sessions/academic-sessions.css";
import "./attendance.css";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { ArrowLeft, ClipboardCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { AttendanceManager } from "./attendance-manager";
export const instant = false;
function lagosDate() {
 const parts = new Intl.DateTimeFormat("en-CA",{timeZone:"Africa/Lagos",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date());
 const get=(type:string)=>parts.find(part=>part.type===type)?.value??"";
 return `${get("year")}-${get("month")}-${get("day")}`;
}
export default async function AttendancePage(){
 await connection();
 const db=await createClient();const {data:{user},error:authError}=await db.auth.getUser();if(authError||!user)redirect("/login");
 const {data:memberships,error:membershipError}=await db.from("school_memberships").select("school_id,role").eq("user_id",user.id).eq("status","active").limit(1);
 if(membershipError)throw new Error("Unable to load your school membership.");if(!memberships?.length)redirect("/onboarding");
 const membership=memberships[0],schoolId=membership.school_id,today=lagosDate();
 const canManageStaff=["proprietor","principal","administrator","hr_officer"].includes(membership.role);
 const [school,students,staff,classes,studentAttendance,staffAttendance]=await Promise.all([
  db.from("schools").select("name").eq("id",schoolId).single(),
  db.from("students").select("id,admission_number,first_name,last_name,class_id").eq("school_id",schoolId).eq("status","active").order("last_name"),
  canManageStaff?db.from("staff").select("id,staff_number,first_name,last_name,job_title").eq("school_id",schoolId).eq("employment_status","active").order("last_name"):Promise.resolve({data:[],error:null}),
  db.from("classes").select("id,name").eq("school_id",schoolId).order("name"),
  db.from("student_attendance").select("student_id,status,notes,class_id").eq("school_id",schoolId).eq("attendance_date",today),
  canManageStaff?db.from("staff_attendance").select("staff_id,status,notes,check_in_at,check_out_at").eq("school_id",schoolId).eq("attendance_date",today):Promise.resolve({data:[],error:null})
 ]);
 if(school.error||!school.data)throw new Error("Your school workspace could not be loaded.");
 if(students.error||classes.error||studentAttendance.error||staff.error||staffAttendance.error)throw new Error("Unable to load attendance registers. Check your school role and database permissions.");
 return <main className="academic-shell"><header className="academic-topbar"><Link href="/workspace"><ArrowLeft size={17}/> Back to workspace</Link><span><ClipboardCheck size={19}/> SchoolPilot NG</span></header><div className="academic-content"><p className="academic-eyebrow">SCHOOL OPERATIONS / ATTENDANCE</p><h1>Daily attendance</h1><p className="academic-intro">Record student and staff attendance, then review each day&apos;s register.</p><div className="academic-school-tag">{school.data.name}</div><AttendanceManager schoolId={schoolId} userId={user.id} today={today} students={students.data??[]} staff={staff.data??[]} classes={classes.data??[]} initialStudentAttendance={studentAttendance.data??[]} initialStaffAttendance={staffAttendance.data??[]} canManageStaff={canManageStaff}/><p className="academic-security-note">Registers are isolated by school. Teachers can mark student attendance; staff attendance is restricted to school leadership and HR. Database policies enforce these permissions.</p></div></main>;
}