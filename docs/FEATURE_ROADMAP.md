# Feature Roadmap

## Phase 0 — Foundation (substantially complete)
- [x] Separate Next.js project scaffold
- [x] Initial responsive workspace preview
- [x] Architecture, schema and security planning
- [x] Login and signup screens
- [x] School onboarding flow
- [x] Supabase SSR client and session proxy
- [x] Dedicated Supabase project created and activated
- [x] Initial multi-tenant migration applied
- [x] Nine foundation tables protected by RLS
- [x] Authenticated school workspace with school-scoped live counts
- [x] Sign-out endpoint
- [ ] End-to-end signup, email confirmation, login and school registration test
- [ ] Verify proprietor membership trigger with a real test account
- [ ] Review and consolidate duplicate permissive SELECT policies

## Phase 1 — School setup (next)
- [ ] School profile editing
- [ ] Branch management
- [ ] Academic sessions and terms
- [ ] Classes and subjects CRUD
- [ ] Student records CRUD and admission numbers
- [x] Staff records CRUD
- [ ] Role management for non-teacher roles and audit trail
- [x] Secure teacher invitations and verified account linking

## Phase 2 — Daily operations
- Teacher/staff attendance
- Student arrival and departure registers
- Timetable and lesson activity
- Attendance reports and notifications

## Phase 3 — Academics
- Assessments, results and configurable Nigerian grading
- Report cards and promotion workflow
- Assignments and learning resources
- CBT with controlled question banks and marking

## Phase 4 — Family and finance
- Parent/student portal
- Fee invoices, payment recording and receipts
- Expenses and finance reporting
- Parent communication

## Phase 5 — Mobile and advanced workflows
- Android app and offline-first attendance
- QR/digital ID workflows
- Transport operations
- Analytics and governed AI assistance

## Explicit exclusions for MVP
- Covert location tracking
- Covert classroom audio/video recording
- Unverified payment claims or automatic financial posting without reconciliation
- AI decisions that independently determine student discipline, grades or staff employment

## Phase 1 progress update — 2026-12-17
- [x] Academic sessions listing, creation and deletion
- [x] Classes listing, creation and deletion
- [x] Subjects listing, creation and deletion
- [ ] School profile editing
- [ ] Branch management
- [ ] Student records CRUD and admission numbers
- [x] Staff records CRUD
- [ ] Role management for non-teacher roles and audit trail
- [x] Secure teacher invitations and verified account linking

- [x] Student records: register, list and delete; unique admission numbers enforced by the database
- [x] Staff records: register, list and delete; unique staff numbers enforced by the database

- [x] School profile editing (name, email, phone, country and timezone)
- [x] Branch management (create, list and delete)
- [ ] Enable Supabase Auth leaked-password protection and review multiple permissive SELECT policies

## Attendance implementation � 2026-12-17
- [x] School-scoped student attendance register (present, absent, late, excused)
- [x] Staff attendance register with check-in and check-out times
- [x] Per-person, per-day uniqueness to prevent duplicate attendance rows
- [x] Date selection and class filtering
- [x] Daily attendance summary counts
- [x] Database RLS policies for teachers, school leadership and HR
- [ ] End-to-end attendance entry test with a confirmed school account

- [x] Academic years with date ranges and current-year selection
- [x] Terms linked to academic years, configurable term name/order/date ranges
- [x] Current-term selection also selects its parent academic year
- [x] Academic term CRUD and school-scoped RLS

- [x] School-configurable academic departments
- [x] School-configurable education levels and display ordering
- [x] Associate classes with levels, departments and academic years
- [x] Assign subjects to classes with academic-year consistency

## Teacher responsibilities — 2026-12-17
- [x] Assign active staff to class-subject offerings
- [x] Prevent cross-school staff/class-subject references with composite foreign keys
- [x] Restrict assignment management to proprietor, principal, administrator and HR roles
- [x] Enforce active staff status in the database, not only in the browser
- [ ] End-to-end test with real staff, classes and subject records

## Student enrolment and class allocation — 2026-12-17
- [x] Register students with a school-unique admission number
- [x] Allocate a class during enrolment or leave unassigned
- [x] Reallocate existing students to another class
- [x] Track active, withdrawn, graduated and suspended statuses
- [x] Search and filter the student register
- [x] Preserve historical records instead of offering destructive deletion in the register
- [x] Bulk enrolment import with downloadable CSV template, validation preview and duplicate detection
- [ ] Add student profile details, guardian contacts and emergency information
- [ ] Add promotion workflows between academic sessions/classes

- [x] Bulk student enrolment from CSV with downloadable template, row validation preview, duplicate detection and class-name matching

## Student profiles and guardian contacts
- Added a school-scoped student profile with enrolment details and restricted parent/guardian contact management.
- Supports primary guardian, emergency contact and authorised pick-up flags; confirm permissions with guardians before enabling pick-up authorisation.
- Guardian contact data is stored separately and protected by role-based RLS.

## Student document management
- Added secure upload, listing, short-lived access and deletion for student admission documents.
- Supported files: PDF, JPEG, PNG and WebP, maximum 5 MB. Categories include passport photo, birth certificate, previous school record, transfer certificate and other.
- Private bucket and school-scoped RLS prevent public access and cross-school access.


## Student promotion, repetition and graduation
- Added batch processing by source academic session and class, with student selection and destination class/session.
- Supports promotion, repetition into a corresponding class in the next session, and graduation without deleting the student record.
- Every decision is recorded in a school-scoped history with notes, actor and timestamp; duplicate processing into the same target session is blocked.
- The database validates and commits each batch atomically under existing school role policies.


## Examinations and results
- [x] Create assessment periods by academic session, term and class
- [x] Configure school-specific grading scales and grade bands
- [x] Add subject components (CA, examination or school-defined assessment)
- [x] Enter and validate student scores against component maximums
- [x] Publish and lock assessment scores
- [ ] Consolidate component scores into subject totals and class positions
- [ ] Add attendance, affective and psychomotor domains
- [ ] Build printable report cards and parent/student result access
- [x] Teacher-facing score-entry screen for assigned class subjects

- [x] Consolidate published component scores into subject and overall totals, grades and class positions
- [x] Provide an individual printable report card / browser Save as PDF layout
- [ ] Add attendance, affective and psychomotor domains to the report card
- [ ] Add parent/student result access and controlled result corrections
- [x] Add teacher score entry for assigned class subjects with draft-only editing and class-roster restrictions
- [x] Invite teachers to existing staff records using hashed, seven-day, single-use links
- [x] Require verified matching email before linking the teacher's Auth account and activating school membership
- [ ] Add automated invitation email delivery and invitation audit history
