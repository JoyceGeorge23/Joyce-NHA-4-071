const Advisor = require("../models/Advisor");
const Student = require("../models/Student");
const AdvisingSession = require("../models/AdvisingSession");
const Enrollment = require("../models/Enrollment");
const Attendance = require("../models/Attendance");
const Course = require("../models/Course");
const Complaint = require("../models/Complaint");
const Notification = require("../models/Notification");

async function buildAttendanceMap(studentIds) {
  if (!studentIds || studentIds.length === 0) return new Map();
  const idSet = new Set(studentIds.map((id) => id.toString()));
  const attDocs = await Attendance.find({
    "records.studentId": { $in: studentIds },
  }).lean();

  const stats = new Map();
  for (const doc of attDocs) {
    for (const rec of doc.records || []) {
      const sid = rec.studentId?.toString();
      if (!sid || !idSet.has(sid)) continue;
      if (!stats.has(sid)) stats.set(sid, { total: 0, attended: 0 });
      const cur = stats.get(sid);
      cur.total += 1;
      if (rec.status === "present" || rec.status === "late") {
        cur.attended += 1;
      }
    }
  }
  return stats;
}

function evaluateRisk(gpa, attStat) {
  const numGpa = typeof gpa === "number" ? gpa : 0;
  const hasAtt = attStat && attStat.total > 0;
  const attRate = hasAtt ? Math.round((attStat.attended / attStat.total) * 100) : null;

  const lowGpaCritical = numGpa > 0 && numGpa < 2.0;
  const lowGpaWarning = numGpa >= 2.0 && numGpa < 2.3;
  const lowAttendance = attRate !== null && attStat.total >= 3 && attRate < 75;

  if (!lowGpaCritical && !lowGpaWarning && !lowAttendance) {
    return { isAtRisk: false, severity: "healthy", riskReason: "Good Standing", attendanceRate: attRate };
  }

  const reasons = [];
  if (lowGpaCritical) reasons.push(`Low GPA (${numGpa.toFixed(2)})`);
  else if (lowGpaWarning) reasons.push(`Borderline GPA (${numGpa.toFixed(2)})`);
  if (lowAttendance) reasons.push(`Low Attendance (${attRate}%)`);

  const severity = lowGpaCritical || (attRate !== null && attRate < 65) ? "critical" : "warning";
  return {
    isAtRisk: true,
    severity,
    riskReason: reasons.join(" • "),
    attendanceRate: attRate,
  };
}

exports.updateProfile = async (advisorUserId, updateData) => {
  const advisor = await Advisor.findOneAndUpdate(
    { userId: advisorUserId },
    updateData,
    { returnDocument: "after", runValidators: true },
  );
  if (!advisor) throw new Error("Advisor profile not found");
  return await exports.getProfile(advisorUserId);
};

exports.getProfile = async (advisorUserId) => {
  const advisor = await Advisor.findOne({ userId: advisorUserId })
    .populate("userId", "name email universityId")
    .populate("departmentId", "name code");

  if (!advisor) throw new Error("Advisor profile not found");

  return {
    _id: advisor._id,
    userId: advisor.userId._id,
    name: advisor.userId.name,
    email: advisor.userId.email,
    universityId: advisor.userId.universityId,
    departmentId: advisor.departmentId?._id,
    departmentName: advisor.departmentId?.name,
    title: advisor.title,
  };
};

exports.getDashboard = async (advisorUserId) => {
  const advisor = await Advisor.findOne({ userId: advisorUserId })
    .populate("userId", "name email universityId")
    .populate("departmentId", "name code");
  if (!advisor) throw new Error("Advisor profile not found");

  const [advisees, recentSessions, openComplaints] = await Promise.all([
    Student.find({ advisorId: advisor._id })
      .populate("userId", "name universityId email")
      .populate("departmentId", "name code")
      .sort({ GPA: 1 }),
    AdvisingSession.find({ advisorId: advisor._id })
      .populate({
        path: "studentId",
        populate: { path: "userId", select: "name universityId" },
      })
      .populate("semesterId", "name code")
      .sort({ createdAt: -1 })
      .limit(12),
    Complaint.find({
      adminId: advisorUserId,
      status: { $in: ["pending", "in_progress"] },
    })
      .populate({
        path: "studentId",
        populate: { path: "userId", select: "name universityId" },
      })
      .sort({ createdAt: -1 })
      .limit(10),
  ]);

  const totalAdvisees = advisees.length;
  const attMap = await buildAttendanceMap(advisees.map((s) => s._id));

  const atRiskStudents = [];
  for (const s of advisees) {
    const risk = evaluateRisk(s.GPA, attMap.get(s._id.toString()));
    if (risk.isAtRisk) {
      atRiskStudents.push({
        _id: s._id,
        name: s.userId?.name || "Student",
        universityId: s.userId?.universityId || "",
        email: s.userId?.email || "",
        departmentName: s.departmentId?.name || s.program || "General",
        GPA: s.GPA,
        level: s.level,
        attendanceRate: risk.attendanceRate,
        severity: risk.severity,
        riskReason: risk.riskReason,
      });
    }
  }

  const atRiskAdvisees = atRiskStudents.length;
  const upcomingSessions = recentSessions.filter((s) =>
    ["pending", "scheduled"].includes(s.status),
  );
  const pendingSessionsCount = recentSessions.filter(
    (s) => s.status === "pending",
  ).length;
  const upcomingSessionsCount = upcomingSessions.length;

  return {
    advisorName: advisor.userId?.name || "Advisor",
    departmentName: advisor.departmentId?.name || "",
    totalAdvisees,
    atRiskAdvisees,
    openComplaintsCount: openComplaints.length,
    pendingSessionsCount,
    upcomingSessionsCount,
    metrics: {
      totalAdvisees,
      atRiskCount: atRiskAdvisees,
      auditCompletionPercent: totalAdvisees > 0 ? 100 : 0,
      avgResponseHours: 4,
    },
    atRiskStudents,
    todaysSessions: recentSessions.slice(0, 6).map((s) => ({
      _id: s._id,
      studentId: s.studentId?._id || null,
      studentName: s.studentId?.userId?.name || "Student",
      universityId: s.studentId?.userId?.universityId || "",
      semester: s.semesterId?.name || s.semesterId?.code || "",
      notes: s.notes || "",
      status: s.status,
      createdAt: s.createdAt,
    })),
    alerts: openComplaints.map((c) => ({
      _id: c._id,
      subject: c.subject,
      description: c.description || "",
      status: c.status,
      studentName: c.studentId?.userId?.name || "Student",
      universityId: c.studentId?.userId?.universityId || "",
      createdAt: c.createdAt,
    })),
    insights: [],
  };
};

