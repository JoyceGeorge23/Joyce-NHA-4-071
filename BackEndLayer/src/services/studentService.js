const Student = require("../models/Student");
const User = require("../models/User");
const Enrollment = require("../models/Enrollment");
const Complaint = require("../models/Complaint");
const Payment = require("../models/Payment");
const CourseOffering = require("../models/CourseOffering");
const Semester = require("../models/Semester");
const Notification = require("../models/Notification");
const Attendance = require("../models/Attendance");
const Exam = require("../models/Exam");
const StudyPlan = require("../models/StudyPlan");
const AdvisingSession = require("../models/AdvisingSession");
const SemesterRegistration = require("../models/SemesterRegistration");
const Setting = require("../models/Setting");
const universityService = require("./universityService");

const GRADE_POINTS = { "A": 4.0, "A-": 3.7, "B+": 3.3, "B": 3.0, "B-": 2.7, "C+": 2.3, "C": 2.0, "C-": 1.7, "D+": 1.3, "D": 1.0, "F": 0.0 };

const computeGPA = async (studentId) => {
  const enrollments = await Enrollment.find({
    studentId,
    status: { $in: ["completed", "enrolled"] },
    grade: { $ne: null },
  }).populate("courseId", "credits");
  let totalPoints = 0;
  let totalCredits = 0;
  for (const e of enrollments) {
    const gp = GRADE_POINTS[e.grade];
    const cr = e.courseId?.credits || 0;
    if (gp !== undefined && cr > 0) {
      totalPoints += gp * cr;
      totalCredits += cr;
    }
  }
  return totalCredits > 0 ? Math.round((totalPoints / totalCredits) * 100) / 100 : 0;
};

const getStudentDoc = async (studentUserId) => {
  const student = await Student.findOne({ userId: studentUserId });
  if (!student) throw new Error("Student profile not found");
  return student;
};

exports.getProfile = async (studentUserId) => {
  const student = await Student.findOne({ userId: studentUserId }).populate(
    "departmentId",
    "name code",
  );
  if (!student) throw new Error("Student profile not found");
  const user = await User.findById(studentUserId);
  const gpa = await computeGPA(student._id);
  return {
    _id: student._id,
    userId: user._id,
    departmentId: student.departmentId?._id || null,
    advisorId: student.advisorId,
    GPA: gpa,
    level: student.level,
    name: user.name,
    email: user.email,
    universityId: user.universityId,
    departmentName: student.departmentId?.name || null,
    program: student.program,
  };
};

exports.updateProfile = async (studentUserId, updateData) => {
  const { name, ...studentData } = updateData;

  if (name !== undefined) {
    await User.findByIdAndUpdate(studentUserId, { name }, { runValidators: true });
  }

  if (Object.keys(studentData).length > 0) {
    await Student.findOneAndUpdate(
      { userId: studentUserId },
      studentData,
      { returnDocument: "after", runValidators: true },
    );
  }

  return await exports.getProfile(studentUserId);
};

exports.getSettings = async (studentUserId) => {
  const student = await getStudentDoc(studentUserId);
  return student.settings;
};

exports.updateSettings = async (studentUserId, settingsData) => {
  const student = await Student.findOneAndUpdate(
    { userId: studentUserId },
    { settings: settingsData },
    { returnDocument: "after", runValidators: true },
  );
  if (!student) throw new Error("Student profile not found");
  return student.settings;
};

