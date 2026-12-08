export type RuleId = "H1" | "H2" | "H3" | "H4" | "H5" | "H6" | "H7" | "H8";
export type ViolationSeverity = "error" | "warning";
export type SessionKind = "CM" | "TD" | "TP" | "RAT";
export type RoomKind = "AMPHI" | "SALLE" | "LABO";
export type GroupKind = "CM" | "TD" | "TP";
export type AvailabilityState = "PREFERRED" | "AVAILABLE" | "UNAVAILABLE";

export interface RuleSession {
  id: string;
  classId: string;
  elementId: string;
  moduleId: string;
  professorId: string;
  groupId: string;
  roomId: string | null;
  sessionType: SessionKind;
  weekday: number; // 1 = Mon .. 6 = Sat, 7 = Sun
  startTime: string; // "HH:MM"
  endTime: string; // "HH:MM"
  isRemote: boolean;
}

export interface RuleProfessor {
  id: string;
  name: string;
  maxHoursDay: number;
  maxHoursWeek?: number | null;
  rattrapageCountsTowardLimit: boolean;
}

export interface RuleGroup {
  id: string;
  classId: string;
  kind: GroupKind;
  label: string;
  size: number;
}

export interface RuleRoom {
  id: string;
  code: string;
  type: RoomKind;
  capacity: number;
}

export interface RuleElementBudget {
  id: string;
  moduleId: string;
  moduleTitle: string;
  elementTitle: string;
  hoursCm: number;
  hoursTd: number;
  hoursTp: number;
}

export interface RuleAvailabilitySlot {
  professorId: string;
  weekday: number;
  startTime: string;
  endTime: string;
  state: AvailabilityState;
}

export interface RuleModeSlot {
  weekday: number;
  startTime: string;
  endTime: string;
}

export interface ScheduleSnapshot {
  teachingWeeks: number;
  activeModeDays: number[];
  activeModeSlots: RuleModeSlot[];
  sessions: RuleSession[];
  professors: RuleProfessor[];
  groups: RuleGroup[];
  rooms: RuleRoom[];
  elements: RuleElementBudget[];
  availabilities: RuleAvailabilitySlot[];
}

export interface RuleSettings {
  defaultMaxHoursDay: number; // default 4.0
  remoteMaxSharePercent: number; // default 30
  tpRemoteAllowed: boolean; // default true
  roomOptionalWithConfirm: boolean; // default true
}

export interface Violation {
  rule: RuleId;
  severity: ViolationSeverity;
  sessionIds: string[];
  message: {
    key: string;
    params: Record<string, string | number>;
  };
}

export interface ElementTypeBudgetItem {
  elementId: string;
  elementTitle: string;
  moduleId: string;
  moduleTitle: string;
  sessionType: "CM" | "TD" | "TP";
  weeklyPlanned: number;
  weeklyTarget: number;
  monthlyPlanned: number;
  monthlyTarget: number;
  semesterPlanned: number;
  semesterBudget: number;
  remainingSemester: number;
}

export interface ModuleBudgetSummary {
  moduleId: string;
  moduleTitle: string;
  plannedHours: number;
  budgetHours: number;
  weeklyPlannedHours: number;
  weeklyTargetHours: number;
  monthlyPlannedHours: number;
  monthlyTargetHours: number;
  remoteHours: number;
  remoteSharePercent: number;
  byType: {
    CM: { planned: number; budget: number };
    TD: { planned: number; budget: number };
    TP: { planned: number; budget: number };
  };
  elements: ElementTypeBudgetItem[];
}
