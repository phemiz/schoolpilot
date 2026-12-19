# Development Log

## 2026-12-16
- Created a clean project at `C:\\Users\\pHeMiZ\\schoolpilot-ng`.
- Scaffolded Next.js App Router with TypeScript, Tailwind CSS and ESLint.
- Added Supabase client libraries, Zod and Lucide icons.
- Built a responsive SchoolPilot NG workspace preview with clearly labelled sample data.
- Added login and signup routes with email/password Supabase Auth flows.
- Added school onboarding form; school creation is tenant-scoped and the first proprietor membership is assigned by a database trigger.
- Added Supabase browser/server clients using the public publishable-key convention.
- Added Next.js proxy session refresh using verified claims.
- Created a separate Supabase project for SchoolPilot NG (`avndywufbrqiwxmijrnq`, EU West).
- Applied the initial multi-tenant database migration: nine public foundation tables, RLS enabled, private-schema authorization helpers.

## 2026-12-17
- Verified the dedicated Supabase project is `ACTIVE_HEALTHY`; the other Supabase projects were not modified.
- Verified all nine foundation tables exist, have zero records, and have RLS enabled.
- Verified the migration is recorded in Supabase.
- Verified `.env.local` has the project URL and publishable key only; values were not printed and no service-role key was detected.
- Added authenticated `/workspace` route. It reads the signed-in user's active school membership, loads that school only, and shows live database counts for students, staff, classes and academic sessions.
- Updated signup/login and school onboarding success redirects to `/workspace`.
- Added a POST sign-out route.
- Marked authenticated workspace for request-time rendering with `export const instant = false` for Next.js Cache Components compatibility.
- `npm run lint` completed with no errors.
- `npx tsc --noEmit` passed.
- Production build verification is still pending. The first build compiled and passed TypeScript but failed prerendering `/workspace` because the request-time rendering setting had not yet been added. A subsequent build attempt was blocked by an existing Next.js build lock while the development server was running.
- Local dev server HTTP smoke tests: `/`, `/login`, `/signup` returned 200; unauthenticated `/onboarding` and `/workspace` correctly redirected (307). The server was not restarted during this verification.
- Supabase linter reports six performance warnings for multiple permissive SELECT policies. No critical security findings were returned in the warning-level scan; policy consolidation is a later safe optimisation.
- No real user account has been registered. End-to-end signup, confirmation, login, school creation and proprietor membership tests remain pending.

## Current status
- Local application is running at `http://localhost:3000`.
- Supabase foundation is connected and applied.
- Authenticated workspace is implemented but must be verified with a real confirmed test account.
- The public home page remains a clearly labelled demo preview; only `/workspace` uses live, school-scoped counts.
- No deployment, payment integration or mobile app release has been completed.



## 2026-12-17 — continuation
- Resolved the Supabase project identity: the app's local .env.local points to the dedicated project named SchoolPilot NG (avndywufbrqiwxmijrnq, EU West), not the older phemiz's Project (fwzzyzbjsivcastdamal). The older project was inspected read-only and left untouched; its unrelated legacy tables were not modified.
- Re-verified the connected SchoolPilot NG project is ACTIVE_HEALTHY, its initial foundation migration is recorded, and all nine SchoolPilot public tables exist with RLS enabled and zero rows.
- The connected SchoolPilot NG project's linter reports six performance warnings about multiple permissive SELECT policies; no critical security finding was returned for this project. Policy consolidation remains a separate reviewed migration, not an automatic change.
- Added /auth/callback to exchange Supabase email-confirmation codes for a server-side session and redirect to the authenticated workspace.
- Updated signup to direct confirmation emails to the local app's /auth/callback route.
- Ran npm run lint, npx tsc --noEmit, and npm run build; all completed successfully. Production build generated static home/login/signup pages and dynamic auth callback, sign-out, onboarding and workspace routes.
- Restarted the local development server at http://localhost:3000.
- HTTP smoke tests: /, /login, /signup returned 200; unauthenticated /onboarding, /workspace and /auth/callback correctly redirected (307).
- End-to-end signup and school creation still await a real accessible email address and confirmation. Confirm the local callback URL is allowed in Supabase Authentication URL Configuration before testing email confirmation.