exports.getStudents = async (advisorUserId, page = 1, limit = 20) => {
  const advisor = await Advisor.findOne({ userId: advisorUserId });
  if (!advisor) throw new Error("Advisor profile not found");

  const skip = (page - 1) * limit;

  const [studentDocs, total] = await Promise.all([
    Student.find({ advisorId: advisor._id })
      .populate("userId", "name universityId email")
      .populate("departmentId", "name code")
      .skip(skip)
      .limit(limit)
      .sort({ GPA: 1, createdAt: -1 }),
    Student.countDocuments({ advisorId: advisor._id }),
  ]);

  const attMap = await buildAttendanceMap(studentDocs.map((s) => s._id));

  const students = studentDocs.map((s) => {
    const risk = evaluateRisk(s.GPA, attMap.get(s._id.toString()));
    return {
      ...s.toObject(),
      name: s.userId?.name || "Unknown",
      universityId: s.userId?.universityId || "",
      email: s.userId?.email || "",
      departmentName: s.departmentId?.name || s.program || "General",
      attendanceRate: risk.attendanceRate,
      isAtRisk: risk.isAtRisk,
      severity: risk.severity,
      riskReason: risk.riskReason,
    };
  });

  return {
    students,
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit),
    },
  };
};

exports.createSession = async (advisorUserId, sessionData) => {
  const { studentId, semesterId, notes } = sessionData;

  const advisor = await Advisor.findOne({ userId: advisorUserId }).populate("userId", "name");
  if (!advisor) throw new Error("Advisor profile not found");

  const session = await AdvisingSession.create({
    studentId,
    advisorId: advisor._id,
    semesterId,
    notes: notes || "",
    status: "scheduled",
  });

  const stu = await Student.findById(studentId).select("userId");
  if (stu?.userId) {
    try {
      await Notification.create({
        userId: stu.userId,
        type: "academic",
        title: "New Advising Session Scheduled",
        message: `${advisor.userId?.name || "Your advisor"} scheduled an advising session with you.`,
        read: false,
      });
    } catch (_) {}
  }

  return session;
};

exports.getSessions = async (advisorUserId, query = {}) => {
  const advisor = await Advisor.findOne({ userId: advisorUserId });
  if (!advisor) throw new Error("Advisor profile not found");

  const filter = { advisorId: advisor._id };

  if (query.studentId) {
    filter.studentId = query.studentId;
  }

  const sessions = await AdvisingSession.find(filter)
    .populate({ path: "studentId", populate: { path: "userId", select: "name universityId" } })
    .populate("semesterId", "name code")
    .sort({ createdAt: -1 });

  return sessions;
};

exports.updateSession = async (advisorUserId, sessionId, updateData) => {
  const advisor = await Advisor.findOne({ userId: advisorUserId }).populate("userId", "name");
  if (!advisor) throw new Error("Advisor profile not found");

  const session = await AdvisingSession.findOne({
    _id: sessionId,
    advisorId: advisor._id,
  });

  if (!session) throw new Error("Session not found or not authorized");

  if (updateData.notes !== undefined) session.notes = updateData.notes;
  if (updateData.status !== undefined) session.status = updateData.status;

  await session.save();

  if (updateData.status) {
    const stu = await Student.findById(session.studentId).select("userId");
    if (stu?.userId) {
      try {
        await Notification.create({
          userId: stu.userId,
          type: "academic",
          title: "Advising Session Updated",
          message: `Your advising session with ${advisor.userId?.name || "your advisor"} is now marked as ${updateData.status}.`,
          read: false,
        });
      } catch (_) {}
    }
  }

  return session;
};

