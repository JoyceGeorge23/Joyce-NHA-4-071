const Complaint = require("../models/Complaint");
const Student = require("../models/Student");
const Advisor = require("../models/Advisor");
const Notification = require("../models/Notification");

exports.createComplaint = async (studentUserId, complaintData) => {
  const student = await Student.findOne({ userId: studentUserId });
  if (!student) throw new Error("Student profile not found");

  let assignedAdvisorUserId = null;
  if (student.advisorId) {
    const advisor = await Advisor.findById(student.advisorId).select("userId");
    if (advisor?.userId) {
      assignedAdvisorUserId = advisor.userId;
    }
  }

  const complaint = await Complaint.create({
    ...complaintData,
    studentId: student._id,
    adminId: assignedAdvisorUserId,
    status: "pending",
  });

  if (assignedAdvisorUserId) {
    await Notification.create({
      userId: assignedAdvisorUserId,
      type: "academic",
      title: "New Student Complaint",
      message: `A student submitted a complaint: ${complaint.subject}`,
      read: false,
    });
  }

  return complaint;
};

exports.getMyComplaints = async (studentUserId) => {
  const student = await Student.findOne({ userId: studentUserId });
  if (!student) throw new Error("Student profile not found");

  const complaints = await Complaint.find({ studentId: student._id }).sort({
    createdAt: -1,
  }); // Show newest first

  return complaints;
};
