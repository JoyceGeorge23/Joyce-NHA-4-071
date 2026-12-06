const dotenv = require("dotenv");
const mongoose = require("mongoose");
const dns = require("node:dns");

try {
  dns.setDefaultResultOrder("ipv4first");
  dns.setServers(["8.8.8.8", "1.1.1.1"]);
} catch (e) {}

dotenv.config();

const User = require("../models/User");
const Student = require("../models/Student");
const Advisor = require("../models/Advisor");
const Department = require("../models/Department");
const Semester = require("../models/Semester");
const Course = require("../models/Course");
const CourseOffering = require("../models/CourseOffering");
const Enrollment = require("../models/Enrollment");
const SemesterRegistration = require("../models/SemesterRegistration");
const Attendance = require("../models/Attendance");
const StudyPlan = require("../models/StudyPlan");
const Complaint = require("../models/Complaint");
const AdvisingSession = require("../models/AdvisingSession");
const Notification = require("../models/Notification");
const Payment = require("../models/Payment");

async function seedStudentAccount() {
  const target = process.argv[2] || "joycegeorgesamy23@gmail.com";

  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("Connected to MongoDB");

    // 1. Find User & Student profile
    const user = await User.findOne({
      $or: [{ email: target.toLowerCase() }, { universityId: target }],
    });
    if (!user) {
      throw new Error(`User not found for identifier: ${target}`);
    }
    if (user.role !== "student") {
      throw new Error(`User ${user.email} has role '${user.role}', expected 'student'`);
    }

    let student = await Student.findOne({ userId: user._id });
    if (!student) {
      student = await Student.create({ userId: user._id });
    }
    console.log(`Target student: ${user.name} (${user.email} / ${user.universityId})`);

    // 2. Lookup reference entities from seeded catalog
    const csDept = await Department.findOne({ code: "CS" });
    if (!csDept) throw new Error("Department 'CS' not found. Run seedData.js first.");

    const advisorUser = await User.findOne({ universityId: "ADVS001" });
    const advisor = advisorUser ? await Advisor.findOne({ userId: advisorUser._id }) : null;
    if (!advisorUser || !advisor) {
      throw new Error("Advisor 'ADVS001' not found. Run seedData.js first.");
    }

    const f24 = await Semester.findOne({ code: "F24" });
    const s25 = await Semester.findOne({ code: "S25" });
    if (!f24 || !s25) throw new Error("Semesters F24/S25 not found. Run seedData.js first.");

    const courseCodes = ["CS101", "CS102", "GEN101", "GEN102", "CS201", "CS202", "GEN201"];
    const courses = await Course.find({ code: { $in: courseCodes } });
    const courseByCode = Object.fromEntries(courses.map((c) => [c.code, c]));
    for (const code of courseCodes) {
      if (!courseByCode[code]) throw new Error(`Course '${code}' not found. Run seedData.js first.`);
    }

    const f24Offerings = await CourseOffering.find({ semesterId: f24._id });
    const s25Offerings = await CourseOffering.find({ semesterId: s25._id });
    const f24ByCourseId = Object.fromEntries(f24Offerings.map((o) => [o.courseId.toString(), o]));
    const s25ByCourseId = Object.fromEntries(s25Offerings.map((o) => [o.courseId.toString(), o]));

    // 3. Update Student profile
    student = await Student.findOneAndUpdate(
      { _id: student._id },
      {
        departmentId: csDept._id,
        advisorId: advisor._id,
        level: 3,
        GPA: 3.68,
        program: "Computer Science",
      },
      { returnDocument: "after" }
    );
    console.log("Updated Student profile: CS Lv3, GPA 3.68, Advisor ADVS001");

    // 4. Upsert F24 completed enrollments
    const f24Grades = [
      { code: "CS101", grade: "A" },
      { code: "CS102", grade: "A-" },
      { code: "GEN101", grade: "A-" },
      { code: "GEN102", grade: "B+" },
    ];
    for (const item of f24Grades) {
      const course = courseByCode[item.code];
      const offering = f24ByCourseId[course._id.toString()];
      if (!offering) throw new Error(`F24 offering missing for ${item.code}`);
      await Enrollment.findOneAndUpdate(
        { studentId: student._id, offeringId: offering._id },
        {
          studentId: student._id,
          offeringId: offering._id,
          courseId: course._id,
          status: "completed",
          grade: item.grade,
        },
        { upsert: true, returnDocument: "after" }
      );
    }
    console.log("Seeded 4 completed F24 enrollments (CS101, CS102, GEN101, GEN102)");

    // 5. Upsert S25 enrolled courses & recalculate enrolledCount
    const s25Codes = ["CS201", "CS202", "GEN201"];
    const s25OfferingDocs = [];
    for (const code of s25Codes) {
      const course = courseByCode[code];
      const offering = s25ByCourseId[course._id.toString()];
      if (!offering) throw new Error(`S25 offering missing for ${code}`);
      s25OfferingDocs.push({ code, offering });

      await Enrollment.findOneAndUpdate(
        { studentId: student._id, offeringId: offering._id },
        {
          studentId: student._id,
          offeringId: offering._id,
          courseId: course._id,
          status: "enrolled",
          grade: null,
        },
        { upsert: true, returnDocument: "after" }
      );

      const actualCount = await Enrollment.countDocuments({
        offeringId: offering._id,
        status: "enrolled",
      });
      await CourseOffering.findByIdAndUpdate(offering._id, { enrolledCount: actualCount });
    }
    console.log("Seeded 3 active S25 enrollments (CS201, CS202, GEN201) & updated offering counts");

    // 6. Upsert S25 SemesterRegistration
    await SemesterRegistration.findOneAndUpdate(
      { studentId: student._id, semesterId: s25._id },
      { studentId: student._id, semesterId: s25._id, registeredAt: new Date() },
      { upsert: true, returnDocument: "after" }
    );
    console.log("Seeded S25 SemesterRegistration");

    // 7. Add student to existing S25 Attendance records
    let attendanceAdded = 0;
    for (const { code, offering } of s25OfferingDocs) {
      const docs = await Attendance.find({ offeringId: offering._id }).sort({ date: 1 });
      for (let i = 0; i < docs.length; i++) {
        const doc = docs[i];
        const alreadyHas = doc.records.some(
          (r) => r.studentId.toString() === student._id.toString()
        );
        if (!alreadyHas) {
          let status = "present";
          if (code === "GEN201" && i === 1) status = "absent";
          if (code === "CS202" && i === 2) status = "late";
          doc.records.push({ studentId: student._id, status });
          await doc.save();
          attendanceAdded++;
        }
      }
    }
    console.log(`Updated ${attendanceAdded} S25 attendance records`);

    // 8. Upsert StudyPlan
    const studyPlanData = {
      degreeName: "Bachelor of Science in Computer Science",
      totalRequired: 120,
      years: [
        {
          year: 1,
          semesters: [
            {
              name: "Fall",
              courses: [
                { code: "CS101", name: "Intro to Programming", credits: 3, completed: true },
                { code: "GEN101", name: "English Composition", credits: 3, completed: true },
                { code: "GEN102", name: "Calculus I", credits: 3, completed: true },
                { code: "GEN103", name: "Critical Thinking", credits: 3, completed: true },
              ],
            },
            {
              name: "Spring",
              courses: [
                { code: "CS102", name: "Data Structures", credits: 3, completed: true },
                { code: "CS103", name: "Discrete Mathematics", credits: 3, completed: true },
                { code: "GEN201", name: "Technical Writing", credits: 3, completed: true },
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
                { code: "CS201", name: "Algorithms", credits: 3, completed: false },
                { code: "CS202", name: "Operating Systems", credits: 3, completed: false },
                { code: "GEN202", name: "Probability & Statistics", credits: 3, completed: false },
              ],
            },
            {
              name: "Spring",
              courses: [
                { code: "CS203", name: "Computer Networks", credits: 3, completed: false },
                { code: "CS301", name: "Database Systems", credits: 3, completed: false },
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
                { code: "CS302", name: "Compiler Design", credits: 3, completed: false },
              ],
            },
            { name: "Spring", courses: [] },
          ],
        },
        {
          year: 4,
          semesters: [
            { name: "Fall", courses: [] },
            { name: "Spring", courses: [] },
          ],
        },
      ],
    };
    await StudyPlan.findOneAndUpdate(
      { studentId: student._id },
      { studentId: student._id, ...studyPlanData },
      { upsert: true, returnDocument: "after" }
    );
    console.log("Seeded StudyPlan");

    // 9. Complaints (insert if none exist)
    const existingComplaints = await Complaint.countDocuments({ studentId: student._id });
    if (existingComplaints === 0) {
      await Complaint.insertMany([
        {
          studentId: student._id,
          adminId: advisorUser._id,
          subject: "Grade Review - CS102 Final Project",
          description:
            "I would like a review of my final project rubric score for CS102 as all bonus test cases passed.",
          status: "pending",
        },
        {
          studentId: student._id,
          adminId: advisorUser._id,
          subject: "Lab Access Request - Room 203",
          description:
            "Requesting extended evening access to Lab Room 203 for Algorithms group project preparation.",
          status: "in_progress",
        },
      ]);
      console.log("Seeded 2 sample complaints");
    } else {
      console.log(`Skipped complaints (${existingComplaints} already exist)`);
    }

    // 10. Advising Sessions (insert if none exist)
    const existingSessions = await AdvisingSession.countDocuments({ studentId: student._id });
    if (existingSessions === 0) {
      await AdvisingSession.insertMany([
        {
          studentId: student._id,
          advisorId: advisor._id,
          semesterId: f24._id,
          notes: "Reviewed Fall 2024 grades and confirmed readiness for CS201 and CS202.",
          status: "completed",
        },
        {
          studentId: student._id,
          advisorId: advisor._id,
          semesterId: s25._id,
          notes: "Spring 2025 course load check and graduation progress planning.",
          status: "scheduled",
        },
      ]);
      console.log("Seeded 2 advising sessions");
    } else {
      console.log(`Skipped advising sessions (${existingSessions} already exist)`);
    }

    // 11. Notifications (insert if none exist)
    const existingNotifs = await Notification.countDocuments({ userId: user._id });
    if (existingNotifs === 0) {
      await Notification.insertMany([
        {
          userId: user._id,
          type: "info",
          title: "Welcome to Spring 2025",
          message: "Your Spring 2025 course schedule and study plan are ready to review.",
          read: true,
        },
        {
          userId: user._id,
          type: "academic",
          title: "Course Enrollment Confirmed",
          message: "You are enrolled in CS201 (Algorithms), CS202 (Operating Systems), and GEN201.",
          read: false,
        },
        {
          userId: user._id,
          type: "urgent",
          title: "Upcoming Midterm Schedule",
          message: "Spring 2025 midterm exam dates have been posted. Check the Exams page for rooms.",
          read: false,
        },
      ]);
      console.log("Seeded 3 notifications");
    } else {
      console.log(`Skipped notifications (${existingNotifs} already exist)`);
    }

    // 12. Payments (upsert by studentId + semesterId)
    await Payment.findOneAndUpdate(
      { studentId: student._id, semesterId: f24._id },
      {
        studentId: student._id,
        semesterId: f24._id,
        amount: 5000,
        status: "paid",
        paymentMethod: "credit_card",
        transactionId: `TXN-F24-${user.universityId}`,
        description: "Fall 2024 Tuition Fee",
        dueDate: new Date("2024-09-15"),
        paidAt: new Date("2024-09-10"),
      },
      { upsert: true, returnDocument: "after" }
    );
    await Payment.findOneAndUpdate(
      { studentId: student._id, semesterId: s25._id },
      {
        studentId: student._id,
        semesterId: s25._id,
        amount: 5000,
        status: "pending",
        paymentMethod: null,
        transactionId: null,
        description: "Spring 2025 Tuition Fee",
        dueDate: new Date("2025-02-15"),
        paidAt: null,
      },
      { upsert: true, returnDocument: "after" }
    );
    console.log("Seeded F24 (paid) & S25 (pending) payments");

    console.log("\n✅ Student account seeding complete!");
    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error("❌ Student account seed failed:", error.message);
    console.error(error.stack);
    await mongoose.disconnect();
    process.exit(1);
  }
}

seedStudentAccount();
