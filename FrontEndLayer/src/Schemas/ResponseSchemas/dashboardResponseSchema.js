import { z } from 'zod';

const GPATrendSchema = z.object({
  semester: z.string(),
  gpa: z.number(),
  credits: z.number().optional(),
  coursesCount: z.number().optional(),
}).passthrough();
const CourseDataSchema = z.object({ code: z.string(), name: z.string(), credits: z.number(), grade: z.string() });
const CourseProgressSchema = z.object({
  code: z.string(),
  name: z.string(),
  percent: z.number(),
  grade: z.string(),
  creditsEarned: z.number().optional(),
}).passthrough();

export const DashboardResponseSchema = z.object({
  student: z.object({
    name: z.string().optional(),
    GPA: z.number(),
    level: z.number(),
    departmentName: z.string(),
  }).passthrough(),
  currentSemester: z.object({
    name: z.string(),
    registrationStatus: z.string(),
  }).nullable(),
  enrolledCourses: z.number().int(),
  pendingPayments: z.number().int(),
  openComplaints: z.number().int(),
  totalCreditsEarned: z.number().optional(),
  gpaTrend: z.array(GPATrendSchema).optional().default([]),
  currentCourses: z.array(CourseDataSchema).optional().default([]),
  courseProgress: z.array(CourseProgressSchema).optional().default([]),
}).passthrough();