exports.getDashboard = async (studentUserId) => {
  const student = await Student.findOne({ userId: studentUserId }).populate(
    "departmentId",
    "name",
  );
  if (!student) throw new Error("Student profile not found");
  const currentSemester = await universityService.getCurrentSemester();
  const [
    user,
    enrolledCoursesCount,
    pendingPaymentsCount,
    openComplaintsCount,
    enrollments,
    completedEnrollments,
  ] = await Promise.all([
    User.findById(studentUserId).select("name"),
    Enrollment.countDocuments({ studentId: student._id, status: "enrolled" }),
    Payment.countDocuments({ studentId: student._id, status: "pending" }),
    Complaint.countDocuments({
      studentId: student._id,
      status: { $in: ["pending", "in_progress"] },
    }),
    Enrollment.find({ studentId: student._id, status: "enrolled" }).populate(
      "courseId",
      "code name credits",
    ),
    Enrollment.find({
      studentId: student._id,
      status: "completed",
      grade: { $ne: null },
    })
      .populate("courseId", "credits")
      .populate({
        path: "offeringId",
        select: "semesterId",
        populate: { path: "semesterId", select: "name startDate" },
      }),
  ]);

  const offeringIds = enrollments.map((e) => e.offeringId).filter(Boolean);
  const attendanceDocs = offeringIds.length
    ? await Attendance.find({
        offeringId: { $in: offeringIds },
        "records.studentId": student._id,
      })
    : [];

  const totalCreditsEarned = completedEnrollments.reduce(
    (sum, e) => sum + (e.courseId?.credits || 0),
    0,
  );

  const semTrendMap = {};
  for (const e of completedEnrollments) {
    const sem = e.offeringId?.semesterId;
    const gp = GRADE_POINTS[e.grade];
    const cr = e.courseId?.credits || 0;
    if (!sem || gp === undefined || cr <= 0) continue;
    const key = sem._id.toString();
    if (!semTrendMap[key]) {
      semTrendMap[key] = {
        semester: sem.name,
        startDate: sem.startDate ? new Date(sem.startDate).getTime() : 0,
        points: 0,
        credits: 0,
        coursesCount: 0,
      };
    }
    semTrendMap[key].points += gp * cr;
    semTrendMap[key].credits += cr;
    semTrendMap[key].coursesCount += 1;
  }

  let gpaTrend = Object.values(semTrendMap)
    .sort((a, b) => a.startDate - b.startDate)
    .map((s) => ({
      semester: s.semester,
      gpa: s.credits > 0 ? Math.round((s.points / s.credits) * 100) / 100 : 0,
      credits: s.credits,
      coursesCount: s.coursesCount,
    }));

  // Also check StudyPlan for any additional completed terms ahead of the first incomplete term
  const studyPlanDoc = await StudyPlan.findOne({ studentId: student._id }).lean();
  if (studyPlanDoc && Array.isArray(studyPlanDoc.years) && gpaTrend.length <= 1) {
    const completedEnrollmentByCode = new Map();
    for (const e of completedEnrollments) {
      if (e.courseId?.code) completedEnrollmentByCode.set(e.courseId.code, e);
    }
    const enrolledCodes = new Set(
      enrollments.map((e) => e.courseId?.code).filter(Boolean),
    );

    const planTerms = [];
    let stopAtIncomplete = false;
    for (const y of [...studyPlanDoc.years].sort((a, b) => a.year - b.year)) {
      for (const s of y.semesters || []) {
        if (stopAtIncomplete) break;
        const courses = s.courses || [];
        const hasEnrolled = courses.some((c) => enrolledCodes.has(c.code));
        const allDone =
          !hasEnrolled &&
          courses.length > 0 &&
          courses.every(
            (c) => Boolean(c.completed) || completedEnrollmentByCode.has(c.code),
          );
        if (!allDone) {
          stopAtIncomplete = true;
          break;
        }
        let pts = 0;
        let cr = 0;
        for (const c of courses) {
          const enr = completedEnrollmentByCode.get(c.code);
          const cCredits = c.credits || enr?.courseId?.credits || 3;
          if (enr && GRADE_POINTS[enr.grade] !== undefined) {
            pts += GRADE_POINTS[enr.grade] * cCredits;
            cr += cCredits;
          }
        }
        const termCredits = courses.reduce((sum, c) => sum + (c.credits || 3), 0);
        const termGpa =
          cr > 0
            ? Math.round((pts / cr) * 100) / 100
            : student.GPA > 0
              ? Math.round(student.GPA * 100) / 100
              : null;
        if (termGpa !== null) {
          planTerms.push({
            semester: `Y${y.year} ${s.name}`,
            gpa: termGpa,
            credits: termCredits,
            coursesCount: courses.length,
          });
        }
      }
      if (stopAtIncomplete) break;
    }

    if (planTerms.length > gpaTrend.length) {
      gpaTrend = planTerms;
    }
  }

  const currentCourses = enrollments.map((e) => ({
    code: e.courseId?.code,
    name: e.courseId?.name,
    credits: e.courseId?.credits,
    grade: e.grade || "N/A",
  }));

  const courseProgress = enrollments.map((e) => {
    const oid = e.offeringId?.toString();
    let attended = 0;
    let total = 0;
    for (const a of attendanceDocs) {
      if (a.offeringId?.toString() !== oid) continue;
      const rec = a.records.find(
        (r) => r.studentId.toString() === student._id.toString(),
      );
      if (rec) {
        total++;
        if (rec.status === "present") attended++;
      }
    }
    const percent =
      total > 0 ? Math.round((attended / total) * 100) : e.grade ? 100 : 0;
    return {
      code: e.courseId?.code,
      name: e.courseId?.name,
      percent,
      grade: e.grade || "N/A",
      creditsEarned: e.grade ? e.courseId?.credits || 0 : 0,
    };
  });

  const gpa = await computeGPA(student._id);
  return {
    student: {
      name: user?.name || "Student",
      GPA: gpa,
      level: student.level,
      departmentName: student.departmentId?.name || "Unassigned",
    },
    currentSemester: currentSemester
      ? { name: currentSemester.name, registrationStatus: currentSemester.registrationStatus }
      : null,
    enrolledCourses: enrolledCoursesCount,
    pendingPayments: pendingPaymentsCount,
    openComplaints: openComplaintsCount,
    totalCreditsEarned,
    currentCourses,
    gpaTrend,
    courseProgress,
  };
};

