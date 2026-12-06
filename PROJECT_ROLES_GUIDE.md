# Morshed Academic Portal — Project & Roles Guide

## 1. Project Overview

**Morshed Academic Portal** is a full-stack university management platform built to connect **Students**, **Professors**, **Academic Advisors**, and **Administrators** in a single role-based web application. Every action—from course creation and attendance tracking to grade publishing, advising sessions, and complaint resolution—is persisted in MongoDB and reflected across all connected roles.

### System Architecture

| Layer | Technology Stack | Local URL / Port | Responsibility |
| :--- | :--- | :--- | :--- |
| **Frontend** (`FrontEndLayer/`) | React, Vite, Tailwind CSS v4, Redux Toolkit, React Router, Recharts, Zod | `http://localhost:5173` | Role-based dashboards, interactive forms/tables, client-side validation, and multi-language UI (`English`, `Arabic` with RTL layout, `French`). |
| **Backend** (`BackEndLayer/`) | Node.js, Express, Mongoose, JWT Auth, Zod Validation | `http://localhost:5000/api` | REST API endpoints, role-based access control (`protect` & `authorize` middleware), GPA recalculation, and cross-role notifications. |
| **Database** | MongoDB Atlas | Configured via `MONGO_URI` | Stores users, role profiles, departments, semesters, courses, course offerings, enrollments, attendance, assignments, exams, advising sessions, complaints, payments, study plans, notifications, and system settings. |

### How Everything Connects
1. **Authentication & Routing:** Users sign in at `/login` (using either their **University ID** or **Email**) or register a new student account at `/register`. The backend returns a signed JWT (`Bearer` token), and `ProtectedRoute` on the frontend routes each user strictly to their role's portal (`/student/*`, `/professor/*`, `/advisor/*`, or `/admin/*`).
2. **Real-Time Cross-Role Sync:**
   - When a **Professor** creates a new course offering, it becomes available for **Student** registration.
   - When a **Professor** submits a grade, the backend automatically recalculates and saves the **Student's** cumulative GPA and sends a notification.
   - When a **Student** submits a complaint or requests an advising session, it is automatically routed to their assigned **Advisor** with a notification.
   - When an **Advisor** updates a session or resolves a complaint, the **Student** is notified and sees the updated status immediately.
   - When an **Admin** configures courses, departments, semesters, users, or academic policies, the updates apply system-wide.

### Running the Project Locally

1. **Install dependencies:**
   ```bash
   cd BackEndLayer && npm install
   cd ../FrontEndLayer && npm install
   ```
2. **Configure environment files:**
   - `BackEndLayer/.env`: Set `MONGO_URI`, `JWT_SECRET`, and `PORT=5000`.
   - `FrontEndLayer/.env`: Set `VITE_API_URL=http://localhost:5000/api` and `VITE_USE_DUMMY_DATA=false`.
3. **Seed sample data (optional, for a fresh database):**
   ```bash
   cd BackEndLayer
   npm run seed:data
   ```
4. **Start both development servers (in two terminals):**
   ```bash
   # Terminal 1 — Backend API (port 5000)
   cd BackEndLayer
   npm run dev

   # Terminal 2 — Frontend App (port 5173)
   cd FrontEndLayer
   npm run dev
   ```
5. **Sign in:** Open `http://localhost:5173/login`. For local test accounts across all four roles, refer to your local `TEST_CREDENTIALS.md` file (git-ignored for security).

---

## 2. Role-by-Role Guide

### 🎓 Student Portal (`/student/*`)
**Primary Purpose:** Manage academic progress, register for courses, monitor schedules and attendance, handle tuition payments, and communicate with advisors.

**Day-to-Day Responsibilities:**
- Track cumulative GPA, earned credits, academic standing, and course progress.
- Browse available course offerings and enroll or drop courses during open registration windows.
- Monitor weekly class schedules, upcoming exam dates, attendance percentages, and official transcripts.
- Request advising sessions, submit academic complaints/inquiries, pay tuition balances, and customize interface language (`English`, `العربية`, `Français`).

