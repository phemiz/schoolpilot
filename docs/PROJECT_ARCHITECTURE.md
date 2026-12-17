# SchoolPilot NG — Project Architecture

## Product direction
Independent, multi-tenant school management SaaS, beginning with Nigerian private schools. This is a new product and must not copy another platform's proprietary code, branding, or assets.

## Application layers
- Web: Next.js App Router, React, TypeScript.
- Mobile (planned): React Native + Expo, Android-first.
- Backend: Supabase PostgreSQL, Auth, Storage and Realtime.
- Validation: Zod at trusted server boundaries.
- Hosting target: Vercel for web; mobile distribution through Android testing/release workflows.

## Tenant model
Every school-owned record must carry a school_id. Branch-aware records may also carry branch_id. Membership and role grants are scoped to a school. A user may belong to more than one school, but access is only granted through an active membership and server-side authorization.

## Security rules
1. Enable Row Level Security on every tenant-owned table.
2. Never authorize from editable client metadata.
3. Never ship Supabase service-role credentials to the browser or mobile app.
4. Verify membership and permissions on the server for every protected operation.
5. Keep audit records for sensitive administrative actions.
6. Collect only necessary personal data; apply consent, retention and access rules to student/staff records.
7. Attendance location features must be transparent, purpose-limited and policy-controlled.
8. Classroom audio/video monitoring is excluded from the MVP. Any later recording feature requires explicit legal review, appropriate consent, strict access controls and retention limits.

## Initial modules
Foundation: authentication, school onboarding, memberships, roles, branches, classes, subjects, staff and students.
Next: attendance, timetable, academic records, parent/student access, fees and finance.
Later: mobile offline sync, transport, analytics and carefully governed AI assistance.

## Development principles
- No fake integrations. Clearly label local preview/sample data.
- Build in vertical slices with validation and tests.
- Keep secrets in local environment variables.
- No changes to unrelated repositories or existing CrestOak systems.
