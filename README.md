# RBCC Integrated Management System

A web-based management system for Royal Bhutan Country Club Ltd (RBCC), built from the
"RBCC Integrated Management System — Requirements & Functional Specification" document.
Covers Phase 1–2 of the suggested phasing: Finance core, HR core, Procurement workflows, and
IT administration, with stubs for Legal case management.

## Stack

- Next.js (App Router, Server Actions)
- Prisma + SQLite (`better-sqlite3` driver adapter)
- Cookie-based session auth (HMAC-signed), bcrypt password hashing

## Departments implemented

- **Finance** — journal entries with maker-checker approval, payroll instructions received from
  HR, vendor bills forwarded from Procurement, adjusting entries for approved/locked entries.
- **HR** — monthly payroll instruction to Finance, access requests for new employees.
- **Procurement** — purchase requisitions, status workflow (requested → approved → ordered →
  received), forwarding vendor bills to Finance.
- **Legal** — internal/external case logging and status tracking.
- **IT** — user account creation (via Access Requests), enable/disable accounts, guest/visitor
  read-only access provisioning and revocation, system-wide activity log.
- **Access Requests** — cross-department workflow: a department head submits a request, only IT
  can create the account and assign access (per the account creation rule in the spec).

Every mutating action writes an entry to the audit log (`AuditLog` table), visible to IT and
referenced on the dashboard.

## Getting started

```bash
npm install
npx prisma migrate dev   # creates dev.db and applies the schema
npm run seed              # creates department heads/staff + sample records
npm run dev
```

Open http://localhost:3000 — you'll be redirected to `/login`.

### Seeded accounts (password: `password123` for all)

| Role | Email |
|---|---|
| IT Administrator | it.officer@rbcc.bt |
| Finance Head (CFO) | cfo@rbcc.bt |
| Finance Staff (Accountant) | accountant@rbcc.bt |
| HR Head | hr.officer@rbcc.bt |
| HR Staff | hr.staff@rbcc.bt |
| Legal Head | legal.officer@rbcc.bt |
| Procurement Head | procurement.officer@rbcc.bt |
| Procurement Staff | procurement.staff@rbcc.bt |

## Notes / not yet built

- Hospitality/operations modules (room bookings, F&B, retail, guest billing) are Phase 4 in the
  spec and out of scope for this build.
- Multi-factor authentication, fixed asset depreciation schedules, and financial statement
  generation are not implemented.
- Designed for SQLite locally; swap the Prisma adapter for a hosted Postgres/MySQL driver
  adapter for production deployment.