| Page / Feature | Route | What Students Can Do |
| :--- | :--- | :--- |
| **Dashboard** | `/student/dashboard` | **View** cumulative & major GPA, earned credits, academic standing, GPA trend chart, and active course progress. |
| **Semester Registration** | `/student/semester-registration` | **View** available courses & offerings with seat counts and schedules; **Create/Delete** course enrollments (enroll or drop). |
| **Class Schedule** | `/student/schedule` | **View** weekly timetable of currently enrolled courses, rooms, and instructors. |
| **Exam Schedule** | `/student/exam-schedule` | **View** upcoming midterm and final exam dates, times, and rooms. |
| **Academic Transcript** | `/student/transcript` | **View** semester-by-semester completed courses, grades, credit hours, and cumulative GPA. |
| **Study Plan** | `/student/study-plan` | **View** 4-year degree roadmap, required courses, and completion progress. |
| **Attendance** | `/student/attendance` | **View** per-course attendance percentages and session-by-session status logs (`present`, `late`, `absent`). |
| **GPA Calculator** | `/student/gpa-calculator` | **Simulate** projected semester and cumulative GPA interactively before final grades are posted. |
| **Advising** | `/student/advising` | **View** past and upcoming advising sessions; **Create** new advising session requests routed to their assigned advisor. |
| **Complaints** | `/student/complaints` | **View** submitted tickets and live status updates; **Create** new academic complaints routed to their advisor/admin. |
| **Payments** | `/student/payments` | **View** tuition invoices and payment history; **Create** tuition payments to settle pending balances. |
| **Notifications** | `/student/notifications` | **View** grade postings, advising updates, and complaint alerts; **Update** notifications to mark them as read. |
| **Profile & Settings** | `/student/profile`, `/student/settings` | **View & Update** profile details, GPA visibility preference, and interface language (`en`, `ar`, `fr`). |

---

### 👨‍🏫 Professor Portal (`/professor/*`)
**Primary Purpose:** Deliver courses, track student attendance, manage coursework assignments, publish grades, and monitor student performance.

**Day-to-Day Responsibilities:**
- Review active teaching load, class schedules, and enrolled student rosters.
- Create new course offerings for active semesters with credit hours, schedules, rooms, and seat capacities.
- Record and update daily student attendance per offering and export attendance rosters as CSV.
- Create assignments, submit student grades (automatically syncing student GPAs), and monitor at-risk students in their classes.

| Page / Feature | Route | What Professors Can Do |
| :--- | :--- | :--- |
| **Dashboard** | `/professor/dashboard` | **View** total enrolled students, average attendance, pending grades count, active courses, and class performance chart. |
| **My Courses** | `/professor/courses` | **View** all assigned course offerings with live enrollment, assignment, and grading stats; **Create** new course offerings saved to MongoDB. |
| **Attendance Management** | `/professor/attendance` | **View** enrolled students per offering and historical attendance rates; **Create/Update** daily attendance (`present`, `late`, `absent`) with same-day upsert and CSV export. |
| **Grade Management** | `/professor/grades` | **View** enrolled students and current grades across offerings; **Update/Publish** student grades (triggers automatic GPA recalculation and student notification). |
| **Assignments** | `/professor/assignments` | **View** assignments across course offerings; **Create** new assignments with due dates and max scores. |
| **Student Performance** | `/professor/students` | **View** per-student GPA, attendance engagement, and risk flags (`HEALTHY`, `WARNING`, `CRITICAL`). |
| **Teaching Schedule** | `/professor/schedule` | **View** current semester class timetable, rooms, and time slots. |
| **Notifications** | `/professor/notifications` | **View** system alerts, messages, and academic updates. |

---

### 🧭 Advisor Portal (`/advisor/*`)
**Primary Purpose:** Guide assigned advisees, intervene early for at-risk students, conduct advising sessions, audit graduation eligibility, and resolve student issues.

**Day-to-Day Responsibilities:**
- Monitor assigned advisees' GPAs and attendance rates to spot academic probation or attendance risks early.
- Inspect detailed student progress (enrollments, grades, attendance logs) and run departmental graduation audits.
- Schedule new advising sessions or approve, complete, and cancel student-requested sessions.
- Review and resolve student complaints assigned to them.