- Added the first functional school-management module at /workspace/academic-sessions: authenticated, school-scoped listing, creation with date validation, and deletion of non-current sessions. The database RLS policies remain the enforcement layer; no client-supplied school ID is trusted without the user's membership scope.
- Linked the Academics sidebar item to the new module.
- Re-ran ESLint and TypeScript checks successfully after the module was added.
- Re-ran the production build successfully; /workspace/academic-sessions is included as a dynamic server-rendered route.
- Restarted the development server and smoke-tested /, /login and /signup (200); /onboarding, /workspace and /workspace/academic-sessions redirect unauthenticated visitors (307).

- Added the protected /workspace/classes-subjects module for school-scoped class and subject listing, creation and deletion. Classes can optionally be linked to an academic session; subjects support optional codes.
- Added dashboard navigation links for the implemented Classes & Subjects and Academic Sessions modules; other modules remain visibly marked as upcoming.
- Prefilled the signup and login email field with the user's nominated test address, get2phemi96@gmail.com. Password and full name remain user-entered; no account was created and no confirmation email was sent automatically.
- Verified ESLint, TypeScript and the Next.js production build after the new module. The build includes /workspace/classes-subjects as a dynamic route.
- Supabase schema inspection confirmed that classes and subjects already exist in the dedicated SchoolPilot NG project, with RLS enabled and role-based management policies. No database migration was needed for this module.

- Added the protected /workspace/students module with school-scoped student registration, admission number, first/last name, optional date of birth, optional class assignment, status display and deletion.
- Linked Students from the workspace sidebar and setup card.
- Verified ESLint, TypeScript and production build after student module implementation; /workspace/students is included as a dynamic route.
- Student creation is limited by the existing database policy to proprietor, principal and administrator roles; RLS remains authoritative even if a different role can view the page.

- Added the protected /workspace/staff module with school-scoped staff registration, unique staff number, names, optional job title, employment status and deletion.
- Linked Staff & teachers from the workspace sidebar and setup card.
- Verified ESLint, TypeScript and the production build after staff module implementation; /workspace/staff is included as a dynamic route.
- The existing staff RLS policy allows school leadership and HR roles to manage staff; database policy remains authoritative.

- Added /workspace/settings for school profile editing (name, email, phone, country code and timezone) and branch management (create, list and delete).
- UI permission controls reflect membership roles: proprietor/principal can edit the school profile; proprietor/principal/administrator can manage branches. Supabase RLS remains the final enforcement layer.
- Linked School settings from the workspace sidebar and dashboard setup cards.
- Re-ran ESLint, TypeScript and Next.js production build successfully after settings implementation.
- Reviewed Supabase project health/security warnings: leaked-password protection is disabled in Supabase Auth and should be enabled in the project dashboard. Six multiple-permissive-SELECT-policy performance warnings remain for the existing RLS design; these were not automatically changed because policy consolidation requires careful authorization review.
- No account was created and no email confirmation was triggered. User must complete signup/confirmation themselves.

- Added a dedicated attendance migration to the SchoolPilot NG Supabase project: student_attendance and staff_attendance tables, unique daily records, school-scoped foreign keys, indexes, RLS policies and least-privilege grants.
- Added the protected /workspace/attendance module with student and staff registers, date selection, class filtering, status and notes, staff check-in/out, and daily summary counts.
- Linked Attendance from the workspace sidebar and module cards.
- Student attendance is available to proprietor, principal, administrator and teacher roles; staff attendance is limited to proprietor, principal, administrator and HR roles by database RLS.
- End-to-end register entry still requires a confirmed test account and active school data.
- Added a follow-up attendance policy migration that requires marked_by to match the authenticated user on inserts and updates, preserving trustworthy attribution.

## 2026-12-17 — Academic years and terms
- Added `academic_terms`, linked to an academic session with composite school/session foreign key, unique term order and name per year, date checks, indexes and one-current-term-per-school constraint.
- Added school-scoped RLS: active school members can read terms; proprietor, principal and administrator roles can create, update and delete them. Explicit authenticated grants complement RLS; anonymous access is revoked.
- Added transactional current academic year and current term selectors as SECURITY INVOKER functions, so the caller's RLS permissions remain in force. Selecting a current term also selects its parent academic year.
- Added a database trigger validating term dates against the linked academic year.
- Rebuilt `/workspace/academic-sessions` as Academic years & terms: create years, set current year, create terms with configurable name/order/dates, edit terms, set current term and delete non-current records.
- Added a read-only view for non-management school roles; write access remains enforced by database policies.
- Verified database migration history, terms table existence, RLS enabled, two term policies and both selector functions. Existing academic session and term counts remain zero; no school records were seeded.
- ESLint, TypeScript and Next.js production build passed. Build includes the dynamic `/workspace/academic-sessions` route.
- Committed as `9b1f771` and pushed to `phemiz/schoolpilot` main; Vercel production deployment status still needs confirmation.

