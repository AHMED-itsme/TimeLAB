import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding TimeLAB v1.0 pilot data (ENSIASD Taroudant · SDBDIA CI1 S1)...");

  // Clean existing records in reverse dependency order
  await prisma.attendance.deleteMany();
  await prisma.approval.deleteMany();
  await prisma.changeRequest.deleteMany();
  await prisma.sessionTemplate.deleteMany();
  await prisma.timetableVersion.deleteMany();
  await prisma.teachingAssignment.deleteMany();
  await prisma.availability.deleteMany();
  await prisma.element.deleteMany();
  await prisma.module.deleteMany();
  await prisma.timeSlot.deleteMany();
  await prisma.scheduleMode.deleteMany();
  await prisma.semester.deleteMany();
  await prisma.room.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.auditLog.deleteMany();
  await prisma.roleAssignment.deleteMany();
  await prisma.professorProfile.deleteMany();
  await prisma.user.deleteMany();
  await prisma.group.deleteMany();
  await prisma.academicClass.deleteMany();
  await prisma.filiere.deleteMany();
  await prisma.professorType.deleteMany();
  await prisma.approvalPolicy.deleteMany();
  await prisma.setting.deleteMany();

  const passwordHash = await bcrypt.hash("Password123!", 10);

  // 1. Professor Types (Rules as Data: H1 maxHoursDay = 4h, maxHoursWeek = 12h / 8h)
  const permType = await prisma.professorType.create({
    data: {
      code: "PERMANENT",
      nameFr: "Enseignant permanent",
      nameEn: "Permanent professor",
      maxHoursDay: 4.0,
      maxHoursWeek: 12.0,
      rattrapageCountsTowardLimit: true
    }
  });
  const vacType = await prisma.professorType.create({
    data: {
      code: "VACATAIRE",
      nameFr: "Enseignant vacataire",
      nameEn: "Part-time lecturer",
      maxHoursDay: 4.0,
      maxHoursWeek: 8.0,
      rattrapageCountsTowardLimit: true
    }
  });

  // 2. Approval Policies (Document 04 defaults)
  const publishPolicy = await prisma.approvalPolicy.create({
    data: { changeType: "TIMETABLE_PUBLISH", scopeType: "SCHOOL", rule: "ALL", requiredCount: 3, approverRole: "ADMIN_ACTING" }
  });
  const changePolicy = await prisma.approvalPolicy.create({
    data: { changeType: "TIMETABLE_CHANGE", scopeType: "SCHOOL", rule: "MAJORITY", requiredCount: 2, approverRole: "ADMIN_ACTING" }
  });
  await prisma.approvalPolicy.create({
    data: { changeType: "SETTINGS_CHANGE", scopeType: "SCHOOL", rule: "ALL", requiredCount: 1, approverRole: "DIRECTION" }
  });
  await prisma.approvalPolicy.create({
    data: { changeType: "SCHEDULE_MODE", scopeType: "SCHOOL", rule: "MAJORITY", requiredCount: 2, approverRole: "ADMIN_ACTING" }
  });

  // 3. Configurable Settings (Rules as Data — screen u09)
  const settingsData = [
    {
      key: "remote_max_share_percent",
      value: 30,
      category: "REMOTE",
      labelFr: "Part maximale à distance par module (%)",
      labelEn: "Maximum remote share per module (%)",
      pendingQuestion: "Q30–Q31"
    },
    {
      key: "tp_remote_allowed",
      value: true,
      category: "REMOTE",
      labelFr: "Autoriser les TP à distance",
      labelEn: "Allow remote practical labs (TP)",
      pendingQuestion: "Q31"
    },
    {
      key: "room_optional_with_confirm",
      value: true,
      category: "TIMETABLE",
      labelFr: "Salle optionnelle avec confirmation",
      labelEn: "Room assignment optional with confirmation",
      pendingQuestion: "Q40"
    },
    {
      key: "request_expiry_days",
      value: 7,
      category: "TIMETABLE",
      labelFr: "Expiration des demandes (jours)",
      labelEn: "Change request expiry (days)",
      pendingQuestion: null
    },
    {
      key: "absence_thresholds_hours",
      value: { warning1: 8, warning2: 10, blame: 14, autoRattrapage: 16, discipline: 20 },
      category: "ATTENDANCE",
      labelFr: "Seuils d'heures d'absence non justifiées (Art. 3)",
      labelEn: "Unjustified absence hour thresholds (Art. 3)",
      pendingQuestion: "Q42, Q46"
    },
    {
      key: "late_to_absent_minutes",
      value: 15,
      category: "ATTENDANCE",
      labelFr: "Retard compté comme absence après (minutes)",
      labelEn: "Lateness counted as absent after (minutes)",
      pendingQuestion: "Q44"
    },
    {
      key: "attendance_edit_window_hours",
      value: 48,
      category: "ATTENDANCE",
      labelFr: "Fenêtre de modification des présences (heures)",
      labelEn: "Attendance edit window (hours)",
      pendingQuestion: null
    }
  ];
  for (const s of settingsData) {
    await prisma.setting.create({ data: s });
  }

  // 4. Core Staff Accounts (Admins + Coordinator)
  const alaoui = await prisma.user.create({
    data: {
      email: "d.alaoui@ensiasd.ac.ma",
      passwordHash,
      fullName: "D. Alaoui",
      locale: "en",
      roles: {
        create: [
          { role: "DIRECTION", scopeType: "SCHOOL" },
          { role: "ADMIN_ACTING", scopeType: "SCHOOL" }
        ]
      }
    }
  });

  const bennani = await prisma.user.create({
    data: {
      email: "s.bennani@ensiasd.ac.ma",
      passwordHash,
      fullName: "S. Bennani",
      locale: "en",
      roles: {
        create: [
          { role: "ADMIN_ACTING", scopeType: "SCHOOL" },
          { role: "SCOLARITE", scopeType: "SCHOOL" }
        ]
      }
    }
  });

  const kabbaj = await prisma.user.create({
    data: {
      email: "r.kabbaj@ensiasd.ac.ma",
      passwordHash,
      fullName: "R. Kabbaj",
      locale: "en",
      roles: { create: [{ role: "ADMIN_ACTING", scopeType: "SCHOOL" }] }
    }
  });

  await prisma.user.create({
    data: {
      email: "viewer@ensiasd.ac.ma",
      passwordHash,
      fullName: "H. Berrada (Read-Only)",
      locale: "en",
      roles: { create: [{ role: "ADMIN_VIEWER", scopeType: "SCHOOL" }] }
    }
  });

  const haddou = await prisma.user.create({
    data: {
      email: "m.haddou@ensiasd.ac.ma",
      passwordHash,
      fullName: "M. Haddou",
      locale: "fr"
    }
  });

  // 5. Filieres (5 Engineering Majors)
  const sdbdia = await prisma.filiere.create({
    data: {
      code: "SDBDIA",
      nameFr: "Sciences des Données, Big Data & Intelligence Artificielle",
      nameEn: "Data Science, Big Data & Artificial Intelligence",
      teachingLanguage: "FR",
      coordinatorId: haddou.id
    }
  });
  await prisma.roleAssignment.create({
    data: { userId: haddou.id, role: "COORDINATOR", scopeType: "FILIERE", scopeId: sdbdia.id }
  });

  const deis = await prisma.filiere.create({
    data: {
      code: "DEIS",
      nameFr: "Data Engineering & Intelligent Systems",
      nameEn: "Data Engineering & Intelligent Systems",
      teachingLanguage: "EN",
      coordinatorId: haddou.id
    }
  });
  // M. Haddou coordinates BOTH SDBDIA and DEIS (multi-major coordinator without logging out!)
  await prisma.roleAssignment.create({
    data: { userId: haddou.id, role: "COORDINATOR", scopeType: "FILIERE", scopeId: deis.id }
  });

  const otherFilieres = [
    { code: "SITCN", nameFr: "Sécurité IT et Confiance Numérique", nameEn: "IT Security & Digital Trust", teachingLanguage: "FR" },
    { code: "IL", nameFr: "Ingénierie Logicielle", nameEn: "Software Engineering", teachingLanguage: "FR" },
    { code: "MGSI", nameFr: "Management et Gouvernance des Systèmes d'Information", nameEn: "IS Management & Governance", teachingLanguage: "FR" }
  ];
  for (const f of otherFilieres) {
    await prisma.filiere.create({ data: f });
  }

  // 6. Pilot Class SDBDIA · CI1 & Groups (CM=42, G1=21, G2=21)
  const ci1 = await prisma.academicClass.create({
    data: {
      filiereId: sdbdia.id,
      level: "CI1",
      code: "SDBDIA-CI1",
      label: "SDBDIA · CI1",
      academicYear: "2026-2027",
      size: 42
    }
  });

  const grpCm = await prisma.group.create({ data: { classId: ci1.id, kind: "CM", label: "Classe entière", size: 42 } });
  const grpG1 = await prisma.group.create({ data: { classId: ci1.id, kind: "TD", label: "G1", size: 21 } });
  const grpG2 = await prisma.group.create({ data: { classId: ci1.id, kind: "TP", label: "G2", size: 21 } });

  // Second Class under DEIS (also coordinated by M. Haddou for multi-major switching & comparison!)
  const deisCi1 = await prisma.academicClass.create({
    data: {
      filiereId: deis.id,
      level: "CI1",
      code: "DEIS-CI1",
      label: "DEIS · CI1",
      academicYear: "2026-2027",
      size: 38
    }
  });
  const deisCm = await prisma.group.create({ data: { classId: deisCi1.id, kind: "CM", label: "Full Class", size: 38 } });
  const deisG1 = await prisma.group.create({ data: { classId: deisCi1.id, kind: "TP", label: "G1", size: 19 } });

  // 7. Professors
  async function makeProf(email: string, fullName: string, typeId: string) {
    const u = await prisma.user.create({
      data: {
        email,
        passwordHash,
        fullName,
        locale: "en",
        roles: { create: [{ role: "PROFESSOR", scopeType: "SCHOOL" }] },
        professorProfile: {
          create: { professorTypeId: typeId, department: "Informatique & Mathématiques", teachingLanguages: ["FR", "EN"] }
        }
      },
      include: { professorProfile: true }
    });
    return u.professorProfile!;
  }

  const profBenali = await makeProf("a.benali@ensiasd.ac.ma", "Pr. A. Benali", permType.id);
  const profAmrani = await makeProf("n.amrani@ensiasd.ac.ma", "Pr. N. Amrani", permType.id);
  const profAitLahcen = await makeProf("h.aitlahcen@ensiasd.ac.ma", "Pr. H. Ait Lahcen", vacType.id);
  const profTazi = await makeProf("y.tazi@ensiasd.ac.ma", "Pr. Y. Tazi", permType.id);
  const profElIdrissi = await makeProf("s.elidrissi@ensiasd.ac.ma", "Pr. S. El Idrissi", permType.id);
  const profOuahmane = await makeProf("k.ouahmane@ensiasd.ac.ma", "Pr. K. Ouahmane", permType.id);

  // Sample Professor Availability (H6 & S-17): Pr. Benali unavailable Saturday afternoon
  await prisma.availability.createMany({
    data: [
      { professorId: profBenali.id, weekday: 6, startTime: "14:30", endTime: "16:15", state: "UNAVAILABLE" },
      { professorId: profBenali.id, weekday: 6, startTime: "16:30", endTime: "18:15", state: "UNAVAILABLE" },
      { professorId: profBenali.id, weekday: 1, startTime: "08:30", endTime: "10:15", state: "PREFERRED" }
    ]
  });

  // 8. Students in SDBDIA · CI1
  const student1 = await prisma.user.create({
    data: {
      email: "y.chakir@edu.uiz.ac.ma",
      passwordHash,
      fullName: "Yassine Chakir",
      locale: "en",
      studentClassId: ci1.id,
      studentGroupIds: [grpCm.id, grpG1.id],
      roles: { create: [{ role: "STUDENT", scopeType: "CLASS", scopeId: ci1.id }] }
    }
  });
  const student2 = await prisma.user.create({
    data: {
      email: "s.mansouri@edu.uiz.ac.ma",
      passwordHash,
      fullName: "Salma Mansouri",
      locale: "en",
      studentClassId: ci1.id,
      studentGroupIds: [grpCm.id, grpG1.id],
      roles: { create: [{ role: "STUDENT", scopeType: "CLASS", scopeId: ci1.id }] }
    }
  });
  await prisma.user.create({
    data: {
      email: "o.tahiri@edu.uiz.ac.ma",
      passwordHash,
      fullName: "Omar Tahiri",
      locale: "en",
      studentClassId: ci1.id,
      studentGroupIds: [grpCm.id, grpG2.id],
      roles: { create: [{ role: "STUDENT", scopeType: "CLASS", scopeId: ci1.id }] }
    }
  });

  // 9. Rooms
  const amphiA = await prisma.room.create({ data: { code: "Amphi A", name: "Amphithéâtre A", type: "AMPHI", capacity: 120, equipment: ["Projector", "Audio"] } });
  const amphiB = await prisma.room.create({ data: { code: "Amphi B", name: "Amphithéâtre B", type: "AMPHI", capacity: 100, equipment: ["Projector"] } });
  const s12 = await prisma.room.create({ data: { code: "S12", name: "Salle TD 12", type: "SALLE", capacity: 32, equipment: ["Whiteboard"] } });
  const s14 = await prisma.room.create({ data: { code: "S14", name: "Salle TD 14", type: "SALLE", capacity: 32, equipment: ["Whiteboard"] } });
  const labo1 = await prisma.room.create({ data: { code: "Labo 1", name: "Laboratoire Info 1", type: "LABO", capacity: 24, equipment: ["24 PCs", "Linux/Python"] } });
  const labo2 = await prisma.room.create({ data: { code: "Labo 2", name: "Laboratoire Info 2", type: "LABO", capacity: 24, equipment: ["24 PCs", "GPU"] } });
  await prisma.room.create({ data: { code: "Labo 3", name: "Laboratoire Info 3", type: "LABO", capacity: 24, equipment: ["24 PCs"] } });

  // 10. Semester S1 (14 teaching weeks) & Normal ScheduleMode (Mon-Sat, 4 slots of 1h45 = 105 mins)
  const semS1 = await prisma.semester.create({
    data: {
      academicYear: "2026-2027",
      code: "S1",
      nameFr: "Semestre 1 (Automne)",
      nameEn: "Semester 1 (Fall)",
      startDate: new Date("2026-09-21T00:00:00Z"),
      endDate: new Date("2027-01-10T00:00:00Z"),
      teachingWeeks: 14,
      isActive: true
    }
  });

  const normalMode = await prisma.scheduleMode.create({
    data: { name: "Normal", scopeType: "SCHOOL", days: [1, 2, 3, 4, 5, 6], isActive: true }
  });

  const periods = [
    { startTime: "08:30", endTime: "10:15", order: 1 },
    { startTime: "10:30", endTime: "12:15", order: 2 },
    { startTime: "14:30", endTime: "16:15", order: 3 },
    { startTime: "16:30", endTime: "18:15", order: 4 }
  ];
  for (let day = 1; day <= 6; day++) {
    // Saturday afternoon (order 3, 4) excluded by convention in Normal mode
    for (const p of periods) {
      if (day === 6 && p.order >= 3) continue;
      await prisma.timeSlot.create({
        data: {
          modeId: normalMode.id,
          weekday: day,
          startTime: p.startTime,
          endTime: p.endTime,
          durationMinutes: 105,
          slotOrder: p.order
        }
      });
    }
  }

  // 11. Modules & Elements for SDBDIA CI1 S1 (14 weeks * 1.75h = 24.5h per weekly slot)
  async function makeModuleWithElement(
    code: string,
    titleFr: string,
    titleEn: string,
    hoursCm: number,
    hoursTd: number,
    hoursTp: number
  ) {
    const mod = await prisma.module.create({
      data: {
        filiereId: sdbdia.id,
        classId: ci1.id,
        semesterCode: "S1",
        code,
        titleFr,
        titleEn
      }
    });
    const el = await prisma.element.create({
      data: {
        moduleId: mod.id,
        code: `${code}-E1`,
        titleFr,
        titleEn,
        hoursCm,
        hoursTd,
        hoursTp
      }
    });
    return el;
  }

  const elAnalyse = await makeModuleWithElement("M101", "Analyse de données", "Data Analysis", 24.5, 24.5, 24.5);
  const elBd = await makeModuleWithElement("M102", "Bases de données avancées", "Advanced Databases", 24.5, 24.5, 24.5);
  const elPython = await makeModuleWithElement("M103", "Programmation Python", "Python Programming", 24.5, 0, 24.5);
  const elProba = await makeModuleWithElement("M104", "Probabilités & statistiques", "Probability & Statistics", 24.5, 24.5, 0);
  const elAlgo = await makeModuleWithElement("M105", "Algorithmique avancée", "Advanced Algorithms", 24.5, 24.5, 0);
  const elAnglais = await makeModuleWithElement("M106", "Anglais technique", "Technical English", 24.5, 0, 0);

  // Teaching Assignments
  await prisma.teachingAssignment.createMany({
    data: [
      { elementId: elAnalyse.id, professorId: profBenali.id, groupId: grpCm.id, sessionType: "CM", plannedHours: 24.5 },
      { elementId: elAnalyse.id, professorId: profBenali.id, groupId: grpG1.id, sessionType: "TD", plannedHours: 24.5 },
      { elementId: elAnalyse.id, professorId: profBenali.id, groupId: grpG1.id, sessionType: "TP", plannedHours: 24.5 },
      { elementId: elBd.id, professorId: profElIdrissi.id, groupId: grpCm.id, sessionType: "CM", plannedHours: 24.5 },
      { elementId: elBd.id, professorId: profElIdrissi.id, groupId: grpG1.id, sessionType: "TD", plannedHours: 24.5 },
      { elementId: elBd.id, professorId: profElIdrissi.id, groupId: grpG2.id, sessionType: "TP", plannedHours: 24.5 },
      { elementId: elPython.id, professorId: profTazi.id, groupId: grpCm.id, sessionType: "CM", plannedHours: 24.5 },
      { elementId: elPython.id, professorId: profTazi.id, groupId: grpG2.id, sessionType: "TP", plannedHours: 24.5 },
      { elementId: elProba.id, professorId: profAmrani.id, groupId: grpCm.id, sessionType: "CM", plannedHours: 24.5 },
      { elementId: elProba.id, professorId: profAmrani.id, groupId: grpG1.id, sessionType: "TD", plannedHours: 24.5 },
      { elementId: elAlgo.id, professorId: profOuahmane.id, groupId: grpCm.id, sessionType: "CM", plannedHours: 24.5 },
      { elementId: elAlgo.id, professorId: profOuahmane.id, groupId: grpG1.id, sessionType: "TD", plannedHours: 24.5 },
      { elementId: elAnglais.id, professorId: profAitLahcen.id, groupId: grpCm.id, sessionType: "CM", plannedHours: 24.5 }
    ]
  });

  // 12. Published Timetable Version v1 (100% H1–H8 Compliant!)
  const pubVersion = await prisma.timetableVersion.create({
    data: {
      classId: ci1.id,
      semesterId: semS1.id,
      versionNumber: 1,
      status: "PUBLISHED",
      createdById: haddou.id,
      publishedAt: new Date("2026-12-01T10:00:00Z")
    }
  });

  const s1 = await prisma.sessionTemplate.create({
    data: {
      versionId: pubVersion.id,
      elementId: elAnalyse.id,
      professorId: profBenali.id,
      groupId: grpCm.id,
      roomId: amphiA.id,
      sessionType: "CM",
      weekday: 1,
      startTime: "08:30",
      endTime: "10:15"
    }
  });

  await prisma.sessionTemplate.createMany({
    data: [
      { versionId: pubVersion.id, elementId: elAnalyse.id, professorId: profBenali.id, groupId: grpG1.id, roomId: s12.id, sessionType: "TD", weekday: 1, startTime: "10:30", endTime: "12:15" },
      { versionId: pubVersion.id, elementId: elPython.id, professorId: profTazi.id, groupId: grpG2.id, roomId: labo2.id, sessionType: "TP", weekday: 1, startTime: "10:30", endTime: "12:15" },
      { versionId: pubVersion.id, elementId: elBd.id, professorId: profElIdrissi.id, groupId: grpCm.id, sessionType: "CM", roomId: amphiA.id, weekday: 1, startTime: "14:30", endTime: "16:15" },
      { versionId: pubVersion.id, elementId: elProba.id, professorId: profAmrani.id, groupId: grpCm.id, roomId: amphiB.id, sessionType: "CM", weekday: 2, startTime: "08:30", endTime: "10:15" },
      { versionId: pubVersion.id, elementId: elAlgo.id, professorId: profOuahmane.id, groupId: grpCm.id, roomId: amphiB.id, sessionType: "CM", weekday: 2, startTime: "14:30", endTime: "16:15" },
      { versionId: pubVersion.id, elementId: elBd.id, professorId: profElIdrissi.id, groupId: grpG1.id, roomId: s12.id, sessionType: "TD", weekday: 3, startTime: "10:30", endTime: "12:15" },
      { versionId: pubVersion.id, elementId: elPython.id, professorId: profTazi.id, groupId: grpCm.id, roomId: amphiA.id, sessionType: "CM", weekday: 4, startTime: "08:30", endTime: "10:15" },
      { versionId: pubVersion.id, elementId: elAlgo.id, professorId: profOuahmane.id, groupId: grpG1.id, roomId: s14.id, sessionType: "TD", weekday: 5, startTime: "08:30", endTime: "10:15" },
      { versionId: pubVersion.id, elementId: elProba.id, professorId: profAmrani.id, groupId: grpG1.id, roomId: s12.id, sessionType: "TD", weekday: 5, startTime: "10:30", endTime: "12:15" },
      { versionId: pubVersion.id, elementId: elAnalyse.id, professorId: profBenali.id, groupId: grpG1.id, roomId: labo1.id, sessionType: "TP", weekday: 6, startTime: "08:30", endTime: "10:15" },
      { versionId: pubVersion.id, elementId: elAnglais.id, professorId: profAitLahcen.id, groupId: grpCm.id, roomId: amphiB.id, sessionType: "CM", weekday: 3, startTime: "08:30", endTime: "10:15", isRemote: false }
    ]
  });

  // 13. Editable Draft v2 + Pending Change Request CR-2026-0142 (for Approvals Inbox demo!)
  const draftVersion = await prisma.timetableVersion.create({
    data: {
      classId: ci1.id,
      semesterId: semS1.id,
      versionNumber: 2,
      status: "PENDING",
      basedOnId: pubVersion.id,
      createdById: haddou.id
    }
  });

  const pubSessions = await prisma.sessionTemplate.findMany({ where: { versionId: pubVersion.id } });
  for (const ps of pubSessions) {
    await prisma.sessionTemplate.create({
      data: {
        versionId: draftVersion.id,
        elementId: ps.elementId,
        professorId: ps.professorId,
        groupId: ps.groupId,
        roomId: ps.roomId,
        sessionType: ps.sessionType,
        weekday: ps.weekday,
        startTime: ps.startTime,
        endTime: ps.endTime,
        durationMinutes: ps.durationMinutes,
        isRemote: ps.isRemote
      }
    });
  }
  // Add one extra conflict-free TP BD G2 session in Draft v2
  await prisma.sessionTemplate.create({
    data: {
      versionId: draftVersion.id,
      elementId: elBd.id,
      professorId: profElIdrissi.id,
      groupId: grpG2.id,
      roomId: labo2.id,
      sessionType: "TP",
      weekday: 4,
      startTime: "14:30",
      endTime: "16:15"
    }
  });

  const cr = await prisma.changeRequest.create({
    data: {
      referenceCode: "CR-2026-0142",
      type: "TIMETABLE_CHANGE",
      title: "Mise à jour emploi du temps S1 · SDBDIA CI1 (v2)",
      summary: "Ajout séance TP Bases de données avancées (G2) Jeudi 14:30 · Labo 2 — 0 violation H1–H8.",
      authorId: haddou.id,
      classId: ci1.id,
      semesterId: semS1.id,
      draftVersionId: draftVersion.id,
      baseVersionId: pubVersion.id,
      payload: { addedSessions: 1, modifiedSessions: 0, removedSessions: 0 },
      checkResult: { passed: true, violations: [], warnings: [] },
      policyId: changePolicy.id,
      status: "PENDING_APPROVAL",
      submittedAt: new Date(),
      expiresAt: new Date(Date.now() + 7 * 24 * 3600 * 1000)
    }
  });

  // S. Bennani already approved (1 of 2 majority votes needed!)
  await prisma.approval.create({
    data: {
      requestId: cr.id,
      approverId: bennani.id,
      decision: "APPROVED",
      comment: "Capacité Labo 2 vérifiée (24 postes pour 21 étudiants). Conforme."
    }
  });

  // Also create an editable working DRAFT v3 for Coordinator M. Haddou in the Builder
  const workingDraft = await prisma.timetableVersion.create({
    data: {
      classId: ci1.id,
      semesterId: semS1.id,
      versionNumber: 3,
      status: "DRAFT",
      basedOnId: pubVersion.id,
      createdById: haddou.id
    }
  });
  for (const ps of pubSessions) {
    await prisma.sessionTemplate.create({
      data: {
        versionId: workingDraft.id,
        elementId: ps.elementId,
        professorId: ps.professorId,
        groupId: ps.groupId,
        roomId: ps.roomId,
        sessionType: ps.sessionType,
        weekday: ps.weekday,
        startTime: ps.startTime,
        endTime: ps.endTime,
        durationMinutes: ps.durationMinutes,
        isRemote: ps.isRemote
      }
    });
  }

  // Seed DEIS · CI1 S1 Modules & Published v1 Timetable (demonstrates multi-major comparison & shared campus rooms!)
  const deisMod1 = await prisma.module.create({
    data: {
      filiereId: deis.id,
      classId: deisCi1.id,
      semesterCode: "S1",
      code: "DE101",
      titleFr: "Machine Learning Foundations",
      titleEn: "Machine Learning Foundations"
    }
  });
  const deisEl1 = await prisma.element.create({
    data: { moduleId: deisMod1.id, code: "DE101-E1", titleFr: "Machine Learning Foundations", titleEn: "Machine Learning Foundations", hoursCm: 24.5, hoursTd: 0, hoursTp: 24.5 }
  });
  const deisMod2 = await prisma.module.create({
    data: {
      filiereId: deis.id,
      classId: deisCi1.id,
      semesterCode: "S1",
      code: "DE102",
      titleFr: "Distributed Data Systems",
      titleEn: "Distributed Data Systems"
    }
  });
  const deisEl2 = await prisma.element.create({
    data: { moduleId: deisMod2.id, code: "DE102-E1", titleFr: "Distributed Data Systems", titleEn: "Distributed Data Systems", hoursCm: 24.5, hoursTd: 24.5, hoursTp: 0 }
  });

  const deisPub = await prisma.timetableVersion.create({
    data: {
      classId: deisCi1.id,
      semesterId: semS1.id,
      versionNumber: 1,
      status: "PUBLISHED",
      createdById: haddou.id,
      publishedAt: new Date("2026-12-01T10:30:00Z")
    }
  });
  await prisma.sessionTemplate.createMany({
    data: [
      { versionId: deisPub.id, elementId: deisEl1.id, professorId: profTazi.id, groupId: deisCm.id, roomId: amphiB.id, sessionType: "CM", weekday: 1, startTime: "08:30", endTime: "10:15" },
      { versionId: deisPub.id, elementId: deisEl1.id, professorId: profTazi.id, groupId: deisG1.id, roomId: labo1.id, sessionType: "TP", weekday: 2, startTime: "10:30", endTime: "12:15" },
      { versionId: deisPub.id, elementId: deisEl2.id, professorId: profElIdrissi.id, groupId: deisCm.id, roomId: amphiA.id, sessionType: "CM", weekday: 2, startTime: "08:30", endTime: "10:15" },
      { versionId: deisPub.id, elementId: deisEl2.id, professorId: profElIdrissi.id, groupId: deisG1.id, roomId: s14.id, sessionType: "TD", weekday: 4, startTime: "10:30", endTime: "12:15" }
    ]
  });

  // 14. Sample Attendance records for Student Yassine Chakir (5 absences * 1.75h = 8.75h -> triggers 8h 1st warning!)
  const pastDates = ["2026-10-12", "2026-10-19", "2026-10-26", "2026-11-02", "2026-11-09"];
  for (const d of pastDates) {
    await prisma.attendance.create({
      data: {
        sessionTemplateId: s1.id,
        sessionDate: new Date(`${d}T08:30:00Z`),
        studentId: student1.id,
        status: "ABSENT",
        minutesLate: 0,
        isJustified: false,
        loggedById: haddou.id,
        editableUntil: new Date(Date.now() + 48 * 3600 * 1000)
      }
    });
  }
  await prisma.attendance.create({
    data: {
      sessionTemplateId: s1.id,
      sessionDate: new Date("2026-11-16T08:30:00Z"),
      studentId: student2.id,
      status: "PRESENT",
      minutesLate: 0,
      isJustified: false,
      loggedById: haddou.id,
      editableUntil: new Date(Date.now() + 48 * 3600 * 1000)
    }
  });

  // 15. Notifications & Append-Only Audit Log entries
  await prisma.notification.createMany({
    data: [
      {
        userId: alaoui.id,
        type: "APPROVAL_REQUIRED",
        titleFr: "Approbation requise · CR-2026-0142",
        titleEn: "Approval required · CR-2026-0142",
        bodyFr: "M. Haddou a soumis la version v2 de SDBDIA · CI1 · S1.",
        bodyEn: "M. Haddou submitted v2 of SDBDIA · CI1 · S1.",
        linkUrl: "/approvals"
      },
      {
        userId: kabbaj.id,
        type: "APPROVAL_REQUIRED",
        titleFr: "Approbation requise · CR-2026-0142",
        titleEn: "Approval required · CR-2026-0142",
        bodyFr: "M. Haddou a soumis la version v2 de SDBDIA · CI1 · S1.",
        bodyEn: "M. Haddou submitted v2 of SDBDIA · CI1 · S1.",
        linkUrl: "/approvals"
      }
    ]
  });

  await prisma.auditLog.createMany({
    data: [
      {
        actorId: haddou.id,
        action: "TIMETABLE_PUBLISHED",
        entityType: "TimetableVersion",
        entityId: pubVersion.id,
        beforeState: { status: "APPROVED" },
        afterState: { status: "PUBLISHED", versionNumber: 1, policy: publishPolicy.rule }
      },
      {
        actorId: haddou.id,
        action: "CHANGE_REQUEST_SUBMITTED",
        entityType: "ChangeRequest",
        entityId: cr.id,
        beforeState: { status: "DRAFT" },
        afterState: { status: "PENDING_APPROVAL", referenceCode: "CR-2026-0142" }
      },
      {
        actorId: bennani.id,
        action: "CHANGE_REQUEST_VOTE",
        entityType: "Approval",
        entityId: cr.id,
        beforeState: { votes: 0 },
        afterState: { decision: "APPROVED", votes: 1 }
      }
    ]
  });

  console.log("Seed complete! Demo accounts (all use password: Password123!):");
  console.log("  Coordinator (SDBDIA): m.haddou@ensiasd.ac.ma");
  console.log("  Acting Admin (Dir):   d.alaoui@ensiasd.ac.ma");
  console.log("  Acting Admin (Scol):  s.bennani@ensiasd.ac.ma");
  console.log("  Read-Only Admin:      viewer@ensiasd.ac.ma");
  console.log("  Professor:            a.benali@ensiasd.ac.ma");
  console.log("  Student:              y.chakir@edu.uiz.ac.ma");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