exports.getCourseCatalog = async () => {
  const currentSemester = await universityService.getCurrentSemester();
  if (!currentSemester) throw new Error("No active semester");
  const offerings = await CourseOffering.find({ semesterId: currentSemester._id })
    .populate("courseId", "code name credits")
    .populate({ path: "professorId", populate: { path: "userId", select: "name" } });
  return offerings.map((o) => ({
    _id: o.courseId?._id || o._id,
    offeringId: o._id,
    code: o.courseId?.code,
    name: o.courseId?.name,
    credits: o.courseId?.credits,
    professor: o.professorId?.userId?.name || "TBA",
    schedule: o.schedule,
    classroom: o.classroom,
    capacity: o.capacity,
    enrolledCount: o.enrolledCount,
    seatsAvailable: o.capacity - o.enrolledCount,
  }));
};

const parseSchedule = (scheduleStr) => {
  if (!scheduleStr) return [];
  const parts = scheduleStr.split(" ");
  if (parts.length < 2) return [];
  const daysPart = parts[0];
  const timePart = parts[1];
  const dayMap = { Mon: "Monday", Tue: "Tuesday", Wed: "Wednesday", Thu: "Thursday", Fri: "Friday", Sat: "Saturday", Sun: "Sunday" };
  const days = daysPart.split("/");
  const [start, end] = timePart.includes("-") ? timePart.split("-") : [timePart, ""];
  return days.map((d) => ({
    day: dayMap[d] || d,
    start,
    end,
  }));
};

exports.getSchedule = async (studentUserId) => {
  const student = await getStudentDoc(studentUserId);
  const currentSemester = await universityService.getCurrentSemester();
  if (!currentSemester) return [];

  const enrollments = await Enrollment.find({ studentId: student._id, status: "enrolled" })
    .populate("courseId", "code name")
    .populate({
      path: "offeringId",
      select: "schedule classroom professorId semesterId",
      populate: [
        { path: "professorId", populate: { path: "userId", select: "name" } },
        { path: "semesterId", select: "_id" },
      ],
    });

  const result = [];
  for (const e of enrollments) {
    if (e.offeringId?.semesterId?._id?.toString() !== currentSemester._id.toString()) continue;
    const slots = parseSchedule(e.offeringId?.schedule);
    for (const slot of slots) {
      result.push({
        day: slot.day,
        start: slot.start,
        end: slot.end,
        code: e.courseId?.code,
        name: e.courseId?.name,
        room: e.offeringId?.classroom,
        professor: e.offeringId?.professorId?.userId?.name || "TBA",
      });
    }
  }
  return result;
};

exports.getGrades = async (studentUserId) => {
  const student = await getStudentDoc(studentUserId);
  const enrollments = await Enrollment.find({
    studentId: student._id,
    status: { $in: ["enrolled", "completed"] },
  }).populate("courseId", "code name credits");
  const gpa = await computeGPA(student._id);
  return {
    GPA: gpa,
    grades: enrollments.filter((e) => e.grade).map((e) => ({
      courseCode: e.courseId?.code,
      courseName: e.courseId?.name,
      credits: e.courseId?.credits,
      grade: e.grade,
    })),
  };
};