## 2026-12-17 — Departments, levels, classes and subject assignments
- Added school-scoped `academic_departments` and `education_levels` tables with normalized unique names/codes and ordered education levels.
- Extended classes with optional education-level and department references; composite school-scoped foreign keys prevent cross-tenant references while preserving the previous free-text level field for compatibility.
- Added `class_subjects` mapping so a subject can be assigned to each class. A database trigger aligns the assignment year with a year-specific class and rejects mismatches.
- Enabled RLS and explicit authenticated grants. Active members can read; proprietor, principal and administrator roles manage departments, levels and assignments.
- Rebuilt the Classes & Subjects page to manage departments, levels, classes, subjects and class-subject assignments. Read-only roles see the academic structure without write controls.
- No sample departments, levels, classes, subjects, or assignments were inserted. Existing class, subject and student counts were zero before this migration.
- TypeScript, ESLint and Next.js production build passed.

## 2026-12-17 — Teacher responsibilities
- Added `teacher_subject_assignments` to link a school's staff records to its class-subject offerings.
- Composite foreign keys enforce that both the staff member and class-subject offering belong to the same school; duplicate teacher/offering links are prevented.
- Enabled RLS. Active school members can read assignment records; proprietor, principal, administrator and HR Officer roles can manage them.
- Added a database trigger that rejects assignments to staff whose employment status is not active. The UI also filters inactive staff, but the database remains authoritative.
- Added the Teacher responsibilities section to Classes & Subjects, including assignment and removal controls and labels for teacher, staff number, class, subject and academic year.
- Selecting a class with a fixed academic year now automatically selects that year for its subject assignment and locks the year selector.
- No staff, class, subject or teacher-assignment records were fabricated or inserted.
- End-to-end verification with real school records remains pending.

## 2026-12-17 — Student enrolment and class allocation improvements
- Reviewed the existing student register and database constraints before extending it.
- Retained school-scoped unique admission numbers and the existing status check values: active, withdrawn, graduated and suspended.
- Added student search by name/admission number, class and status filters, and summary counts.
- Added inline class reallocation and enrolment-status updates for authorised school managers.
- Restricted enrolment creation and record updates in the UI to proprietor, principal and administrator roles; Supabase RLS remains authoritative.
- Removed the destructive delete action from the student register UI. Historical student records should be retained and managed through their status.
- Improved duplicate admission-number and stale class selection error messages.
- No student records were created or changed as part of this implementation.


## 2026-12-17 — Bulk student enrolment
- Added a downloadable CSV template with required admission number, first name and last name columns plus optional date of birth and class name.
- Added a quoted-field-aware CSV parser, UTF-8 BOM handling, file size and 500-row limits, and clear required-header validation.
- Added a validation preview that checks required values, name lengths, date format, duplicate admission numbers within the file and existing school records, and exact class-name matches.
- Only valid rows can be selected for import; the user must explicitly confirm the import. Invalid rows are excluded and their issues are shown in the preview.
- Uses one Supabase insert batch for the valid rows, with school_id scoped to the current tenant. Existing RLS and database constraints remain authoritative; a database constraint failure rejects the batch.
- No student records were created or changed during implementation.
- Verification passed: `npx tsc --noEmit`, `npm run lint`, `npm run build` and `git diff --check`. The build includes the dynamic `/workspace/students` route.
- Committed as `fcf68f3` (`Add validated bulk student CSV import`) and pushed successfully to `phemiz/schoolpilot` main.
- Vercel lookup found no project linked to this repository in the connected Vercel workspace, so no deployment was created or claimed.

## 2026-12-19 — Student profiles and guardian contacts
- Added administrator-only student profile route, student details summary, guardian contact CRUD, primary contact designation, emergency and authorised pick-up flags.
- Applied student_guardian_contact_integrity migration to correct email validation and maintain contact update timestamps.
- Guardian records remain separated from the general register and are protected by database RLS.
- No actual guardian or student personal data was inserted.

