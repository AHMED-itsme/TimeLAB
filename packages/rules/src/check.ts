import type {
  ModuleBudgetSummary,
  RuleSettings,
  RuleSession,
  ScheduleSnapshot,
  Violation
} from "./types";

export const DEFAULT_RULE_SETTINGS: RuleSettings = {
  defaultMaxHoursDay: 4.0,
  remoteMaxSharePercent: 30,
  tpRemoteAllowed: true,
  roomOptionalWithConfirm: true
};

export function parseTimeToMinutes(hhmm: string): number {
  const parts = hhmm.split(":");
  const h = Number(parts[0] ?? 0);
  const m = Number(parts[1] ?? 0);
  if (Number.isNaN(h) || Number.isNaN(m)) return 0;
  return h * 60 + m;
}

export function formatMinutesAsHours(totalMinutes: number): string {
  const h = Math.floor(totalMinutes / 60);
  const m = Math.round(totalMinutes % 60);
  return m === 0 ? `${h}h` : `${h}h${String(m).padStart(2, "0")}`;
}

function intervalsOverlap(aStart: number, aEnd: number, bStart: number, bEnd: number): boolean {
  return aStart < bEnd && bStart < aEnd;
}

function sessionDurationMinutes(s: RuleSession): number {
  return Math.max(0, parseTimeToMinutes(s.endTime) - parseTimeToMinutes(s.startTime));
}