exports.getStudentProgress = async (advisorUserId, studentId) => {
  const advisor = await Advisor.findOne({ userId: advisorUserId });
  if (!advisor) throw new Error("Advisor profile not found");

  const student = await Student.findById(studentId)
    .populate("userId", "name email universityId")
    .populate("departmentId", "name code");

  if (!student) throw new Error("Student not found");
  if (student.advisorId?.toString() !== advisor._id.toString()) {
    throw new Error("This student is not assigned to you");
  }

  const enrollments = await Enrollment.find({ studentId: student._id })
    .populate("courseId", "code name credits")
    .sort({ createdAt: -1 });

  const attendanceRecords = await Attendance.find({
    "records.studentId": student._id,
  })
    .select("offeringId date records.$")
    .sort({ date: -1 });

  const attendanceSummary = attendanceRecords.map((record) => ({
    date: record.date,
    status: record.records[0]?.status || "unknown",
  }));

  const completedCourses = enrollments.filter(
    (e) => e.status === "completed" && e.grade,
  );
  const totalCredits = completedCourses.reduce(
    (sum, e) => sum + (e.courseId?.credits || 0),
    0,
  );

  return {
    student: {
      _id: student._id,
      name: student.userId?.name,
      email: student.userId?.email,
      universityId: student.userId?.universityId,
      GPA: student.GPA,
      level: student.level,
      departmentName: student.departmentId?.name,
    },
    enrollments: enrollments.map((e) => ({
      _id: e._id,
      courseCode: e.courseId?.code,
      courseName: e.courseId?.name,
      credits: e.courseId?.credits,
      status: e.status,
      grade: e.grade,
    })),
    attendanceSummary,
    totalCreditsEarned: totalCredits,
    completedCoursesCount: completedCourses.length,
  };
};

exports.getGraduationAudit = async (advisorUserId, studentId) => {
  const advisor = await Advisor.findOne({ userId: advisorUserId });
  if (!advisor) throw new Error("Advisor profile not found");

  const student = await Student.findById(studentId)
    .populate("userId", "name universityId")
    .populate("departmentId", "name");

  if (!student) throw new Error("Student not found");
  if (student.advisorId?.toString() !== advisor._id.toString()) {
    throw new Error("This student is not assigned to you");
  }

  const totalRequired = await Course.countDocuments({
    departmentId: student.departmentId?._id,
  });

  const completedEnrollments = await Enrollment.find({
    studentId: student._id,
    status: "completed",
    grade: { $ne: null },
  }).populate("courseId", "code name credits");

  const completedCourses = completedEnrollments.map((e) => ({
    code: e.courseId?.code,
    name: e.courseId?.name,
    credits: e.courseId?.credits,
    grade: e.grade,
  }));

  const totalCompletedCredits = completedCourses.reduce(
    (sum, c) => sum + (c.credits || 0),
    0,
  );

  return {
    studentName: student.userId?.name,
    universityId: student.userId?.universityId,
    departmentName: student.departmentId?.name,
    totalRequiredCourses: totalRequired,
    completedCourses,
    completedCount: completedCourses.length,
    totalRequiredCredits: totalRequired * 3,
    completedCredits: totalCompletedCredits,
    progress:
      totalRequired > 0
        ? Math.round((completedCourses.length / totalRequired) * 100)
        : 0,
  };
};

exports.getIssues = async (advisorUserId, page = 1, limit = 20) => {
  const advisor = await Advisor.findOne({ userId: advisorUserId });
  if (!advisor) throw new Error("Advisor profile not found");

  const skip = (page - 1) * limit;

  const [complaints, total] = await Promise.all([
    Complaint.find({ adminId: advisorUserId })
      .populate({
        path: "studentId",
        populate: { path: "userId", select: "name universityId email" },
      })
      .skip(skip)
      .limit(limit)
      .sort({ createdAt: -1 }),
    Complaint.countDocuments({ adminId: advisorUserId }),
  ]);

  return {
    complaints,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  };
};

exports.updateIssue = async (advisorUserId, issueId, updateData) => {
  const advisor = await Advisor.findOne({ userId: advisorUserId });
  if (!advisor) throw new Error("Advisor profile not found");

  const complaint = await Complaint.findOne({
    _id: issueId,
    adminId: advisorUserId,
  });

  if (!complaint) throw new Error("Issue not found or not assigned to you");

  if (updateData.status) {
    if (!["pending", "in_progress", "resolved", "rejected"].includes(updateData.status)) {
      throw new Error("Invalid status value");
    }
    complaint.status = updateData.status;
  }

  await complaint.save();

  if (updateData.status) {
    const stu = await Student.findById(complaint.studentId).select("userId");
    if (stu?.userId) {
      try {
        await Notification.create({
          userId: stu.userId,
          type: "info",
          title: "Complaint Status Updated",
          message: `Your issue "${complaint.subject}" has been marked as ${updateData.status.replace("_", " ")}.`,
          read: false,
        });
      } catch (_) {}
    }
  }

  return complaint;
};
