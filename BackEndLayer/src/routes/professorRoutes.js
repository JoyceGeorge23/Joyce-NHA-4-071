const express = require("express");
const router = express.Router();
const { protect, authorize } = require("../middlewares/authMiddleware");
const validate = require("../middlewares/validateMiddleware");
const {
  gradeSchema,
  assignmentSchema,
  attendanceSchema,
  updateProfileSchema,
  createOfferingSchema,
} = require("../validations/professorValidation");
const professorController = require("../controllers/professorController");

// All routes protected for Professors only
router.use(protect, authorize("professor"));

router.get("/dashboard", professorController.getDashboard);
router.get("/grades-overview", professorController.getGradesOverview);
router.get("/performance", professorController.getPerformance);
router.get("/profile", professorController.getProfile);
router.patch("/profile", validate(updateProfileSchema), professorController.updateProfile);
router.get("/notifications", professorController.getNotifications);
router.post("/notifications", professorController.sendNotification);
router.delete("/notifications/:notificationId", professorController.deleteNotification);
router.get("/schedule", professorController.getSchedule); // My Schedule
router.get("/offerings", professorController.getMyOfferings); // My Courses
router.post(
  "/offerings",
  validate(createOfferingSchema),
  professorController.createOffering,
); // Create Course + Offering
router.get(
  "/offerings/:offeringId/students",
  professorController.getOfferingStudents,
); // View Students
router.get(
  "/offerings/:offeringId/assignments",
  professorController.getAssignments,
); // View Assignments
router.post(
  "/assignments",
  validate(assignmentSchema),
  professorController.createAssignment,
); // Create Assignment
router.post(
  "/offerings/:offeringId/attendance",
  validate(attendanceSchema),
  professorController.markAttendance,
); // Mark Attendance
router.get(
  "/offerings/:offeringId/attendance",
  professorController.getAttendance,
); // View Attendance
router.post("/grades", validate(gradeSchema), professorController.submitGrade); // Submit Grade

module.exports = router;