| Page / Feature | Route | What Advisors Can Do |
| :--- | :--- | :--- |
| **Dashboard** | `/advisor/dashboard` | **View** KPIs (Total Advisees, At-Risk Students, Open Complaints, Upcoming Sessions), At-Risk Student Monitoring table, recent open issues (with quick **Resolve**), and advising sessions. |
| **At-Risk Monitoring** | `/advisor/at-risk` | **View & Search** all advisees flagged for low GPA (`< 2.0` / `< 2.3`) or low attendance (`< 75%`), with quick links to progress details and session scheduling. |
| **Student List** | `/advisor/students` | **View, Search & Filter** all assigned advisees by academic standing (`All`, `At-Risk`, `Good Standing`) and navigate to individual progress views. |
| **Student Progress Detail** | `/advisor/student-progress/:id` | **View** a specific advisee's cumulative GPA, academic level, credits earned, full enrollment/grade history, and attendance log. |
| **Advising Sessions** | `/advisor/sessions` | **View** all sessions with advisees; **Create** new scheduled sessions; **Update** session statuses (`Approve`, `Complete`, `Cancel`) with student notifications. |
| **Graduation Requirements** | `/advisor/graduation` | **View** degree completion percentage, completed vs. required courses and credits, and completed coursework table for any assigned advisee. |
| **Issue Resolution** | `/advisor/issues` | **View & Filter** student complaints (`All`, `Open`, `Resolved`); **Update** ticket statuses (`In Progress`, `Resolve`, `Reject`) with automatic student notification. |

---

### 🛡️ Admin Portal (`/admin/*`)
**Primary Purpose:** Oversee institution-wide operations, manage user accounts and roles, maintain the academic catalog and calendar, enforce academic policies, and monitor system analytics.

**Day-to-Day Responsibilities:**
- Manage all user accounts across roles (Students, Professors, Advisors, Admins), update roles, and suspend/reactivate accounts.
- Maintain the university course catalog, academic departments, and semester registration timelines.
- Control global registration windows, resolve escalated complaints, configure university academic policies, and review institutional analytics.

| Page / Feature | Route | What Admins Can Do |
| :--- | :--- | :--- |
| **Dashboard** | `/admin/dashboard` | **View** system-wide user counts by role, open complaints, enrollment trends chart, quick management shortcuts, and recent audit trail. |
| **User Management** | `/admin/users` | **View, Search & Filter** all portal accounts by role, status, and department; **Update** user roles and active/suspended account statuses. |
| **Course Management** | `/admin/courses` | **View, Search & Filter** the full university course catalog by department; **Create** new courses with codes, titles, credits, and department assignments. |
| **Department Management** | `/admin/departments` | **View** all academic departments with live faculty and student counts; **Create** new departments. |
| **Semester Configuration** | `/admin/semesters` | **View** semester timelines and inventory; **Create & Update** semesters and registration statuses. |
| **Registration Control** | `/admin/registration` | **View** live semester registration statistics and toggle registration window controls. |
| **Complaint Management** | `/admin/complaints` | **View & Filter** all student complaints across the institution (`All`, `Open`, `Closed`), inspect student details, and **Resolve** tickets. |
| **Reports & Analytics** | `/admin/reports` | **View** enrollment trends, GPA averages by department, retention visuals, and institutional growth breakdowns. |
| **Academic Policies** | `/admin/policies` | **View & Update** university-wide GPA thresholds, attendance requirements, credit load limits, graduation rules, and governance toggles (persisted in MongoDB settings). |
| **System Settings** | `/admin/settings` | **View & Update** API gateway configuration, security protocols (MFA, session timeout), RBAC matrix, and branding settings. |

---

## 3. Test Accounts Reference

All seeded and local test accounts (covering Students, Professors, Advisors, and the System Admin) are documented in **`TEST_CREDENTIALS.md`** in the project root directory. That file is intentionally listed in `.gitignore` so test credentials remain private and are never pushed to GitHub.