exports.getPayments = async (studentUserId) => {
  const student = await getStudentDoc(studentUserId);
  const payments = await Payment.find({ studentId: student._id })
    .populate("semesterId", "name code")
    .sort({ createdAt: -1 });
  return payments.map((p) => ({
    _id: p._id,
    studentId: p.studentId,
    semesterId: p.semesterId?._id || p.semesterId,
    semesterName: p.semesterId?.name || null,
    description: p.description,
    amount: p.amount,
    paymentMethod: p.paymentMethod,
    transactionId: p.transactionId,
    status: p.status,
    dueDate: p.dueDate,
    paidAt: p.paidAt,
    createdAt: p.createdAt,
  }));
};

exports.getMyEnrollments = async (studentUserId) => {
  const student = await getStudentDoc(studentUserId);
  return await Enrollment.find({ studentId: student._id })
    .populate("courseId", "code name credits")
    .populate("offeringId", "schedule classroom");
};

exports.getMyComplaints = async (studentUserId) => {
  const student = await getStudentDoc(studentUserId);
  return await Complaint.find({ studentId: student._id }).sort({ createdAt: -1 });
};

exports.getMyAdvisingSessions = async (studentUserId) => {
  const student = await getStudentDoc(studentUserId);
  return await AdvisingSession.find({ studentId: student._id })
    .populate("advisorId", "name")
    .populate("semesterId", "name")
    .sort({ createdAt: -1 });
};

exports.createMyAdvisingSession = async (studentUserId, sessionData) => {
  const student = await getStudentDoc(studentUserId);
  if (!student.advisorId) throw new Error("No advisor assigned. Please contact administration.");
  const session = await AdvisingSession.create({
    studentId: student._id,
    advisorId: student.advisorId,
    semesterId: sessionData.semesterId,
    notes: sessionData.notes || "",
    status: "pending",
  });

  const Advisor = require("../models/Advisor");
  const advisor = await Advisor.findById(student.advisorId).select("userId");
  if (advisor?.userId) {
    await Notification.create({
      userId: advisor.userId,
      type: "academic",
      title: "New Advising Session Request",
      message: sessionData.notes
        ? `A student requested an advising session: ${sessionData.notes.slice(0, 120)}`
        : "A student requested a new advising session.",
      read: false,
    });
  }

  return session;
};

exports.getNotifications = async (studentUserId) => {
  const notifications = await Notification.find({ userId: studentUserId })
    .sort({ createdAt: -1 });
  return notifications.map((n) => ({
    _id: n._id,
    userId: n.userId,
    type: n.type,
    title: n.title,
    message: n.message,
    read: n.read,
    date: n.createdAt,
  }));
};

exports.markNotificationRead = async (studentUserId, notificationId) => {
  const notification = await Notification.findOneAndUpdate(
    { _id: notificationId, userId: studentUserId },
    { read: true },
    { returnDocument: "after" },
  );
  if (!notification) throw new Error("Notification not found");
  return notification;
};

exports.getStudentAttendance = async (studentUserId) => {
  const student = await getStudentDoc(studentUserId);
  const enrollments = await Enrollment.find({ studentId: student._id, status: "enrolled" })
    .populate("courseId", "code name");
  const courses = [];
  for (const e of enrollments) {
    const attendanceRecords = await Attendance.find({
      offeringId: e.offeringId,
      "records.studentId": student._id,
    });
    let attended = 0;
    let total = 0;
    for (const a of attendanceRecords) {
      const record = a.records.find((r) => r.studentId.toString() === student._id.toString());
      if (record) {
        total++;
        if (record.status === "present") attended++;
      }
    }
    courses.push({
      code: e.courseId?.code,
      name: e.courseId?.name,
      attended,
      total,
      percent: total > 0 ? Math.round((attended / total) * 100) : 0,
    });
  }
  return { _id: student._id, studentId: student._id, courses };
};

exports.getExams = async (studentUserId) => {
  const student = await getStudentDoc(studentUserId);
  const enrollments = await Enrollment.find({ studentId: student._id, status: "enrolled" });
  const offeringIds = enrollments.map((e) => e.offeringId);
  const exams = await Exam.find({ offeringId: { $in: offeringIds } })
    .populate("courseId", "code name")
    .sort({ date: 1 });
  return exams.map((ex) => ({
    _id: ex._id,
    courseCode: ex.courseId?.code,
    courseName: ex.courseId?.name,
    date: ex.date,
    startTime: ex.startTime,
    endTime: ex.endTime,
    room: ex.room,
    status: new Date(ex.date) > new Date() ? "scheduled" : "completed",
  }));
};

