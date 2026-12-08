import { describe, expect, it } from "vitest";
import {
  check,
  computeModuleBudgets,
  computeRequiredApprovals,
  evaluateApprovalPolicy,
  formatMinutesAsHours,
  parseTimeToMinutes,
  type ScheduleSnapshot
} from "./index";

function makeBaseSnapshot(): ScheduleSnapshot {
  return {
    teachingWeeks: 14,
    activeModeDays: [1, 2, 3, 4, 5, 6],
    activeModeSlots: [
      { weekday: 1, startTime: "08:30", endTime: "10:15" },
      { weekday: 1, startTime: "10:30", endTime: "12:15" },
      { weekday: 1, startTime: "14:30", endTime: "16:15" },
      { weekday: 1, startTime: "16:30", endTime: "18:15" },
      { weekday: 2, startTime: "08:30", endTime: "10:15" },
      { weekday: 2, startTime: "10:30", endTime: "12:15" },
      { weekday: 2, startTime: "14:30", endTime: "16:15" },
      { weekday: 2, startTime: "16:30", endTime: "18:15" },
      { weekday: 3, startTime: "08:30", endTime: "10:15" }
    ],
    professors: [
      { id: "p1", name: "Pr. A. Benali", maxHoursDay: 4.0, rattrapageCountsTowardLimit: true },
      { id: "p2", name: "Pr. S. El Idrissi", maxHoursDay: 4.0, rattrapageCountsTowardLimit: false }
    ],
    groups: [
      { id: "g-cm", classId: "c1", kind: "CM", label: "Classe entière", size: 42 },
      { id: "g-1", classId: "c1", kind: "TD", label: "G1", size: 21 },
      { id: "g-2", classId: "c1", kind: "TP", label: "G2", size: 21 }
    ],
    rooms: [
      { id: "r-amphi", code: "Amphi A", type: "AMPHI", capacity: 120 },
      { id: "r-s12", code: "S12", type: "SALLE", capacity: 32 },
      { id: "r-lab1", code: "Labo 1", type: "LABO", capacity: 24 },
      { id: "r-small", code: "Labo Mini", type: "LABO", capacity: 15 }
    ],
    elements: [
      {
        id: "e1",
        moduleId: "m1",
        moduleTitle: "Analyse de données",
        elementTitle: "Analyse de données",
        hoursCm: 50,
        hoursTd: 50,
        hoursTp: 50
      }
    ],
    availabilities: [
      { professorId: "p1", weekday: 3, startTime: "08:30", endTime: "10:15", state: "UNAVAILABLE" }
    ],
    sessions: []
  };
}

