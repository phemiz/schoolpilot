# Initial Database Model

This document describes the planned schema. Apply migrations only after reviewing the SQL and connecting a dedicated Supabase project.

## Core entities
- schools: tenant root and subscription/account metadata.
- branches: optional campuses belonging to a school.
- profiles: user profile linked to Supabase Auth user ID.
- school_memberships: user-to-school membership and role.
- classes: school class groups and academic year.
- subjects: subjects offered by a school.
- students: student records, optionally assigned to a class.
- staff: staff records linked to profiles when an account exists.
- staff_invitations: hashed, expiring teacher invitation tokens linked to a school staff record.
- audit_logs: trace of sensitive administrative actions.

## Tenant boundary
All tenant-owned tables include school_id. Row Level Security must validate active membership using database-side logic. Never rely on a school_id supplied by the browser alone.

## Roles (initial)
proprietor, principal, administrator, bursar, teacher, parent, student, hr_officer.

## Nigerian academic configuration
Grading scales, term names, session labels, promotion rules and report-card templates must be configurable per school. Do not hard-code a single grading policy.

## Privacy
Student and parent contact details, health/safeguarding notes, financial records and staff records require restricted access. Sensitive fields should be separated where practical and accessed only by authorized roles.

## Academic years and terms
- `academic_sessions` represents an academic year/session. Only one session may be current per school.
- `academic_terms` belongs to one session and school; term order and name are unique within that academic year. Terms support date ranges and one current term per school.
- Composite foreign keys prevent a term from referencing another school's session. A database trigger validates term dates against the linked session.
- RLS allows active school members to read terms; proprietor, principal and administrator memberships manage them. Current-period selector functions run as SECURITY INVOKER and remain subject to RLS.


## Departments, education levels, classes and subject assignments
- `academic_departments`: optional school-defined divisions such as Sciences, Arts, or Commercial; names and optional codes are unique within each school.
- `education_levels`: school-configurable levels (for example Early Years, Primary, Junior Secondary, Senior Secondary) with display ordering; no national structure is forced.
- `classes`: retains the existing free-text level for compatibility and adds optional normalized education-level and department references. Composite foreign keys enforce same-school references.
- `class_subjects`: maps subjects to classes, optionally for an academic year. Each class/subject pair can be assigned once; a trigger aligns the assignment year with the class year when the class is year-specific.
- RLS lets active school members read these structures. Only proprietor, principal and administrator roles can create, update or delete departments, levels and subject assignments. Existing class and subject role policies continue to apply.

## Teacher responsibilities
- `teacher_subject_assignments` links one staff record to a class-subject offering; a staff member may have multiple teaching responsibilities, and an offering may have multiple assigned staff.
- Composite foreign keys enforce school consistency for both references. A unique constraint prevents duplicate links for the same staff member and offering.
- RLS permits active school members to read assignments; proprietor, principal, administrator and HR Officer roles manage them.
- A database trigger validates that the referenced staff member is active when an assignment is created or changed.
- Teachers may read only their own linked staff profile. Teacher score entry requires an active teacher school membership, an active staff row whose `profile_id` matches the Auth user, and one or more subject assignments. Score read/insert/update policies recheck active employment and draft status where writes occur.
- `staff_invitations` stores only a SHA-256 token hash, invited email, staff reference, inviter and expiry; the raw token is shown once to the administrator. RLS permits school leaders/HR to view, create and revoke invitations. Authenticated users receive only the minimum table privileges needed for those operations.
- `private.accept_staff_invitation` verifies the signed-in Auth user, confirmed email, matching invited email, token hash, expiry, revocation state and active staff record. It links the staff profile, activates/creates the teacher school membership and consumes the invitation in one transaction. Execute is granted only to authenticated users; the function lives in the non-exposed `private` schema.

## Student enrolment
- Student admission numbers are unique within each school.
- Student class and branch references are constrained to the same school by composite foreign keys.
- Allowed student statuses are `active`, `withdrawn`, `graduated` and `suspended`.
- Student register access is controlled by RLS; proprietor, principal, administrator and HR roles retain school-scoped read access, while teachers can read only students in classes connected to their active teaching assignments. School administrators manage enrolment records.

## Student guardian contacts
- student_guardians stores parent/guardian names, relationship, phone, optional email, primary contact, emergency contact and authorised pick-up flags separately from the main student register.
- Composite foreign key enforces that a guardian contact and student belong to the same school; deleting a student removes dependent contact rows.
- RLS restricts all guardian-contact operations to active proprietor, principal and administrator memberships. Guardian details are not loaded in the general student list.
- A partial unique index permits one primary guardian per student; a trigger maintains updated_at.

## Student document storage
- student_documents records metadata and a private Storage object path for each admission document. Composite foreign keys ensure the student and school match.
- Private student-documents bucket accepts PDF, JPEG, PNG and WebP files up to 5 MB. Browser uploads use random object names under {school_id}/{student_id}/ and never expose public URLs.
- Storage and metadata RLS restrict read, upload and delete operations to proprietor, principal and administrator memberships for the same school.
- The UI issues 60-second signed URLs only after authenticated access checks. Metadata includes category, original name, MIME type, file size, notes and uploader.


## Student progression history
- `student_progression_history` stores an immutable school-scoped record of each promotion, repetition or graduation decision, including source/target academic sessions, source/destination classes, optional notes, operator and timestamp.
- A unique constraint permits one progression decision per student for a target academic session. Composite foreign keys prevent cross-school references.
- RLS restricts history reads and inserts to proprietor, principal and administrator memberships. No update or delete policy is provided.
- `process_student_progression` is a SECURITY INVOKER database function. It validates the user's school role, selected students, source session, destination class/session and duplicate processing, then records history and updates student placement/status in one transaction.
- Graduates retain their student record, receive `graduated` status and have no active class allocation. Promoted/repeated students remain `active` in a class attached to the next session.


## Examinations, assessment scores and grading
- Added school-scoped assessment periods linked to one academic session, term and class. The database validates that all three belong together.
- Each assessment supports multiple subject components, such as CA 1, CA 2 and Examination, each with its own maximum score.
- Student scores are checked server-side against the component maximum and the student's active class allocation.
- Schools can configure their own grading scales and grade bands; no single Nigerian grading policy is hard-coded.
- Assessment components and scores are locked after an administrator publishes the assessment. Published records require a controlled correction/revision workflow.
- RLS restricts assessment setup and publication to proprietor, principal and administrator roles. Score entry is limited to school administrators and teachers assigned to the relevant class subject.
- The module supports assessment setup, component score entry, grade display, publication, consolidated subject/overall totals, class positions and printable report cards. Attendance/psychomotor/affective domains, parent/student result access and controlled result corrections remain planned enhancements.


Published result totals and positions are derived from `assessment_components`, `assessment_scores`, and the selected `grading_scale_bands` at display time. The application does not maintain a second editable copy of totals. Incomplete students are not ranked until every component has a score.