exports.getTranscript = async (studentUserId) => {
  const student = await getStudentDoc(studentUserId);
  const enrollments = await Enrollment.find({
    studentId: student._id,
    status: { $in: ["completed", "enrolled"] },
  })
    .populate("courseId", "code name credits")
    .populate("offeringId", "semesterId schedule classroom");

  const gradePoints = GRADE_POINTS;

  const semIds = [...new Set(enrollments.map((e) => e.offeringId?.semesterId?.toString()).filter(Boolean))];
  const semDocs = await Semester.find({ _id: { $in: semIds } });
  const semMapDocs = {};
  for (const s of semDocs) {
    semMapDocs[s._id.toString()] = s;
  }

  const semesterMap = {};
  for (const e of enrollments) {
    let semName = "Unknown";
    let semStartDate = null;
    if (e.offeringId && e.offeringId.semesterId) {
      const sem = semMapDocs[e.offeringId.semesterId.toString()];
      semName = sem?.name || "Unknown";
      semStartDate = sem?.startDate || null;
    }
    if (!semesterMap[semName]) {
      semesterMap[semName] = { name: semName, startDate: semStartDate, gpa: 0, totalCredits: 0, courses: [] };
    }

    const isCompleted = e.status === "completed" && e.grade;
    semesterMap[semName].courses.push({
      code: e.courseId?.code,
      name: e.courseId?.name,
      credits: e.courseId?.credits || 0,
      grade: isCompleted ? e.grade : "In Progress",
      status: e.status,
    });
  }

  for (const sem of Object.values(semesterMap)) {
    let totalPoints = 0;
    let totalCredits = 0;
    for (const c of sem.courses) {
      if (c.status === "completed" && c.grade && gradePoints[c.grade] !== undefined && c.credits > 0) {
        totalPoints += gradePoints[c.grade] * c.credits;
        totalCredits += c.credits;
      }
    }
    sem.totalCredits = totalCredits;
    sem.gpa = totalCredits > 0 ? Math.round((totalPoints / totalCredits) * 100) / 100 : 0;
  }

  const sortedSemesters = Object.values(semesterMap).sort((a, b) => {
    if (a.startDate && b.startDate) return new Date(b.startDate) - new Date(a.startDate);
    if (a.startDate) return -1;
    if (b.startDate) return 1;
    return b.name.localeCompare(a.name);
  });

  return {
    _id: student._id,
    studentId: student._id,
    semesters: sortedSemesters.map(({ startDate, ...rest }) => rest),
  };
};

const DEFAULT_4YEAR_CURRICULUM = [
  {
    year: 1,
    semesters: [
      {
        name: "Fall",
        courses: [
          { code: "CS101", name: "Introduction to Programming", credits: 3 },
          { code: "CS102", name: "Data Structures", credits: 3 },
          { code: "GEN101", name: "Calculus I", credits: 3 },
          { code: "GEN102", name: "Discrete Mathematics", credits: 3 },
        ],
      },
      {
        name: "Spring",
        courses: [
          { code: "CS103", name: "Object-Oriented Programming", credits: 3 },
          { code: "CS104", name: "Computer Organization", credits: 3 },
          { code: "GEN103", name: "Linear Algebra", credits: 3 },
          { code: "GEN201", name: "Technical Writing", credits: 3 },
        ],
      },
    ],
  },
  {
    year: 2,
    semesters: [
      {
        name: "Fall",
        courses: [
          { code: "CS201", name: "Algorithms", credits: 3 },
          { code: "CS202", name: "Operating Systems", credits: 3 },
          { code: "IS201", name: "Database Systems", credits: 3 },
          { code: "SE201", name: "Software Engineering Fundamentals", credits: 3 },
        ],
      },
      {
        name: "Spring",
        courses: [
          { code: "CS203", name: "Computer Networks", credits: 3 },
          { code: "CS204", name: "Web Application Development", credits: 3 },
          { code: "AI201", name: "Introduction to Artificial Intelligence", credits: 3 },
          { code: "GEN202", name: "Probability & Statistics", credits: 3 },
        ],
      },
    ],
  },
  {
    year: 3,
    semesters: [
      {
        name: "Fall",
        courses: [
          { code: "CS301", name: "Software Architecture", credits: 3 },
          { code: "CS302", name: "Compiler Design", credits: 3 },
          { code: "AI301", name: "Machine Learning", credits: 3 },
          { code: "IT301", name: "Cybersecurity Fundamentals", credits: 3 },
        ],
      },
      {
        name: "Spring",
        courses: [
          { code: "CS303", name: "Distributed Systems", credits: 3 },
          { code: "CS304", name: "Cloud Computing", credits: 3 },
          { code: "SE302", name: "Software Testing & Quality Assurance", credits: 3 },
          { code: "IS302", name: "Enterprise Information Systems", credits: 3 },
        ],
      },
    ],
  },
  {
    year: 4,
    semesters: [
      {
        name: "Fall",
        courses: [
          { code: "CS401", name: "Graduation Project I", credits: 3 },
          { code: "CS402", name: "Advanced Algorithms", credits: 3 },
          { code: "AI401", name: "Deep Learning", credits: 3 },
          { code: "IT401", name: "Network Security", credits: 3 },
        ],
      },
      {
        name: "Spring",
        courses: [
          { code: "CS403", name: "Graduation Project II", credits: 3 },
          { code: "CS404", name: "High-Performance Computing", credits: 3 },
          { code: "SE402", name: "DevOps & Release Engineering", credits: 3 },
          { code: "GEN401", name: "Professional Ethics & Entrepreneurship", credits: 3 },
        ],
      },
    ],
  },
];