export function check(
  snapshot: ScheduleSnapshot,
  partialSettings: Partial<RuleSettings> = {}
): Violation[] {
  const settings: RuleSettings = { ...DEFAULT_RULE_SETTINGS, ...partialSettings };
  const violations: Violation[] = [];

  const profMap = new Map(snapshot.professors.map((p) => [p.id, p]));
  const groupMap = new Map(snapshot.groups.map((g) => [g.id, g]));
  const roomMap = new Map(snapshot.rooms.map((r) => [r.id, r]));
  const elementMap = new Map(snapshot.elements.map((e) => [e.id, e]));

  // ---------------- H1: Professor daily AND weekly teaching limits ----------------
  const profDaySessions = new Map<string, RuleSession[]>();
  const profWeekSessions = new Map<string, RuleSession[]>();
  for (const s of snapshot.sessions) {
    const prof = profMap.get(s.professorId);
    if (s.sessionType === "RAT" && prof && !prof.rattrapageCountsTowardLimit) {
      continue;
    }
    const dayKey = `${s.professorId}::${s.weekday}`;
    const dayBucket = profDaySessions.get(dayKey) ?? [];
    dayBucket.push(s);
    profDaySessions.set(dayKey, dayBucket);

    const weekBucket = profWeekSessions.get(s.professorId) ?? [];
    weekBucket.push(s);
    profWeekSessions.set(s.professorId, weekBucket);
  }

  for (const [key, list] of profDaySessions.entries()) {
    const [profId = "", dayStr = "1"] = key.split("::");
    const prof = profMap.get(profId);
    const limitHours = prof?.maxHoursDay ?? settings.defaultMaxHoursDay;
    const limitMinutes = Math.round(limitHours * 60);
    const totalMinutes = list.reduce((acc, s) => acc + sessionDurationMinutes(s), 0);

    if (totalMinutes > limitMinutes) {
      violations.push({
        rule: "H1",
        severity: "error",
        sessionIds: list.map((s) => s.id),
        message: {
          key: "rules.H1.dailyLimitExceeded",
          params: {
            professor: prof?.name ?? profId,
            weekday: Number(dayStr),
            taught: formatMinutesAsHours(totalMinutes),
            limit: formatMinutesAsHours(limitMinutes)
          }
        }
      });
    }
  }

  for (const [profId, list] of profWeekSessions.entries()) {
    const prof = profMap.get(profId);
    if (!prof?.maxHoursWeek || prof.maxHoursWeek <= 0) continue;
    const limitMinutes = Math.round(prof.maxHoursWeek * 60);
    const totalMinutes = list.reduce((acc, s) => acc + sessionDurationMinutes(s), 0);

    if (totalMinutes > limitMinutes) {
      violations.push({
        rule: "H1",
        severity: "error",
        sessionIds: list.map((s) => s.id),
        message: {
          key: "rules.H1.weeklyLimitExceeded",
          params: {
            professor: prof.name,
            taught: formatMinutesAsHours(totalMinutes),
            limit: formatMinutesAsHours(limitMinutes)
          }
        }
      });
    }
  }

  // ---------------- H2: Professor overlap ----------------
  const allProfDay = new Map<string, RuleSession[]>();
  for (const s of snapshot.sessions) {
    const key = `${s.professorId}::${s.weekday}`;
    const bucket = allProfDay.get(key) ?? [];
    bucket.push(s);
    allProfDay.set(key, bucket);
  }

  for (const [key, list] of allProfDay.entries()) {
    const [profId = "", dayStr = "1"] = key.split("::");
    const prof = profMap.get(profId);
    const sorted = [...list].sort(
      (a, b) => parseTimeToMinutes(a.startTime) - parseTimeToMinutes(b.startTime)
    );
    for (let i = 0; i < sorted.length; i++) {
      const a = sorted[i]!;
      const aStart = parseTimeToMinutes(a.startTime);
      const aEnd = parseTimeToMinutes(a.endTime);
      for (let j = i + 1; j < sorted.length; j++) {
        const b = sorted[j]!;
        const bStart = parseTimeToMinutes(b.startTime);
        const bEnd = parseTimeToMinutes(b.endTime);
        if (bStart >= aEnd) break;
        if (intervalsOverlap(aStart, aEnd, bStart, bEnd)) {
          violations.push({
            rule: "H2",
            severity: "error",
            sessionIds: [a.id, b.id],
            message: {
              key: "rules.H2.professorOverlap",
              params: {
                professor: prof?.name ?? profId,
                weekday: Number(dayStr),
                slot: `${a.startTime}–${a.endTime}`
              }
            }
          });
        }
      }
    }
  }

  // ---------------- H3: Group & parent class overlap ----------------
  const classDay = new Map<string, RuleSession[]>();
  for (const s of snapshot.sessions) {
    const grp = groupMap.get(s.groupId);
    const classId = grp?.classId ?? s.classId;
    const key = `${classId}::${s.weekday}`;
    const bucket = classDay.get(key) ?? [];
    bucket.push(s);
    classDay.set(key, bucket);
  }

  for (const [key, list] of classDay.entries()) {
    const [, dayStr = "1"] = key.split("::");
    const sorted = [...list].sort(
      (a, b) => parseTimeToMinutes(a.startTime) - parseTimeToMinutes(b.startTime)
    );
    for (let i = 0; i < sorted.length; i++) {
      const a = sorted[i]!;
      const aStart = parseTimeToMinutes(a.startTime);
      const aEnd = parseTimeToMinutes(a.endTime);
      const grpA = groupMap.get(a.groupId);
      for (let j = i + 1; j < sorted.length; j++) {
        const b = sorted[j]!;
        const bStart = parseTimeToMinutes(b.startTime);
        const bEnd = parseTimeToMinutes(b.endTime);
        if (bStart >= aEnd) break;

        const grpB = groupMap.get(b.groupId);
        // Same subgroup OR either session targets the whole parent class (CM)
        const sharesStudents =
          a.groupId === b.groupId || grpA?.kind === "CM" || grpB?.kind === "CM";

        if (sharesStudents && intervalsOverlap(aStart, aEnd, bStart, bEnd)) {
          violations.push({
            rule: "H3",
            severity: "error",
            sessionIds: [a.id, b.id],
            message: {
              key: "rules.H3.groupOverlap",
              params: {
                group: grpA?.label ?? a.groupId,
                otherGroup: grpB?.label ?? b.groupId,
                weekday: Number(dayStr),
                slot: `${a.startTime}–${a.endTime}`
              }
            }
          });
        }
      }
    }
  }

  // ---------------- H4: Element hour budgets per sessionType ----------------
  // Note: For split TD/TP groups (e.g. G1 and G2 taking the same element's TD),
  // each student cohort's curriculum hours are measured per (element, sessionType, groupId)
  // so scheduling G1 (24.5h) and G2 (24.5h) both fit a 24.5h student curriculum budget!
  const groupTypePlannedMinutes = new Map<string, { minutes: number; sessionIds: string[] }>();
  for (const s of snapshot.sessions) {
    if (s.sessionType === "RAT") continue;
    const key = `${s.elementId}::${s.sessionType}::${s.groupId}`;
    const entry = groupTypePlannedMinutes.get(key) ?? { minutes: 0, sessionIds: [] };
    entry.minutes += sessionDurationMinutes(s) * snapshot.teachingWeeks;
    entry.sessionIds.push(s.id);
    groupTypePlannedMinutes.set(key, entry);
  }

  for (const [key, data] of groupTypePlannedMinutes.entries()) {
    const [elementId = "", sType = "CM", groupId = ""] = key.split("::");
    const el = elementMap.get(elementId);
    if (!el) continue;
    const grp = groupMap.get(groupId);
    const budgetHours =
      sType === "CM" ? el.hoursCm : sType === "TD" ? el.hoursTd : el.hoursTp;
    const plannedHours = Number((data.minutes / 60).toFixed(2));

    if (plannedHours > budgetHours + 0.01) {
      violations.push({
        rule: "H4",
        severity: "error",
        sessionIds: data.sessionIds,
        message: {
          key: "rules.H4.budgetExceeded",
          params: {
            element: el.elementTitle,
            sessionType: sType,
            group: grp?.label ?? groupId,
            planned: plannedHours,
            budget: budgetHours
          }
        }
      });
    }
  }

  // ---------------- H5: Remote share per module (<= X%) & TP remote rule ----------------
  if (!settings.tpRemoteAllowed) {
    for (const s of snapshot.sessions) {
      if (s.isRemote && s.sessionType === "TP") {
        const el = elementMap.get(s.elementId);
        violations.push({
          rule: "H5",
          severity: "error",
          sessionIds: [s.id],
          message: {
            key: "rules.H5.tpRemoteForbidden",
            params: { element: el?.elementTitle ?? s.elementId }
          }
        });
      }
    }
  }

  const moduleBudgets = computeModuleBudgets(snapshot);
  for (const mb of moduleBudgets) {
    if (mb.remoteHours <= 0) continue;
    const remoteSessions = snapshot.sessions
      .filter((s) => s.moduleId === mb.moduleId && s.isRemote)
      .map((s) => s.id);

    if (mb.remoteSharePercent > settings.remoteMaxSharePercent + 0.001) {
      violations.push({
        rule: "H5",
        severity: "error",
        sessionIds: remoteSessions,
        message: {
          key: "rules.H5.remoteCapExceeded",
          params: {
            module: mb.moduleTitle,
            share: Number(mb.remoteSharePercent.toFixed(1)),
            cap: settings.remoteMaxSharePercent
          }
        }
      });
    } else if (
      mb.remoteSharePercent >= settings.remoteMaxSharePercent - 2 &&
      mb.remoteSharePercent <= settings.remoteMaxSharePercent + 0.001
    ) {
      violations.push({
        rule: "H5",
        severity: "warning",
        sessionIds: remoteSessions,
        message: {
          key: "rules.H5.remoteNearCap",
          params: {
            module: mb.moduleTitle,
            share: Number(mb.remoteSharePercent.toFixed(1)),
            cap: settings.remoteMaxSharePercent
          }
        }
      });
    }
  }

  // ---------------- H6: Professor declared availability ----------------
  const avByProf = new Map<string, typeof snapshot.availabilities>();
  for (const av of snapshot.availabilities) {
    const list = avByProf.get(av.professorId) ?? [];
    list.push(av);
    avByProf.set(av.professorId, list);
  }

  for (const s of snapshot.sessions) {
    const profAvs = avByProf.get(s.professorId);
    if (!profAvs || profAvs.length === 0) continue;
    const prof = profMap.get(s.professorId);
    const sStart = parseTimeToMinutes(s.startTime);
    const sEnd = parseTimeToMinutes(s.endTime);

    const hitUnavailable = profAvs.some(
      (av) =>
        av.state === "UNAVAILABLE" &&
        av.weekday === s.weekday &&
        intervalsOverlap(sStart, sEnd, parseTimeToMinutes(av.startTime), parseTimeToMinutes(av.endTime))
    );

    if (hitUnavailable) {
      violations.push({
        rule: "H6",
        severity: "error",
        sessionIds: [s.id],
        message: {
          key: "rules.H6.professorUnavailable",
          params: {
            professor: prof?.name ?? s.professorId,
            weekday: s.weekday,
            slot: `${s.startTime}–${s.endTime}`
          }
        }
      });
    }
  }

  // ---------------- H7: Physical Room overlap, type (LABO for TP) & capacity ----------------
  const roomDay = new Map<string, RuleSession[]>();
  for (const s of snapshot.sessions) {
    if (s.isRemote) continue;
    if (!s.roomId) {
      violations.push({
        rule: "H7",
        severity: settings.roomOptionalWithConfirm ? "warning" : "error",
        sessionIds: [s.id],
        message: {
          key: "rules.H7.roomUnassigned",
          params: { slot: `${s.startTime}–${s.endTime}`, weekday: s.weekday }
        }
      });
      continue;
    }

    const room = roomMap.get(s.roomId);
    const grp = groupMap.get(s.groupId);

    if (room) {
      if (s.sessionType === "TP" && room.type !== "LABO") {
        violations.push({
          rule: "H7",
          severity: "error",
          sessionIds: [s.id],
          message: {
            key: "rules.H7.tpRequiresLab",
            params: { room: room.code, roomType: room.type }
          }
        });
      }
      if (grp && room.capacity < grp.size) {
        violations.push({
          rule: "H7",
          severity: "error",
          sessionIds: [s.id],
          message: {
            key: "rules.H7.capacityExceeded",
            params: { room: room.code, capacity: room.capacity, groupSize: grp.size }
          }
        });
      }
    }

    const key = `${s.roomId}::${s.weekday}`;
    const bucket = roomDay.get(key) ?? [];
    bucket.push(s);
    roomDay.set(key, bucket);
  }

  for (const [key, list] of roomDay.entries()) {
    const [roomId = "", dayStr = "1"] = key.split("::");
    const room = roomMap.get(roomId);
    const sorted = [...list].sort(
      (a, b) => parseTimeToMinutes(a.startTime) - parseTimeToMinutes(b.startTime)
    );
    for (let i = 0; i < sorted.length; i++) {
      const a = sorted[i]!;
      const aStart = parseTimeToMinutes(a.startTime);
      const aEnd = parseTimeToMinutes(a.endTime);
      for (let j = i + 1; j < sorted.length; j++) {
        const b = sorted[j]!;
        const bStart = parseTimeToMinutes(b.startTime);
        const bEnd = parseTimeToMinutes(b.endTime);
        if (bStart >= aEnd) break;
        if (intervalsOverlap(aStart, aEnd, bStart, bEnd)) {
          violations.push({
            rule: "H7",
            severity: "error",
            sessionIds: [a.id, b.id],
            message: {
              key: "rules.H7.roomOverlap",
              params: {
                room: room?.code ?? roomId,
                weekday: Number(dayStr),
                slot: `${a.startTime}–${a.endTime}`
              }
            }
          });
        }
      }
    }
  }

  // ---------------- H8: Active ScheduleMode days & slots (RAT excepted, never Sunday) ----------------
  for (const s of snapshot.sessions) {
    if (s.weekday === 7 || s.weekday === 0) {
      violations.push({
        rule: "H8",
        severity: "error",
        sessionIds: [s.id],
        message: {
          key: "rules.H8.sundayForbidden",
          params: { slot: `${s.startTime}–${s.endTime}` }
        }
      });
      continue;
    }

    if (s.sessionType === "RAT") continue;

    const dayAllowed = snapshot.activeModeDays.includes(s.weekday);
    const slotAllowed = snapshot.activeModeSlots.some(
      (ms) => ms.weekday === s.weekday && ms.startTime === s.startTime && ms.endTime === s.endTime
    );

    if (!dayAllowed || !slotAllowed) {
      violations.push({
        rule: "H8",
        severity: "error",
        sessionIds: [s.id],
        message: {
          key: "rules.H8.outsideActiveGrid",
          params: { weekday: s.weekday, slot: `${s.startTime}–${s.endTime}` }
        }
      });
    }
  }

  return violations;
}

