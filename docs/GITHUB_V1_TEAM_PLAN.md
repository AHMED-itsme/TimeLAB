# TimeLAB v1.0 — GitHub Repository & 4-Member Push Plan

This plan ensures **all 4 team members** have clean, balanced, verifiable Git commits, feature branches, and Pull Requests on GitHub (matching **Phase 6 — Git & Team Collaboration [10%]** and **ADR-09 Trunk-Based Workflow**).

---

## 1. Repository Setup (Member 1 — Project Lead)

1. Create a new GitHub repository named **`TimeLAB`** (private or public per professor preference) and add all 4 teammates as Collaborators.
2. Enable branch protection on `main` (require Pull Request + 1 teammate review before merging).
3. Push the Sprint 0 foundation (design package + monorepo config + Prisma schema) to `main`:
   ```powershell
   git remote add origin https://github.com/<your-org-or-user>/TimeLAB.git
   git push -u origin main
   ```
4. Create a **GitHub Projects** Kanban board (`Backlog` -> `Ready` -> `In Progress` -> `In Review` -> `Done`) with stories `S-01` through `S-19`.

---

## 2. Exact 4-Member Branch & PR Split for v1.0

Each member creates short-lived feature branches from `main`, commits their owned files using Conventional Commits (`feat(S-05): ...`), opens a PR reviewed by their backup partner, and merges into `main`.

### Member 1 — Project / Tech Lead & Scheduling Domain *(Backup: Member 2)*
- **Branches:**
  1. `feat/S-05-rules-engine` -> `packages/rules/` (`types.ts`, `check.ts` for `H1`–`H8` daily & weekly limits, `approval.ts`, `rules.test.ts` with `100%` line coverage)
  2. `feat/S-06-db-schema-and-seed` -> `packages/db/prisma/schema.prisma`, `packages/db/prisma/seed.ts`, `vitest.config.ts`
- **Review & Release Duties:** Reviews PRs from M2/M3/M4, tags **`v1.0.0`** on `main` once all 4 lanes are merged and green.

### Member 2 — Backend, Data & Workflow *(Backup: Member 1)*
- **Branches:**
  1. `feat/S-01-auth-and-rbac` -> `apps/web/src/lib/auth.ts`, `apps/web/src/app/api/auth/*`, `apps/web/src/app/api/structure/users/route.ts`, `apps/web/src/app/api/structure/coordinators/route.ts`
  2. `feat/S-03-csv-importer` -> `apps/web/src/modules/structure/csv-import.ts`, `apps/web/src/app/api/structure/csv/route.ts`, `data/ensiasd-csv/*.csv`
  3. `feat/S-07-requests-approvals-audit` -> `apps/web/src/modules/requests/service.ts`, `apps/web/src/modules/audit/service.ts`, `apps/web/src/modules/timetable/service.ts`, `apps/web/src/app/api/requests/*`, `apps/web/src/app/api/settings/route.ts`

### Member 3 — Frontend, UX & i18n *(Backup: Member 4)*
- **Branches:**
  1. `feat/S-15-calm-ui-and-i18n` -> `packages/ui/`, `packages/i18n/`, `apps/web/src/app/globals.css`, `apps/web/tailwind.config.ts`, `apps/web/src/components/AppShell.tsx`, `apps/web/src/app/login/page.tsx`
  2. `feat/S-04-timetable-builder-ui` -> `apps/web/src/app/(app)/timetables/*` (Weekly Grid, Multi-Major Switcher & Compare View, Quick Available Modules Picker, Weekly/Monthly/Semester Target Stats, A4 Print)
  3. `feat/S-08-approvals-settings-availability` -> `apps/web/src/app/(app)/approvals/*`, `apps/web/src/app/(app)/settings/*`, `apps/web/src/app/(app)/availability/*`, `apps/web/src/app/(app)/structure/*`, `apps/web/src/app/(app)/audit/*`

### Member 4 — DevOps, Attendance & QA *(Backup: Member 3)*
- **Branches:**
  1. `feat/S-19-docker-ci-ops` -> `Dockerfile`, `docker-compose.yml`, `Caddyfile`, `.github/workflows/ci.yml`, `ops/backup.sh`, `ops/restore.sh`, `ops/ensure-local-postgres.py`
  2. `feat/S-13-attendance-and-thresholds` -> `apps/web/src/modules/attendance/service.ts`, `apps/web/src/app/api/attendance/route.ts`, `apps/web/src/app/(app)/attendance/*`, `apps/web/src/app/api/notifications/read/route.ts`
  3. `test/S-19-integration-suite` -> `apps/web/src/modules/workflow.integration.test.ts`, `README.md`

---

## 3. Recommended PR Merge Order (Zero Merge Conflicts)

1. **M1** merges `feat/S-06-db-schema-and-seed` & `feat/S-05-rules-engine` (locks Prisma schema & `@timelab/rules` exports).
2. **M4** merges `feat/S-19-docker-ci-ops` (activates GitHub Actions CI on every subsequent PR!).
3. **M2** merges `feat/S-01-auth-and-rbac`, `feat/S-03-csv-importer`, and `feat/S-07-requests-approvals-audit`.
4. **M3** merges `feat/S-15-calm-ui-and-i18n`, `feat/S-04-timetable-builder-ui`, and `feat/S-08-approvals-settings-availability`.
5. **M4** merges `feat/S-13-attendance-and-thresholds` & `test/S-19-integration-suite`.
6. **M1** verifies `npm run test:coverage` + `npm run build` + `npm run typecheck`, then tags **`git tag v1.0.0 && git push origin v1.0.0`**.
