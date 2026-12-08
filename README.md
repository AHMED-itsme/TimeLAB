# TimeLAB v1.0 — ENSIASD Taroudant Academic Timetabling Platform

Built according to the **TimeLAB Design Package** (`documents/01..05`, `diagrams/d01..d11`, `ui/u00..u09`) for **ENSIASD Taroudant · Université Ibn Zohr**.

---

## Monorepo Architecture (`03-architecture.pdf`)

- `apps/web` — **Next.js 15 (App Router, TypeScript strict)**, Tailwind CSS with **"Calm"** light/dark tokens (`u00`), domain modules (`timetable`, `requests`, `structure`, `attendance`, `audit`), Zod-validated RBAC Route Handlers.
- `packages/rules` (`@timelab/rules`) — Pure TypeScript isomorphic rules engine (`H1`–`H8`, semester hour budgets, remote share cap, and `ALL`/`MAJORITY`/`N` approval policy maths) shared by browser (`< 150 ms`) and server (`≥ 90%` Vitest coverage).
- `packages/db` (`@timelab/db`) — **PostgreSQL 16 + Prisma ORM** schema (24 core entities) and `SDBDIA · CI1 · S1` realistic pilot seed.
- `packages/i18n` (`@timelab/i18n`) — French (`FR`) and English (`EN`) message catalogs.
- `packages/ui` (`@timelab/ui`) — "Calm" design system token definitions (zero gradients, semantic `CM`/`TD`/`TP`/`RAT` tiles).
- `documents/`, `diagrams/`, `ui/` — Complete approved TimeLAB engineering design package.

---

## Quick Local Startup (Zero Docker Required on Windows)

1. **Start Local Portable PostgreSQL 16 (no admin or reboot needed):**
   ```powershell
   python ops/ensure-local-postgres.py
   ```
2. **Push Schema & Seed `SDBDIA · CI1 · S1` Pilot Data:**
   ```powershell
   npm run db:push
   npm run db:seed
   ```
3. **Run Unit & PostgreSQL Integration Tests (`≥ 90%` coverage on `@timelab/rules`):**
   ```powershell
   npm run test:coverage
   ```
4. **Launch Development Server (`http://localhost:3000`):**
   ```powershell
   npm run dev
   ```

---

## Production Deployment (`docker-compose.yml` · Story S-19)

```bash
docker compose up -d --build
# Nightly backup & verified restore drill:
./ops/backup.sh
./ops/restore.sh ./ops/backups/<latest>.sql.gz
```

---

## Pre-Seeded Pilot Accounts (`Password123!`)

| Role | Name | Email | Scope & Capabilities |
| :--- | :--- | :--- | :--- |
| **Coordinator (`SDBDIA`)** | M. Haddou | `m.haddou@ensiasd.ac.ma` | Edit `SDBDIA · CI1` draft grid, live `H1–H8` checks, CSV import, submit Change Requests |
| **Acting Admin (Direction)** | D. Alaoui | `d.alaoui@ensiasd.ac.ma` | Vote/approve requests, edit Rules & Settings (`S-12`), create scoped accounts (`S-01`), Audit Log |
| **Acting Admin (Scolarité)** | S. Bennani | `s.bennani@ensiasd.ac.ma` | Vote/approve requests, manage attendance & absence thresholds |
| **Read-Only Admin** | H. Berrada | `viewer@ensiasd.ac.ma` | Inspect schedules, requests, settings & audit log without voting rights (`S-08`) |
| **Professor** | Pr. A. Benali | `a.benali@ensiasd.ac.ma` | View published schedule, declare weekly availability (`S-17` / `H6`), log P/A/L attendance (`S-13`) |
| **Student (`CI1 · G1`)** | Yassine Chakir | `y.chakir@edu.uiz.ac.ma` | View/print published timetable (`S-10`, `S-18`) & check Art. 3 unjustified absence counter (`S-14`) |
