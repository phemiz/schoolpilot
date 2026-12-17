# Security and Privacy Baseline

- Tenant isolation is mandatory and must be enforced by PostgreSQL Row Level Security.
- Every server action/API route must authenticate the user and verify active school membership plus permission.
- Never trust client-provided role, school_id, user metadata or hidden form fields as authorization.
- Service-role secrets are server-only. Public anon/publishable credentials are not substitutes for authorization.
- Validate and normalize all input on the server; use Zod schemas.
- Use least-privilege storage policies and private buckets for student documents.
- Log sensitive actions without placing secrets or unnecessary student data in logs.
- Protect authentication flows against enumeration, brute force and unsafe redirects.
- Establish data retention, correction, export and deletion workflows.
- Location tracking must be limited to explicit attendance workflows, with notice and policy-defined retention.
- No classroom recording feature is part of the current MVP.
- Review applicable Nigerian privacy and child-protection requirements before production use.

Attendance records use composite school/person foreign keys, unique daily records, role-specific RLS and authenticated marker attribution.
