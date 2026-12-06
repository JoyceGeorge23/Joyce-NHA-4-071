import { fetchService } from './genericFetchService';
import { ComplaintsResponseSchema } from '../Schemas/ResponseSchemas/usersResponseSchema';
import { SemesterListResponseSchema, CurrentSemesterResponseSchema } from '../Schemas/ResponseSchemas/semesterResponseSchema';
import { DepartmentsResponseSchema } from '../Schemas/ResponseSchemas/departmentResponseSchema';
import { AdminReportsResponseSchema } from '../Schemas/ResponseSchemas/adminReportsResponseSchema';
import { AdminRegistrationStatsResponseSchema } from '../Schemas/ResponseSchemas/adminRegistrationStatsResponseSchema';
import { AdminDashboardResponseSchema } from '../Schemas/ResponseSchemas/adminDashboardResponseSchema';
import { AdminUsersResponseSchema } from '../Schemas/ResponseSchemas/adminUsersResponseSchema';

// --- Dashboard ---
export const getAdminDashboard = () =>
  fetchService('/admin/dashboard', { method: 'GET' });

// --- Users Management ---
export const getAllUsers = () =>
  fetchService('/admin/users', { method: 'GET' }, AdminUsersResponseSchema);

export const setUserRole = (userId, role) =>
  fetchService(`/admin/users/${userId}`, { method: 'PATCH', data: { role } });

export const withdrawUser = (userId) =>
  fetchService(`/admin/users/${userId}`, { method: 'PATCH', data: { isActive: false } });

export const createUser = (data) =>
  fetchService('/admin/users', { method: 'POST', data });

export const updateUser = (userId, data) =>
  fetchService(`/admin/users/${userId}`, { method: 'PATCH', data });

export const toggleUserStatus = (userId, isActive) =>
  fetchService(`/admin/users/${userId}/status`, { method: 'PATCH', data: { isActive } });

// --- Complaints Management ---
export const getAllComplaints = () =>
  fetchService('/admin/complaints', { method: 'GET' }, ComplaintsResponseSchema);

export const updateComplaintStatus = (complaintId, status) =>
  fetchService(`/admin/complaints/${complaintId}`, { method: 'PATCH', data: { status } });

// --- Semesters Configuration ---
export const getAllSemesters = () =>
  fetchService('/semesters', { method: 'GET' }, SemesterListResponseSchema);

export const getCurrentSemester = () =>
  fetchService('/semesters/current', { method: 'GET' }, CurrentSemesterResponseSchema);

export const createSemester = (data) =>
  fetchService('/admin/semesters', { method: 'POST', data });

export const updateSemesterStatus = (semesterId, data) =>
  fetchService(`/admin/semesters/${semesterId}`, { method: 'PATCH', data });

export const updateSemester = (semesterId, data) =>
  fetchService(`/admin/semesters/${semesterId}`, { method: 'PATCH', data });

export const getDemographics = () =>
  fetchService('/departments', { method: 'GET' }, DepartmentsResponseSchema);

export const getReports = () =>
  fetchService('/admin/reports', { method: 'GET' }, AdminReportsResponseSchema);

export const getRegistrationStats = () =>
  fetchService('/admin/registration-stats', { method: 'GET' }, AdminRegistrationStatsResponseSchema);

export const getSettings = () =>
  fetchService('/admin/settings', { method: 'GET' });

export const updateSettings = (data) =>
  fetchService('/admin/settings', { method: 'PUT', data });

// --- Departments Management ---
export const getDepartments = () =>
  fetchService('/departments', { method: 'GET' }, DepartmentsResponseSchema);

export const createDepartment = (data) =>
  fetchService('/departments', { method: 'POST', data });

export const updateDepartment = (departmentId, data) =>
  fetchService(`/admin/departments/${departmentId}`, { method: 'PATCH', data });

// --- Courses Management ---
export const getAdminCourses = () =>
  fetchService('/courses/available', { method: 'GET' });

export const createAdminCourse = (data) =>
  fetchService('/admin/courses', { method: 'POST', data });

// --- Registration Control & Overrides ---
export const getRegistrationOverrides = () =>
  fetchService('/admin/registration-overrides', { method: 'GET' });

export const processRegistrationOverride = (overrideId, status, reason) =>
  fetchService(`/admin/registration-overrides/${overrideId}`, { method: 'PATCH', data: { status, reason } });

// --- Reports & Analytics ---
export const getAdminReports = () =>
  fetchService('/admin/reports', { method: 'GET' });

// --- System Settings ---
export const getAdminSettings = () =>
  fetchService('/admin/settings', { method: 'GET' });

export const updateAdminSettings = (data) =>
  fetchService('/admin/settings', { method: 'PUT', data });
