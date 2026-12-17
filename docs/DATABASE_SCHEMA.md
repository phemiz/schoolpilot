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
- audit_logs: trace of sensitive administrative actions.

## Tenant boundary
All tenant-owned tables include school_id. Row Level Security must validate active membership using database-side logic. Never rely on a school_id supplied by the browser alone.

## Roles (initial)
proprietor, principal, administrator, bursar, teacher, parent, student, hr_officer.

## Nigerian academic configuration
Grading scales, term names, session labels, promotion rules and report-card templates must be configurable per school. Do not hard-code a single grading policy.

## Privacy
Student and parent contact details, health/safeguarding notes, financial records and staff records require restricted access. Sensitive fields should be separated where practical and accessed only by authorized roles.
