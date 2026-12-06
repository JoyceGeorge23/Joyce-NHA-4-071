const { z } = require("zod");

const gradeSchema = z.object({
  enrollmentId: z.string(),
  grade: z.string().min(1), // e.g. 'A', 'B+', 'C'
});

const assignmentSchema = z.object({
  offeringId: z.string({ required_error: "Offering ID is required" }),
  title: z
    .string({ required_error: "Title is required" })
    .max(200, "Title must be at most 200 characters"),
  dueDate: z.string({ required_error: "Due date is required" }),
  maxScore: z
    .number({ required_error: "Max score is required" })
    .int("Max score must be an integer")
    .min(1, "Max score must be at least 1"),
});

const attendanceRecordSchema = z.object({
  studentId: z.string({ required_error: "Student ID is required" }),
  status: z.enum(["present", "absent", "late"], {
    required_error: "Status is required",
    invalid_type_error: "Status must be present, absent, or late",
  }),
});

const attendanceSchema = z.object({
  date: z.string({ required_error: "Date is required" }),
  records: z
    .array(attendanceRecordSchema)
    .nonempty("At least one attendance record is required"),
});

const updateProfileSchema = z.object({
  title: z.string().optional(),
});

const createOfferingSchema = z.object({
  code: z.string().trim().min(2, "Course code is required").max(20),
  name: z.string().trim().min(2, "Course title is required").max(150),
  credits: z.coerce.number().int().min(1, "Credits must be 1–6").max(6, "Credits must be 1–6"),
  semesterId: z.string().min(1, "Semester is required"),
  schedule: z.string().trim().min(3, "Schedule slot is required").max(100),
  classroom: z.string().trim().max(100).optional(),
  capacity: z.coerce.number().int().min(1, "Capacity must be at least 1").max(500).optional(),
});

module.exports = {
  gradeSchema,
  assignmentSchema,
  attendanceSchema,
  updateProfileSchema,
  createOfferingSchema,
};