## 2026-12-19 � Student document management
- Created a private Supabase Storage bucket and student_documents metadata table with school/student integrity constraints.
- Added authenticated administrator-only upload, list, short-lived signed URL access and deletion UI to student profiles.
- Restricted allowed MIME types and 5 MB file size at both bucket and client validation.
- No student documents or personal records were uploaded during development.


## 2026-12-19 — Student progression management
- Added `student_progression_history` with immutable decision records and school-safe composite foreign keys.
- Added an invoker-security database function that validates student eligibility and target class/session, records the decision and updates class/status atomically.
- Added administrator-facing student progression screen for promotion, repetition and graduation, with student selection and recent decision history.
- Added navigation from the school workspace and documented the new module.
- No student records were created or changed during development.


## Examinations, assessment scores and grading
- Added school-scoped assessment periods linked to one academic session, term and class. The database validates that all three belong together.
- Each assessment supports multiple subject components, such as CA 1, CA 2 and Examination, each with its own maximum score.
- Student scores are checked server-side against the component maximum and the student's active class allocation.
- Schools can configure their own grading scales and grade bands; no single Nigerian grading policy is hard-coded.
- Assessment components and scores are locked after an administrator publishes the assessment. Published records require a controlled correction/revision workflow.
- RLS restricts assessment setup and publication to proprietor, principal and administrator roles. Score entry is limited to school administrators and teachers assigned to the relevant class subject.
- Initial module supports assessment setup, component score entry, grade display and publication. Consolidated subject totals, attendance/psychomotor/affective domains, parent/student result access and printable report-card layouts remain planned enhancements.

- Current assessment screens are administrator-only. The database policies already permit assigned teachers to enter and read scores for their assigned class subjects, but the dedicated teacher-facing score-entry screen remains a follow-up item.


## Consolidated results and printable report cards
- Published assessments now produce consolidated subject totals by summing the configured components and their maximum scores.
- Subject percentages and grades are calculated against the assessment's school-selected grading bands. Overall percentage and grade use the sum of all subject component scores and maxima.
- Class positions use overall percentage; tied percentages share the same competition rank. Incomplete records are marked Pending and are excluded from ranking until every component has a score.
- Administrators can select an individual student report card and print it or use the browser's Save as PDF option. The report includes school, student, class, session, term, subject totals, grade, remark, overall result and signature lines.
- Totals and positions are derived from the published source scores at display time; they are not stored as independently editable figures. The print layout is an initial academic result sheet, not yet a full branded report with attendance, affective/psychomotor ratings or fee balances.
- For historical class membership, report rosters include students currently in the assessment class and any students with recorded scores in that assessment, including students who have since changed class or status.


## 2026-12-19 — Teacher-facing score entry
- Added a dedicated teacher route at `/workspace/teacher-results`; teachers can see draft assessments for their assigned class subjects, select a component, enter scores for active students in that class and save them in bulk.
- Reuses the existing score validation, assignment-aware RLS insert/update rules and published-assessment lock. The teacher page does not expose assessment setup, grading-scale management or publishing controls.
- Added a staff self-profile SELECT policy so a signed-in teacher can resolve only their own linked staff record. Tightened student SELECT so teachers can read only students in classes connected to their active teaching assignments; school leaders and HR retain their existing school-scoped access. A follow-up migration also rechecks active employment in teacher score read/insert/update policies, so inactive staff cannot continue using a stale assignment.
- Added a teacher-only workspace shortcut. No student or score records were created or changed during implementation.
- Teacher onboarding now starts from the staff register: an authorised school leader/HR officer enters the teacher's email and creates a single-use link valid for seven days. The link can be copied and sent privately; no paid email service or service-role key is used.
- The invitation stores only a SHA-256 token hash. Acceptance requires a signed-in account with a confirmed email that exactly matches the invited email. A restricted private-schema SECURITY DEFINER function atomically links `staff.profile_id`, creates or activates the teacher school membership, and consumes the invitation.
- Added explicit table grants in a follow-up migration to remove Supabase's broad default privileges; authenticated users have only SELECT, limited INSERT columns and UPDATE on `revoked_at`. Security policies and function grants were checked after migration.
- Staff management is now restricted to proprietor, principal, administrator and HR roles; linked staff records are not offered for deletion in the UI. No real invitations or staff-account links were created during implementation.