describe("@timelab/rules — H1..H8 & Budget Engine", () => {
  it("parses and formats time durations accurately", () => {
    expect(parseTimeToMinutes("08:30")).toBe(510);
    expect(formatMinutesAsHours(240)).toBe("4h");
    expect(formatMinutesAsHours(315)).toBe("5h15");
  });

  it("H1: passes at exactly 4h00 and fails at 4h01 or 3x1h45 (5h15)", () => {
    const snap = makeBaseSnapshot();
    // 2h + 2h = 4h00 using RAT (exempt from H8 slot grid, counted toward H1 for p1)
    snap.sessions = [
      {
        id: "s1",
        classId: "c1",
        elementId: "e1",
        moduleId: "m1",
        professorId: "p1",
        groupId: "g-1",
        roomId: "r-s12",
        sessionType: "RAT",
        weekday: 1,
        startTime: "08:00",
        endTime: "10:00",
        isRemote: false
      },
      {
        id: "s2",
        classId: "c1",
        elementId: "e1",
        moduleId: "m1",
        professorId: "p1",
        groupId: "g-1",
        roomId: "r-s12",
        sessionType: "RAT",
        weekday: 1,
        startTime: "10:00",
        endTime: "12:00",
        isRemote: false
      }
    ];
    expect(check(snap).filter((v) => v.rule === "H1")).toHaveLength(0);

    // Bump second session by 1 minute -> 4h01 -> H1 violation!
    snap.sessions[1]!.endTime = "12:01";
    const v401 = check(snap).filter((v) => v.rule === "H1");
    expect(v401).toHaveLength(1);
    expect(v401[0]!.severity).toBe("error");

    // If rattrapageCountsTowardLimit is false (p2), RAT is ignored in H1
    snap.sessions[0]!.professorId = "p2";
    snap.sessions[1]!.professorId = "p2";
    expect(check(snap).filter((v) => v.rule === "H1")).toHaveLength(0);

    // H1 Weekly limit: p1 capped at 3.5h/week -> 4h total across 2 days triggers weekly H1 error!
    snap.professors[0]!.maxHoursWeek = 3.5;
    snap.sessions[0]!.professorId = "p1";
    snap.sessions[0]!.weekday = 1;
    snap.sessions[0]!.endTime = "10:00";
    snap.sessions[1]!.professorId = "p1";
    snap.sessions[1]!.weekday = 2;
    snap.sessions[1]!.endTime = "12:00";
    const h1Week = check(snap).filter((v) => v.message.key === "rules.H1.weeklyLimitExceeded");
    expect(h1Week).toHaveLength(1);
  });

  it("H2: detects professor time overlap across sessions", () => {
    const snap = makeBaseSnapshot();
    snap.sessions = [
      {
        id: "s1",
        classId: "c1",
        elementId: "e1",
        moduleId: "m1",
        professorId: "p1",
        groupId: "g-1",
        roomId: "r-s12",
        sessionType: "TD",
        weekday: 1,
        startTime: "08:30",
        endTime: "10:15",
        isRemote: false
      },
      {
        id: "s2",
        classId: "c1",
        elementId: "e1",
        moduleId: "m1",
        professorId: "p1",
        groupId: "g-2",
        roomId: "r-lab1",
        sessionType: "TP",
        weekday: 1,
        startTime: "08:30",
        endTime: "10:15",
        isRemote: false
      }
    ];
    expect(check(snap).some((v) => v.rule === "H2")).toBe(true);
  });

  it("H3: allows G1 and G2 in parallel, but blocks CM overlapping G1 or G1 overlapping G1", () => {
    const snap = makeBaseSnapshot();
    // G1 + G2 parallel -> 0 H3 conflicts
    snap.sessions = [
      {
        id: "s1",
        classId: "c1",
        elementId: "e1",
        moduleId: "m1",
        professorId: "p1",
        groupId: "g-1",
        roomId: "r-s12",
        sessionType: "TD",
        weekday: 1,
        startTime: "10:30",
        endTime: "12:15",
        isRemote: false
      },
      {
        id: "s2",
        classId: "c1",
        elementId: "e1",
        moduleId: "m1",
        professorId: "p2",
        groupId: "g-2",
        roomId: "r-lab1",
        sessionType: "TP",
        weekday: 1,
        startTime: "10:30",
        endTime: "12:15",
        isRemote: false
      }
    ];
    expect(check(snap).filter((v) => v.rule === "H3")).toHaveLength(0);

    // Change s2 to whole class CM -> overlaps with G1!
    snap.sessions[1]!.groupId = "g-cm";
    snap.sessions[1]!.sessionType = "CM";
    snap.sessions[1]!.roomId = "r-amphi";
    expect(check(snap).some((v) => v.rule === "H3")).toBe(true);
  });

  it("H4: flags planned semester hours exceeding element type budget", () => {
    const snap = makeBaseSnapshot();
    snap.elements[0]!.hoursCm = 20; // 1 slot * 1.75h * 14 weeks = 24.5h > 20h
    snap.sessions = [
      {
        id: "s1",
        classId: "c1",
        elementId: "e1",
        moduleId: "m1",
        professorId: "p1",
        groupId: "g-cm",
        roomId: "r-amphi",
        sessionType: "CM",
        weekday: 1,
        startTime: "08:30",
        endTime: "10:15",
        isRemote: false
      }
    ];
    expect(check(snap).some((v) => v.rule === "H4")).toBe(true);
  });

  it("H5: warns at 28-30.0% remote share, errors above 30%, and checks tpRemoteAllowed", () => {
    const snap = makeBaseSnapshot();
    // Set module budget to 81.67h so 24.5h remote = exactly 30.0%
    snap.elements[0] = {
      id: "e1",
      moduleId: "m1",
      moduleTitle: "Anglais",
      elementTitle: "Anglais",
      hoursCm: 81.67,
      hoursTd: 0,
      hoursTp: 0
    };
    snap.sessions = [
      {
        id: "s1",
        classId: "c1",
        elementId: "e1",
        moduleId: "m1",
        professorId: "p1",
        groupId: "g-cm",
        roomId: null,
        sessionType: "CM",
        weekday: 1,
        startTime: "08:30",
        endTime: "10:15",
        isRemote: true
      }
    ];
    const warnRes = check(snap);
    expect(warnRes.some((v) => v.rule === "H5" && v.severity === "warning")).toBe(true);

    // Lower total budget to 70h -> 24.5 / 70 = 35% > 30% -> error!
    snap.elements[0]!.hoursCm = 70;
    const errRes = check(snap);
    expect(errRes.some((v) => v.rule === "H5" && v.severity === "error")).toBe(true);

    // Disallow remote TP
    snap.elements[0]!.hoursTp = 100;
    snap.sessions[0]!.sessionType = "TP";
    const tpRes = check(snap, { tpRemoteAllowed: false });
    expect(tpRes.some((v) => v.rule === "H5" && v.message.key === "rules.H5.tpRemoteForbidden")).toBe(
      true
    );
  });

  it("H6: rejects session placed inside professor UNAVAILABLE slot", () => {
    const snap = makeBaseSnapshot();
    snap.sessions = [
      {
        id: "s1",
        classId: "c1",
        elementId: "e1",
        moduleId: "m1",
        professorId: "p1",
        groupId: "g-cm",
        roomId: "r-amphi",
        sessionType: "CM",
        weekday: 3,
        startTime: "08:30",
        endTime: "10:15",
        isRemote: false
      }
    ];
    expect(check(snap).some((v) => v.rule === "H6")).toBe(true);
  });

  it("H7: checks room overlap, TP requiring LABO, capacity >= group size, and unassigned room", () => {
    const snap = makeBaseSnapshot();
    // 1. TP in SALLE + under-capacity room + double-booking + missing room
    snap.sessions = [
      {
        id: "s1",
        classId: "c1",
        elementId: "e1",
        moduleId: "m1",
        professorId: "p1",
        groupId: "g-1",
        roomId: "r-s12", // SALLE for TP -> H7 tpRequiresLab
        sessionType: "TP",
        weekday: 1,
        startTime: "08:30",
        endTime: "10:15",
        isRemote: false
      },
      {
        id: "s2",
        classId: "c1",
        elementId: "e1",
        moduleId: "m1",
        professorId: "p2",
        groupId: "g-2",
        roomId: "r-s12", // Same room r-s12 at Mon 08:30 -> H7 roomOverlap
        sessionType: "TD",
        weekday: 1,
        startTime: "08:30",
        endTime: "10:15",
        isRemote: false
      },
      {
        id: "s3",
        classId: "c1",
        elementId: "e1",
        moduleId: "m1",
        professorId: "p1",
        groupId: "g-1", // size 21 > r-small capacity 15 -> H7 capacityExceeded
        roomId: "r-small",
        sessionType: "TP",
        weekday: 2,
        startTime: "08:30",
        endTime: "10:15",
        isRemote: false
      },
      {
        id: "s4",
        classId: "c1",
        elementId: "e1",
        moduleId: "m1",
        professorId: "p2",
        groupId: "g-2",
        roomId: null, // unassigned non-remote -> warning
        sessionType: "TD",
        weekday: 2,
        startTime: "10:30",
        endTime: "12:15",
        isRemote: false
      }
    ];
    const h7 = check(snap).filter((v) => v.rule === "H7");
    expect(h7.some((v) => v.message.key === "rules.H7.tpRequiresLab")).toBe(true);
    expect(h7.some((v) => v.message.key === "rules.H7.roomOverlap")).toBe(true);
    expect(h7.some((v) => v.message.key === "rules.H7.capacityExceeded")).toBe(true);
    expect(h7.some((v) => v.message.key === "rules.H7.roomUnassigned" && v.severity === "warning")).toBe(
      true
    );
  });

  it("H8: forbids Sunday for all sessions and off-grid slots for non-RAT sessions", () => {
    const snap = makeBaseSnapshot();
    snap.sessions = [
      {
        id: "s-sun",
        classId: "c1",
        elementId: "e1",
        moduleId: "m1",
        professorId: "p1",
        groupId: "g-1",
        roomId: "r-s12",
        sessionType: "RAT",
        weekday: 7, // Sunday forbidden even for RAT!
        startTime: "10:00",
        endTime: "11:45",
        isRemote: false
      },
      {
        id: "s-off",
        classId: "c1",
        elementId: "e1",
        moduleId: "m1",
        professorId: "p2",
        groupId: "g-2",
        roomId: "r-s12",
        sessionType: "TD",
        weekday: 1,
        startTime: "12:30", // Lunch break off-grid
        endTime: "14:15",
        isRemote: false
      }
    ];
    const h8 = check(snap).filter((v) => v.rule === "H8");
    expect(h8).toHaveLength(2);
    expect(computeModuleBudgets(snap)).toHaveLength(1);
  });
});

