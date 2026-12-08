<div align="center">

# 🗓️ TimeLAB

**A rule-driven multi-major university timetabling, approval workflow, and attendance platform built for ENSIASD Taroudant (Université Ibn Zohr).**

[![Next.js](https://img.shields.io/badge/Next.js-15-000000?style=flat-square&logo=next.js&logoColor=white)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black)](https://react.dev/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169E1?style=flat-square&logo=postgresql&logoColor=white)](https://www.postgresql.org/)
[![Prisma](https://img.shields.io/badge/Prisma-ORM-2D3748?style=flat-square&logo=prisma&logoColor=white)](https://www.prisma.io/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-Calm_Tokens-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Vitest](https://img.shields.io/badge/Rules_Coverage-100%25-1f9d63?style=flat-square&logo=vitest&logoColor=white)](https://vitest.dev/)
[![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?style=flat-square&logo=docker&logoColor=white)](https://www.docker.com/)

[Quick Start](#-quick-start) · [Features](#-key-features) · [Rules Engine (H1–H8)](#-isomorphic-rules-engine-h1h8) · [Architecture](#-architecture--design) · [Engineering Docs](#-engineering-documentation) · [Report an Issue](https://github.com/AHMED-itsme/TimeLAB/issues)

<br />

<img src="./ui/u01-coordinator-timetable-builder-dark.png" alt="TimeLAB Coordinator Timetable Builder (Dark Mode)" width="100%" />

</div>

---

## ✨ Key Features

<table>
  <tr>
    <td width="50%" valign="top">
      <h3>🧩 Multi-Major Timetable Studio</h3>
      <ul>
        <li>Manage <strong>all 5 ENSIASD majors</strong> (<code>SDBDIA</code>, <code>DEIS</code>, <code>SITCN</code>, <code>IL</code>, <code>MGSI</code>) with 1-click major switching and <strong>side-by-side comparison</strong>—zero logout required.</li>
        <li><strong>Quick Available Modules Picker</strong> tracking Weekly, Monthly (4-week), and Semester targets per element &amp; session type (<code>CM</code> / <code>TD</code> / <code>TP</code>).</li>
        <li>Full, non-truncated schedule cards with 1-click <strong>A4 Landscape PDF Print</strong>.</li>
      </ul>
    </td>
    <td width="50%" valign="top">
      <h3>⚖️ Governance &amp; Multi-Admin Approvals</h3>
      <ul>
        <li>Every timetable publication flows through a tracked <strong>Change Request</strong> state machine (<code>DRAFT → PENDING → APPROVED → APPLIED</code>).</li>
        <li>Configurable approval policies (<code>ALL</code>, <code>MAJORITY</code>, or <code>N</code> votes) among Acting Admins; Read-Only Admins inspect without voting.</li>
        <li>Atomic rule re-check on publish, version history preservation, and an <strong>append-only Audit Log</strong>.</li>
      </ul>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>📥 Bulk CSV Import &amp; Coordinator Assignment</h3>
      <ul>
        <li>8 official CSV templates with formula-injection sanitization, row-by-row <strong>dry-run validation</strong>, and all-or-nothing PostgreSQL transactions.</li>
        <li>Import professors with <code>isCoordinator</code> tags and weekly hour overrides, then assign multiple majors to any coordinator in 1 click.</li>
      </ul>
    </td>
    <td width="50%" valign="top">
      <h3>🌍 Calm Design System, i18n &amp; Attendance</h3>
      <ul>
        <li><strong>English default</strong> with instant <code>EN | FR</code> switching and persistent Light / Dark themes (zero gradients, WCAG AA contrast, <code>⌘K</code> quick jump).</li>
        <li>Professor weekly availability grid (feeds live into <code>H6</code>), P/A/L attendance logging (48h edit window), and Student Art. 3 absence threshold tracker (<code>8/10/14/16/20h</code>).</li>
      </ul>
    </td>
  </tr>
</table>

---

## 🖼️ Interface Preview

| Approvals Inbox & Multi-Admin Voting | Admin Rules & Configurable Limits |
| :---: | :---: |
| <img src="./ui/u03-approvals-inbox.png" alt="TimeLAB Approvals Inbox" width="100%" /> | <img src="./ui/u09-admin-rules-settings.png" alt="TimeLAB Admin Rules & Settings" width="100%" /> |

<details>
<summary><b>🎨 View "Calm" Design System Tokens &amp; Architecture Diagrams</b></summary>
<br />
<p align="center">
  <img src="./ui/u00-design-system.png" alt="Calm Design System" width="95%" />
</p>
<p align="center">
  <img src="./diagrams/d09-mvp-architecture.png" alt="TimeLAB v1.0 Architecture" width="95%" />
</p>
<p align="center">
  <img src="./diagrams/d04-approval-workflow.png" alt="Change Request Approval Workflow" width="95%" />
</p>
</details>

---

## 🛡️ Isomorphic Rules Engine (`H1–H8`)

Built as a pure TypeScript package (`@timelab/rules`) with **zero database I/O** and **100% statement/function/line coverage**, running identically in the browser (`< 150 ms` live feedback) and on the server (authoritative check on submit & publish):

| Rule | Constraint Checked | Configurability |
| :---: | :--- | :--- |
| **`H1`** | Professor **daily** (`4h/day`) &amp; **weekly** (`12h` / `8h` + per-professor override) teaching limits | Editable in `/settings` |
| **`H2`** | Zero professor time overlaps across all majors | Always enforced |
| **`H3`** | Zero student group or parent class (`CM` vs `G1`/`G2`) overlaps | Always enforced |
| **`H4`** | Planned semester hours per `(Element, CM/TD/TP)` stay within curriculum budget | Imported per major |
| **`H5`** | Remote share `≤ 30%` per module (warning within 2%), plus remote `TP` toggle | Editable in `/settings` |
| **`H6`** | Respects professor declared `UNAVAILABLE` weekly slots | Self-service in `/availability` |
| **`H7`** | Zero room double-booking across majors, `TP → LABO` room type match, `capacity ≥ group size` | Shared campus room pool |
| **`H8`** | Sessions strictly inside active schedule mode slots (`Mon–Sat`, `1h45` periods; **never Sunday**) | Active `ScheduleMode` |

---

## 🏗️ Architecture & Monorepo

```text
TimeLAB/
├── apps/web/               # Next.js 15 App Router, RBAC APIs, Domain Modules & Calm UI
├── packages/rules/         # @timelab/rules — Pure TS H1–H8 engine, budgets & Vitest suite (100% cov)
├── packages/db/            # @timelab/db — PostgreSQL 16 Prisma schema (24 entities) & ENSIASD seed
├── packages/i18n/          # @timelab/i18n — English (default) & French message catalogs
├── packages/ui/            # @timelab/ui — "Calm" light/dark design system tokens
├── data/ensiasd-csv/       # Realistic ENSIASD CSV pack (5 majors, 40 modules, 16 profs, 14 rooms)
├── documents/              # Formal Project Plan, SRS, Architecture, Decisions & Supervisor Q1–Q66 PDFs
├── diagrams/               # 11 Architecture, ER, Workflow, Use Case & 4-Day Delivery diagrams
├── ui/                     # 12 High-craft Light/Dark/Mobile UI mockups
└── ops/                    # Portable local Postgres launcher + production pg_dump backup/restore
```

---

## 🚀 Quick Start

### Local Development (No Docker Required on Windows)

```bash
# 1. Clone & install workspaces
git clone https://github.com/AHMED-itsme/TimeLAB.git
cd TimeLAB
npm install

# 2. Start local PostgreSQL 16 (zero admin/reboot) or use your own Postgres
python ops/ensure-local-postgres.py

# 3. Push schema & seed ENSIASD pilot data
npm run db:push
npm run db:seed

# 4. Run unit + real PostgreSQL integration tests (100% @timelab/rules coverage)
npm run test:coverage

# 5. Launch the app at http://localhost:3000
npm run dev
```

### Production Deployment (Docker Compose + Caddy HTTPS)

```bash
docker compose up -d --build
./ops/backup.sh
./ops/restore.sh ./ops/backups/<backup-file>.sql.gz
```

---

## 🔑 Pre-Seeded Demo Accounts (`Password123!`)

| Role | Name | Email | Key Capabilities |
| :--- | :--- | :--- | :--- |
| **Coordinator (`SDBDIA & DEIS`)** | M. Haddou | `m.haddou@ensiasd.ac.ma` | Multi-major switcher & compare, weekly builder, live `H1–H8`, submit Change Requests |
| **Acting Admin (Direction)** | D. Alaoui | `d.alaoui@ensiasd.ac.ma` | Vote/approve requests, edit rules & per-prof weekly limits, assign majors to coordinators |
| **Acting Admin (Registrar)** | S. Bennani | `s.bennani@ensiasd.ac.ma` | Vote/approve requests, monitor Art. 3 attendance thresholds |
| **Read-Only Admin** | H. Berrada | `viewer@ensiasd.ac.ma` | Inspect timetables, approvals, rules & audit log without voting rights |
| **Professor** | Pr. A. Benali | `a.benali@ensiasd.ac.ma` | View published schedule, declare weekly unavailability (`H6`), log P/A/L attendance |
| **Student (`CI1 · G1`)** | Yassine Chakir | `y.chakir@edu.uiz.ac.ma` | View/print published timetable & check Art. 3 unjustified absence counter |

---

## 📚 Engineering Documentation

| Deliverable | Document |
| :--- | :--- |
| **01 · Project Plan & 4-Day Delivery** | [documents/01-project-plan.pdf](./documents/01-project-plan.pdf) |
| **02 · Software Requirements Specification (SRS)** | [documents/02-requirements-srs.pdf](./documents/02-requirements-srs.pdf) |
| **03 · Software Architecture & Design (SDD)** | [documents/03-architecture.pdf](./documents/03-architecture.pdf) |
| **04 · Decisions & Open Questions** | [documents/04-decisions-and-open-questions.pdf](./documents/04-decisions-and-open-questions.pdf) |
| **05 · Supervisor Questions (Q1–Q66)** | [documents/05-supervisor-questions.pdf](./documents/05-supervisor-questions.pdf) |
| **06 · GitHub v1.0 Team Branch Plan** | [docs/GITHUB_V1_TEAM_PLAN.md](./docs/GITHUB_V1_TEAM_PLAN.md) |

---

## 👥 Team

Built by a 4-member Software Engineering team at **ENSIASD Taroudant · Université Ibn Zohr**:
- **Member 1 (Project & Tech Lead):** [@AHMED-itsme](https://github.com/AHMED-itsme) — Architecture, `@timelab/db` Prisma Schema & `@timelab/rules` (`H1–H8`)
- **Member 2 (Backend, Data & Workflow):** [@ChadiBlal](https://github.com/ChadiBlal) — Auth/RBAC, CSV Importer, Approvals & Audit Log
- **Member 3 (Frontend, UX & i18n):** Calm Design System, Timetable Studio & Role Portals
- **Member 4 (DevOps, Attendance & QA):** Docker Compose, CI/CD, Attendance Module & Integration Testing