export function computeModuleBudgets(snapshot: ScheduleSnapshot): ModuleBudgetSummary[] {
  const weeks = Math.max(1, snapshot.teachingWeeks || 14);
  const byModule = new Map<string, ModuleBudgetSummary>();

  for (const el of snapshot.elements) {
    const existing = byModule.get(el.moduleId) ?? {
      moduleId: el.moduleId,
      moduleTitle: el.moduleTitle,
      plannedHours: 0,
      budgetHours: 0,
      weeklyPlannedHours: 0,
      weeklyTargetHours: 0,
      monthlyPlannedHours: 0,
      monthlyTargetHours: 0,
      remoteHours: 0,
      remoteSharePercent: 0,
      byType: {
        CM: { planned: 0, budget: 0 },
        TD: { planned: 0, budget: 0 },
        TP: { planned: 0, budget: 0 }
      },
      elements: []
    };
    existing.byType.CM.budget += el.hoursCm;
    existing.byType.TD.budget += el.hoursTd;
    existing.byType.TP.budget += el.hoursTp;
    existing.budgetHours = Number((existing.budgetHours + el.hoursCm + el.hoursTd + el.hoursTp).toFixed(2));
    byModule.set(el.moduleId, existing);
  }

  // Track max planned per (element, sessionType) across subgroups so student-facing module hours match budget
  const elTypeGroupHours = new Map<string, number>();
  const modRemoteGroupHours = new Map<string, number>();

  for (const s of snapshot.sessions) {
    if (s.sessionType === "RAT") continue;
    const hrs = (sessionDurationMinutes(s) / 60) * weeks;
    const key = `${s.elementId}::${s.sessionType}::${s.groupId}`;
    elTypeGroupHours.set(key, (elTypeGroupHours.get(key) ?? 0) + hrs);

    if (s.isRemote) {
      const rKey = `${s.elementId}::${s.sessionType}::${s.groupId}`;
      modRemoteGroupHours.set(rKey, (modRemoteGroupHours.get(rKey) ?? 0) + hrs);
    }
  }

  const elTypeMax = new Map<string, number>();
  for (const [key, hrs] of elTypeGroupHours.entries()) {
    const [elId = "", sType = "CM"] = key.split("::");
    const k2 = `${elId}::${sType}`;
    elTypeMax.set(k2, Math.max(elTypeMax.get(k2) ?? 0, hrs));
  }

  const elTypeRemoteMax = new Map<string, number>();
  for (const [key, hrs] of modRemoteGroupHours.entries()) {
    const [elId = "", sType = "CM"] = key.split("::");
    const k2 = `${elId}::${sType}`;
    elTypeRemoteMax.set(k2, Math.max(elTypeRemoteMax.get(k2) ?? 0, hrs));
  }

  const elMap = new Map(snapshot.elements.map((e) => [e.id, e]));
  for (const [k2, hrs] of elTypeMax.entries()) {
    const [elId = "", sType = "CM"] = k2.split("::");
    const el = elMap.get(elId);
    if (!el) continue;
    const summary = byModule.get(el.moduleId);
    if (!summary) continue;
    if (sType === "CM" || sType === "TD" || sType === "TP") {
      summary.byType[sType].planned = Number((summary.byType[sType].planned + hrs).toFixed(2));
      summary.plannedHours = Number((summary.plannedHours + hrs).toFixed(2));
    }
  }

  for (const [k2, rHrs] of elTypeRemoteMax.entries()) {
    const [elId = ""] = k2.split("::");
    const el = elMap.get(elId);
    if (!el) continue;
    const summary = byModule.get(el.moduleId);
    if (!summary) continue;
    summary.remoteHours = Number((summary.remoteHours + rHrs).toFixed(2));
  }

  // Populate per-element & session-type weekly/monthly/semester targets for quick picking
  for (const el of snapshot.elements) {
    const summary = byModule.get(el.moduleId);
    if (!summary) continue;
    const typeBudgets: Array<{ type: "CM" | "TD" | "TP"; budget: number }> = [
      { type: "CM", budget: el.hoursCm },
      { type: "TD", budget: el.hoursTd },
      { type: "TP", budget: el.hoursTp }
    ];
    for (const tb of typeBudgets) {
      if (tb.budget <= 0) continue;
      const semPlanned = Number((elTypeMax.get(`${el.id}::${tb.type}`) ?? 0).toFixed(2));
      const weeklyPlanned = Number((semPlanned / weeks).toFixed(2));
      const weeklyTarget = Number((tb.budget / weeks).toFixed(2));
      summary.elements.push({
        elementId: el.id,
        elementTitle: el.elementTitle,
        moduleId: el.moduleId,
        moduleTitle: el.moduleTitle,
        sessionType: tb.type,
        weeklyPlanned,
        weeklyTarget,
        monthlyPlanned: Number((weeklyPlanned * 4).toFixed(2)),
        monthlyTarget: Number((weeklyTarget * 4).toFixed(2)),
        semesterPlanned: semPlanned,
        semesterBudget: tb.budget,
        remainingSemester: Number(Math.max(0, tb.budget - semPlanned).toFixed(2))
      });
    }
  }

  for (const summary of byModule.values()) {
    summary.weeklyPlannedHours = Number((summary.plannedHours / weeks).toFixed(2));
    summary.weeklyTargetHours = Number((summary.budgetHours / weeks).toFixed(2));
    summary.monthlyPlannedHours = Number((summary.weeklyPlannedHours * 4).toFixed(2));
    summary.monthlyTargetHours = Number((summary.weeklyTargetHours * 4).toFixed(2));
    const denominator = summary.budgetHours > 0 ? summary.budgetHours : summary.plannedHours;
    summary.remoteSharePercent =
      denominator > 0 ? Number(((summary.remoteHours / denominator) * 100).toFixed(2)) : 0;
  }

  return Array.from(byModule.values());
}
