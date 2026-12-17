export type SchoolRole =
  | "proprietor"
  | "principal"
  | "administrator"
  | "bursar"
  | "teacher"
  | "parent"
  | "student"
  | "hr_officer";

export type MembershipStatus = "invited" | "active" | "suspended";

export interface SchoolSummary {
  id: string;
  name: string;
  slug: string;
  status: "trial" | "active" | "suspended";
}

export interface SchoolMembership {
  id: string;
  school_id: string;
  user_id: string;
  role: SchoolRole;
  status: MembershipStatus;
}