exports.getStudyPlan = async (studentUserId) => {
  const student = await getStudentDoc(studentUserId);
  await student.populate("departmentId", "name code");

  let plan = await StudyPlan.findOne({ studentId: student._id });
  if (!plan) {
    const deptName = student.departmentId?.name || student.program || "Computer Science";
    plan = await StudyPlan.create({
      studentId: student._id,
      degreeName: `Bachelor of Science in ${deptName}`,
      totalRequired: 120,
      years: DEFAULT_4YEAR_CURRICULUM.map((y) => ({
        year: y.year,
        semesters: y.semesters.map((s) => ({
          name: s.name,
          courses: s.courses.map((c) => ({ ...c, completed: y.year < (student.level || 1) })),
        })),
      })),
    });
  }

  const enrollments = await Enrollment.find({ studentId: student._id })
    .populate("courseId", "code name credits");

  const enrollmentByCode = new Map();
  for (const e of enrollments) {
    const code = e.courseId?.code;
    if (!code) continue;
    const prev = enrollmentByCode.get(code);
    // Prefer completed with grade over enrolled
    if (!prev || (e.status === "completed" && e.grade)) {
      enrollmentByCode.set(code, e);
    }
  }

  const gradePoints = {
    A: 4.0, "A-": 3.7, "B+": 3.3, B: 3.0, "B-": 2.7,
    "C+": 2.3, C: 2.0, "C-": 1.7, "D+": 1.3, D: 1.0, F: 0.0,
  };

  // Ensure all 4 years & 8 semesters have complete courses and enforce sequential progression
  const planObj = plan.toObject();
  const existingYearsMap = new Map((planObj.years || []).map((y) => [y.year, y]));
  let needsSave = false;
  let hasPriorIncompleteTerm = false;

  const mergedYears = DEFAULT_4YEAR_CURRICULUM.map((defYear) => {
    const existingYear = existingYearsMap.get(defYear.year);
    const existingSemsMap = new Map(
      (existingYear?.semesters || []).map((s) => [s.name.toLowerCase(), s]),
    );

    const semesters = defYear.semesters.map((defSem) => {
      const existingSem = existingSemsMap.get(defSem.name.toLowerCase());
      let courses = Array.isArray(existingSem?.courses) ? [...existingSem.courses] : [];

      if (courses.length < 3) {
        const existingCodes = new Set(courses.map((c) => c.code));
        for (const dc of defSem.courses) {
          if (!existingCodes.has(dc.code) && courses.length < 4) {
            courses.push({
              ...dc,
              completed: !hasPriorIncompleteTerm && defYear.year < (student.level || 1),
            });
            existingCodes.add(dc.code);
            needsSave = true;
          }
        }
      }

      const termLockedByPrior = hasPriorIncompleteTerm;

      const enrichedCourses = courses.map((c) => {
        const enr = enrollmentByCode.get(c.code);
        if (termLockedByPrior) {
          // Display-only progression guard: do not show subsequent terms as completed ahead of an unfinished term
          const isCurrentlyEnrolled = enr && enr.status === "enrolled";
          return {
            code: c.code,
            name: c.name,
            credits: c.credits || enr?.courseId?.credits || 3,
            completed: false,
            status: isCurrentlyEnrolled ? "enrolled" : "locked",
            grade: isCurrentlyEnrolled ? "In Progress" : null,
          };
        }

        if (enr) {
          const isCompleted = enr.status === "completed" && Boolean(enr.grade);
          return {
            code: c.code,
            name: c.name,
            credits: c.credits || enr.courseId?.credits || 3,
            completed: isCompleted,
            status: isCompleted ? "completed" : enr.status,
            grade: isCompleted ? enr.grade : enr.status === "enrolled" ? "In Progress" : null,
          };
        }
        return {
          code: c.code,
          name: c.name,
          credits: c.credits || 3,
          completed: Boolean(c.completed),
          status: c.completed ? "completed" : "planned",
          grade: c.completed ? "Completed" : null,
        };
      });

      const totalCredits = enrichedCourses.reduce((s, c) => s + (c.credits || 0), 0);
      const earnedCredits = enrichedCourses.reduce(
        (s, c) => s + (c.completed ? c.credits || 0 : 0),
        0,
      );

      let pts = 0;
      let gradedCr = 0;
      for (const c of enrichedCourses) {
        if (c.completed && c.grade && gradePoints[c.grade] !== undefined && c.credits > 0) {
          pts += gradePoints[c.grade] * c.credits;
          gradedCr += c.credits;
        }
      }

      const hasInProgress = enrichedCourses.some((c) => c.status === "enrolled");
      const allCompleted =
        !termLockedByPrior &&
        enrichedCourses.length > 0 &&
        enrichedCourses.every((c) => c.completed);

      const termStatus = termLockedByPrior
        ? hasInProgress
          ? "in_progress"
          : "locked"
        : allCompleted
          ? "completed"
          : hasInProgress || earnedCredits > 0
            ? "in_progress"
            : "planned";

      if (!allCompleted) {
        hasPriorIncompleteTerm = true;
      }

      // Only finalized, fully completed terms receive a Term GPA
      const termGpa =
        termStatus === "completed"
          ? gradedCr > 0
            ? Math.round((pts / gradedCr) * 100) / 100
            : student.GPA > 0
              ? Math.round(student.GPA * 100) / 100
              : null
          : null;

      return {
        name: defSem.name,
        totalCredits,
        earnedCredits,
        termGpa,
        termStatus,
        courses: enrichedCourses,
      };
    });

    return {
      year: defYear.year,
      semesters,
    };
  });

  if (needsSave) {
    plan.years = mergedYears.map((y) => ({
      year: y.year,
      semesters: y.semesters.map((s) => ({
        name: s.name,
        courses: s.courses.map((c) => ({
          code: c.code,
          name: c.name,
          credits: c.credits,
          completed: c.completed,
        })),
      })),
    }));
    await plan.save();
  }

  return {
    _id: plan._id,
    studentId: student._id,
    degreeName: plan.degreeName,
    departmentName: student.departmentId?.name || student.program || "",
    totalRequired: plan.totalRequired || 120,
    cumulativeGpa: student.GPA || 0,
    years: mergedYears,
  };
};