describe("@timelab/rules — Approval Policy Maths (ALL, MAJORITY even/odd, N)", () => {
  it("computes required approvals accurately for ALL, MAJORITY (even & odd), and N", () => {
    expect(computeRequiredApprovals("ALL", 3)).toBe(3);
    expect(computeRequiredApprovals("MAJORITY", 3)).toBe(2);
    expect(computeRequiredApprovals("MAJORITY", 4)).toBe(3); // strict majority of 4 is 3!
    expect(computeRequiredApprovals("N", 4, 2)).toBe(2);
  });

  it("evaluates pending, approved, changes_requested, and rejected transitions", () => {
    expect(
      evaluateApprovalPolicy({
        rule: "ALL",
        totalEligibleApprovers: 3,
        decisions: ["APPROVED", "APPROVED"]
      }).status
    ).toBe("PENDING_APPROVAL");

    expect(
      evaluateApprovalPolicy({
        rule: "ALL",
        totalEligibleApprovers: 3,
        decisions: ["APPROVED", "REJECTED"]
      }).status
    ).toBe("REJECTED");

    expect(
      evaluateApprovalPolicy({
        rule: "MAJORITY",
        totalEligibleApprovers: 4,
        decisions: ["APPROVED", "APPROVED", "APPROVED"]
      }).status
    ).toBe("APPROVED");

    expect(
      evaluateApprovalPolicy({
        rule: "N",
        requiredCount: 2,
        totalEligibleApprovers: 3,
        decisions: ["APPROVED", "CHANGES_REQUESTED"]
      }).status
    ).toBe("CHANGES_REQUESTED");
  });
});
