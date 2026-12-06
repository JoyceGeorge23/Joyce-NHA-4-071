import React, { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import { useAdvisor } from "../../hooks/useAdvisor";
import { ROUTES } from "../../routes/RoutePaths";
import PageHeader from "../../shared/components/PageHeader";
import LoadingSkeleton from "../../shared/components/LoadingSkeleton";
import {
  Users,
  AlertTriangle,
  AlertCircle,
  Calendar,
  ArrowRight,
  CheckCircle2,
  Plus,
  Eye,
} from "lucide-react";

const StatCard = ({ label, value, subtitle, icon: Icon, accentColor, iconBg, onClick }) => (
  <div
    onClick={onClick}
    className={`bg-white rounded-xl p-5 shadow-sm border border-gray-100 border-l-4 flex flex-col justify-between gap-3 transition-shadow ${
      onClick ? "cursor-pointer hover:shadow-md" : ""
    }`}
    style={{ borderLeftColor: accentColor }}
  >
    <div className="flex items-center justify-between">
      <span className="font-heading font-semibold text-xs uppercase tracking-wider text-gray-500">
        {label}
      </span>
      <div
        className="w-9 h-9 rounded-lg flex items-center justify-center"
        style={{ backgroundColor: iconBg, color: accentColor }}
      >
        <Icon size={18} />
      </div>
    </div>
    <div>
      <div className="font-heading font-bold text-3xl text-gray-900 leading-tight">
        {value}
      </div>
      {subtitle && (
        <p className="text-xs text-gray-500 mt-1 m-0">{subtitle}</p>
      )}
    </div>
  </div>
);

const statusBadgeClass = (status) => {
  switch (status) {
    case "completed":
    case "resolved":
      return "bg-emerald-50 text-emerald-700 border border-emerald-200";
    case "scheduled":
    case "in_progress":
      return "bg-blue-50 text-blue-700 border border-blue-200";
    case "cancelled":
    case "rejected":
      return "bg-red-50 text-red-700 border border-red-200";
    default:
      return "bg-amber-50 text-amber-700 border border-amber-200";
  }
};

const AdvisorDashboard = () => {
  const {
    dashboardStats,
    statsLoading,
    loadDashboardStats,
    updateIssue,
    error,
  } = useAdvisor();
  const navigate = useNavigate();
  const { user } = useSelector((state) => state.auth);

  useEffect(() => {
    loadDashboardStats();
  }, [loadDashboardStats]);

  if (statsLoading && !dashboardStats) {
    return (
      <div className="max-w-6xl mx-auto py-4">
        <LoadingSkeleton type="card" count={4} />
      </div>
    );
  }

  const {
    advisorName: rawAdvisorName,
    departmentName = "",
    totalAdvisees = 0,
    atRiskAdvisees = 0,
    openComplaintsCount = 0,
    pendingSessionsCount = 0,
    upcomingSessionsCount,
    atRiskStudents = [],
    todaysSessions = [],
    alerts = [],
  } = dashboardStats || {};

  const advisorName = rawAdvisorName || user?.name || user?.fullName || user?.email || "Advisor";
  const activeSessionsCount = upcomingSessionsCount ?? pendingSessionsCount ?? 0;

  const handleQuickResolve = async (issueId) => {
    await updateIssue(issueId, "resolved");
    loadDashboardStats();
  };

  return (
    <div className="flex flex-col gap-7 max-w-6xl mx-auto pb-10">
      {/* Header */}
      <PageHeader
        title="Advisor Overview"
        subtitle={`Welcome back, ${advisorName}${departmentName ? ` • ${departmentName} Department` : ""}. Monitor advisee academic standing, issues, and sessions.`}
      >
        <button
          onClick={() => navigate(ROUTES.ADVISOR.STUDENTS)}
          className="flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-lg bg-white text-primary font-medium text-sm hover:bg-gray-50 cursor-pointer transition-colors"
        >
          <Users size={15} />
          <span>Student List</span>
        </button>
        <button
          onClick={() => navigate(ROUTES.ADVISOR.SESSIONS)}
          className="flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-white font-medium text-sm border-none shadow-sm hover:opacity-95 cursor-pointer transition-opacity"
        >
          <Plus size={15} />
          <span>New Session</span>
        </button>
      </PageHeader>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
          {error}
        </div>
      )}

      {/* KPI Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Total Advisees"
          value={totalAdvisees}
          subtitle="Assigned active students"
          icon={Users}
          accentColor="#4F378A"
          iconBg="#F3EEFF"
          onClick={() => navigate(ROUTES.ADVISOR.STUDENTS)}
        />
        <StatCard
          label="At-Risk Students"
          value={atRiskAdvisees}
          subtitle={atRiskAdvisees > 0 ? "Requires academic intervention" : "All advisees in good standing"}
          icon={AlertTriangle}
          accentColor="#DC2626"
          iconBg="#FEF2F2"
          onClick={() => navigate(ROUTES.ADVISOR.AT_RISK)}
        />
        <StatCard
          label="Open Complaints"
          value={openComplaintsCount}
          subtitle="Pending or in-progress issues"
          icon={AlertCircle}
          accentColor="#D97706"
          iconBg="#FFFBEB"
          onClick={() => navigate(ROUTES.ADVISOR.ISSUES)}
        />
        <StatCard
          label="Upcoming Sessions"
          value={activeSessionsCount}
          subtitle={`${pendingSessionsCount} pending approval`}
          icon={Calendar}
          accentColor="#2563EB"
          iconBg="#EFF6FF"
          onClick={() => navigate(ROUTES.ADVISOR.SESSIONS)}
        />
      </div>

      {/* At-Risk Student Monitoring Section */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-6 py-4 border-b border-gray-100">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-red-50 text-red-600 flex items-center justify-center">
              <AlertTriangle size={16} />
            </div>
            <div>
              <h2 className="font-heading font-semibold text-base text-gray-900 m-0">
                At-Risk Student Monitoring
              </h2>
              <p className="text-xs text-gray-500 m-0">
                Students flagged for GPA below 2.0 or attendance under 75%
              </p>
            </div>
          </div>
          <button
            onClick={() => navigate(ROUTES.ADVISOR.AT_RISK)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-primary bg-purple-50 hover:bg-purple-100 px-3 py-1.5 rounded-lg border-none cursor-pointer transition-colors self-start sm:self-auto"
          >
            <span>View All</span>
            <ArrowRight size={14} />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50/80 border-b border-gray-100">
                <th className="py-3 px-6 font-heading font-semibold text-xs text-gray-500 uppercase tracking-wider">
                  Student
                </th>
                <th className="py-3 px-4 font-heading font-semibold text-xs text-gray-500 uppercase tracking-wider">
                  University ID
                </th>
                <th className="py-3 px-4 font-heading font-semibold text-xs text-gray-500 uppercase tracking-wider">
                  Level / Dept
                </th>
                <th className="py-3 px-4 font-heading font-semibold text-xs text-gray-500 uppercase tracking-wider">
                  GPA
                </th>
                <th className="py-3 px-4 font-heading font-semibold text-xs text-gray-500 uppercase tracking-wider">
                  Attendance
                </th>
                <th className="py-3 px-4 font-heading font-semibold text-xs text-gray-500 uppercase tracking-wider">
                  Risk Indicator
                </th>
                <th className="py-3 px-6 text-right font-heading font-semibold text-xs text-gray-500 uppercase tracking-wider">
                  Action
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {atRiskStudents.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 px-6 text-center text-sm text-gray-500">
                    No at-risk students currently flagged. All advisees are in good standing.
                  </td>
                </tr>
              ) : (
                atRiskStudents.map((stu) => (
                  <tr key={stu._id} className="hover:bg-gray-50/60 transition-colors">
                    <td className="py-3.5 px-6">
                      <div className="font-medium text-sm text-gray-900">{stu.name}</div>
                      {stu.email && (
                        <div className="text-xs text-gray-500">{stu.email}</div>
                      )}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs text-gray-700">
                      {stu.universityId}
                    </td>
                    <td className="py-3.5 px-4 text-sm text-gray-600">
                      Level {stu.level ?? "-"} • {stu.departmentName || "General"}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`font-mono font-bold text-sm ${
                          (stu.GPA ?? 0) < 2.0 ? "text-red-600" : "text-amber-600"
                        }`}
                      >
                        {typeof stu.GPA === "number" ? stu.GPA.toFixed(2) : "N/A"}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-sm font-medium text-gray-700">
                      {stu.attendanceRate !== null && stu.attendanceRate !== undefined
                        ? `${stu.attendanceRate}%`
                        : "—"}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          stu.severity === "critical"
                            ? "bg-red-50 text-red-700 border border-red-200"
                            : "bg-amber-50 text-amber-700 border border-amber-200"
                        }`}
                      >
                        {stu.riskReason || "At-Risk"}
                      </span>
                    </td>
                    <td className="py-3.5 px-6 text-right">
                      <button
                        onClick={() =>
                          navigate(
                            ROUTES.ADVISOR.STUDENT_PROGRESS.replace(":id", stu._id)
                          )
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-primary bg-purple-50 hover:bg-purple-100 border-none cursor-pointer transition-colors"
                      >
                        <Eye size={13} />
                        <span>Inspect</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Bottom Grid: Recent Open Issues & Upcoming Advising Sessions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Open Issues / Complaints */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 flex flex-col">
          <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
                <AlertCircle size={16} />
              </div>
              <h2 className="font-heading font-semibold text-base text-gray-900 m-0">
                Recent Open Issues
              </h2>
            </div>
            <button
              onClick={() => navigate(ROUTES.ADVISOR.ISSUES)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-primary bg-transparent border-none cursor-pointer hover:underline"
            >
              <span>Manage All</span>
              <ArrowRight size={13} />
            </button>
          </div>

          <div className="divide-y divide-gray-100 flex-1">
            {alerts.length === 0 ? (
              <div className="p-8 text-center text-sm text-gray-500">
                No open student complaints right now.
              </div>
            ) : (
              alerts.slice(0, 5).map((issue) => (
                <div
                  key={issue._id}
                  className="px-6 py-4 flex items-start justify-between gap-4 hover:bg-gray-50/60 transition-colors"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-medium text-sm text-gray-900">
                        {issue.subject || "Student Issue"}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-medium capitalize ${statusBadgeClass(
                          issue.status
                        )}`}
                      >
                        {(issue.status || "pending").replace("_", " ")}
                      </span>
                    </div>
                    <p className="text-xs text-gray-500 mt-1 mb-0 line-clamp-1">
                      <span className="font-medium text-gray-700">
                        {issue.studentName}
                      </span>
                      {issue.universityId ? ` (${issue.universityId})` : ""}
                      {issue.description ? ` — ${issue.description}` : ""}
                    </p>
                  </div>
                  <button
                    onClick={() => handleQuickResolve(issue._id)}
                    title="Mark Resolved"
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 cursor-pointer transition-colors shrink-0"
                  >
                    <CheckCircle2 size={13} />
                    <span>Resolve</span>
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Upcoming / Recent Advising Sessions */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 flex flex-col">
          <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                <Calendar size={16} />
              </div>
              <h2 className="font-heading font-semibold text-base text-gray-900 m-0">
                Advising Sessions
              </h2>
            </div>
            <button
              onClick={() => navigate(ROUTES.ADVISOR.SESSIONS)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-primary bg-transparent border-none cursor-pointer hover:underline"
            >
              <span>View Schedule</span>
              <ArrowRight size={13} />
            </button>
          </div>

          <div className="divide-y divide-gray-100 flex-1">
            {todaysSessions.length === 0 ? (
              <div className="p-8 text-center text-sm text-gray-500">
                No advising sessions scheduled yet.
              </div>
            ) : (
              todaysSessions.slice(0, 5).map((sess) => (
                <div
                  key={sess._id}
                  className="px-6 py-4 flex items-start justify-between gap-4 hover:bg-gray-50/60 transition-colors"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-medium text-sm text-gray-900">
                        {sess.studentName}
                      </span>
                      {sess.universityId && (
                        <span className="font-mono text-xs text-gray-500">
                          ({sess.universityId})
                        </span>
                      )}
                      {sess.semester && (
                        <span className="text-xs text-gray-400">
                          • {sess.semester}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-gray-500 mt-1 mb-0 line-clamp-1">
                      {sess.notes || "General academic advising session"}
                    </p>
                  </div>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium capitalize shrink-0 ${statusBadgeClass(
                      sess.status
                    )}`}
                  >
                    {sess.status || "scheduled"}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdvisorDashboard;