exports.submitSemesterRegistration = async (studentUserId) => {
  const student = await getStudentDoc(studentUserId);
  const currentSemester = await universityService.getCurrentSemester();
  if (!currentSemester) throw new Error("No active semester for registration");
  if (currentSemester.registrationStatus !== "open") {
    throw new Error("Semester registration is not currently open");
  }

  const existing = await SemesterRegistration.findOne({
    studentId: student._id,
    semesterId: currentSemester._id,
  });

  if (existing) {
    return { message: "Semester registration already submitted", semesterId: currentSemester._id, alreadyRegistered: true };
  }

  await SemesterRegistration.create({
    studentId: student._id,
    semesterId: currentSemester._id,
  });

  return { message: "Semester registration submitted successfully", semesterId: currentSemester._id, alreadyRegistered: false };
};

exports.getSemesterRegistrationInfo = async (studentUserId) => {
  const student = await getStudentDoc(studentUserId);
  const currentSemester = await universityService.getCurrentSemester();
  if (!currentSemester) return null;

  const registration = await SemesterRegistration.findOne({
    studentId: student._id,
    semesterId: currentSemester._id,
  });

  const offerings = await CourseOffering.find({ semesterId: currentSemester._id })
    .populate("courseId", "code name credits")
    .populate({ path: "professorId", populate: { path: "userId", select: "name" } });

  const enrollments = await Enrollment.find({ studentId: student._id })
    .populate("courseId", "code name credits")
    .populate({
      path: "offeringId",
      select: "semesterId schedule classroom",
      populate: { path: "semesterId", select: "_id" },
    });

  const completedCourseIds = new Set(
    enrollments
      .filter((e) => e.status === "completed" && e.courseId?._id)
      .map((e) => e.courseId._id.toString())
  );

  const currentEnrolledCourseIds = new Set(
    enrollments
      .filter((e) => e.status === "enrolled" && e.offeringId?.semesterId?._id?.toString() === currentSemester._id.toString() && e.courseId?._id)
      .map((e) => e.courseId._id.toString())
  );

  const availableCourses = offerings
    .filter((o) => {
      const cid = o.courseId?._id?.toString();
      return (
        cid &&
        !completedCourseIds.has(cid) &&
        !currentEnrolledCourseIds.has(cid) &&
        o.enrolledCount < o.capacity
      );
    })
    .map((o) => ({
      _id: o.courseId?._id,
      offeringId: o._id,
      code: o.courseId?.code,
      name: o.courseId?.name,
      credits: o.courseId?.credits,
      professor: o.professorId?.userId?.name || "TBA",
      schedule: o.schedule,
      classroom: o.classroom,
      capacity: o.capacity,
      enrolledCount: o.enrolledCount,
      seatsAvailable: o.capacity - o.enrolledCount,
    }));

  const currentEnrollments = enrollments
    .filter((e) => e.offeringId?.semesterId?._id?.toString() === currentSemester._id.toString() && e.status === "enrolled")
    .map((e) => ({
      _id: e._id,
      courseId: e.courseId?._id,
      code: e.courseId?.code,
      name: e.courseId?.name,
      credits: e.courseId?.credits,
      schedule: e.offeringId?.schedule,
      classroom: e.offeringId?.classroom,
      status: e.status,
    }));

  const enrolledCredits = currentEnrollments.reduce((sum, e) => sum + (e.credits || 0), 0);

  const completedCredits = await Enrollment.aggregate([
    { $match: { studentId: student._id, status: "completed" } },
    { $lookup: { from: "courses", localField: "courseId", foreignField: "_id", as: "course" } },
    { $unwind: { path: "$course", preserveNullAndEmptyArrays: true } },
    { $group: { _id: null, total: { $sum: "$course.credits" } } },
  ]);

  const earnedCredits = completedCredits.length > 0 ? completedCredits[0].total : 0;
  const plan = await StudyPlan.findOne({ studentId: student._id });
  const requiredCredits = plan?.totalRequired || 120;
  const maxSetting = await Setting.findOne({ key: "maxCreditsPerSemester" });
  const maxCredits = maxSetting?.value || 18;

  return {
    semester: { name: currentSemester.name, registrationStatus: currentSemester.registrationStatus },
    isRegistered: !!registration,
    registeredAt: registration?.registeredAt || null,
    availableCourses,
    enrolledCourses: currentEnrollments,
    enrolledCredits,
    maxCredits,
    earnedCredits,
    requiredCredits,
    remainingCredits: requiredCredits - earnedCredits,
  };
};

exports.saveGpaCalculation = async (studentUserId, calculationData) => {
  return { message: "GPA calculation saved", data: calculationData };
};

exports.getOfferingStudents = async (offeringId) => {
  const enrollments = await Enrollment.find({ offeringId, status: "enrolled" })
    .populate({
      path: "studentId",
      select: "GPA level",
      populate: { path: "userId", select: "name universityId" },
    });
  return enrollments.map((e) => ({
    _id: e.studentId?._id,
    userId: {
      name: e.studentId?.userId?.name,
      universityId: e.studentId?.userId?.universityId,
    },
    GPA: e.studentId?.GPA,
    level: e.studentId?.level,
    grade: e.grade,
  }));
};
