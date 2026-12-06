import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAdvisor } from "../../hooks/useAdvisor";
import { ROUTES } from "../../routes/RoutePaths";
import PageHeader from "../../shared/components/PageHeader";
import LoadingSkeleton from "../../shared/components/LoadingSkeleton";
import { AlertTriangle, ArrowLeft, Eye, Calendar, Search } from "lucide-react";

const AtRisk = () => {
  const { assignedStudents, loading, loadStudents } = useAdvisor();
  const navigate = useNavigate();
  const [search, setSearch] = useState("");

  useEffect(() => {
    loadStudents();
  }, [loadStudents]);

  if (loading && !assignedStudents) {
    return (
      <div className="max-w-6xl mx-auto py-4">
        <LoadingSkeleton type="table" count={4} />
      </div>
    );
  }

  const allStudents = Array.isArray(assignedStudents)
    ? assignedStudents
    : assignedStudents?.students || [];
  const atRiskList = allStudents.filter(
    (s) => s.isAtRisk || (typeof s.GPA === "number" && s.GPA < 2.3)
  );

  const filtered = atRiskList.filter((s) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    const name = (s.name || s.userId?.name || "").toLowerCase();
    const uid = (s.universityId || s.userId?.universityId || "").toLowerCase();
    return name.includes(q) || uid.includes(q);
  });

  return (
    <div className="flex flex-col gap-6 max-w-6xl mx-auto pb-10">
      <PageHeader
        title="At-Risk Student Monitoring"
        subtitle="Advisees requiring academic probation support or attendance intervention."
      >
        <button
          onClick={() => navigate(ROUTES.ADVISOR.DASHBOARD)}
          className="flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-lg bg-white text-gray-700 font-medium text-sm hover:bg-gray-50 cursor-pointer transition-colors"
        >
          <ArrowLeft size={15} />
          <span>Dashboard</span>
        </button>
        <button
          onClick={() => navigate(ROUTES.ADVISOR.SESSIONS)}
          className="flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-white font-medium text-sm border-none shadow-sm hover:opacity-95 cursor-pointer"
        >
          <Calendar size={15} />
          <span>Schedule Intervention</span>
        </button>
      </PageHeader>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="p-4 border-b border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm font-medium text-gray-700">
            <AlertTriangle size={16} className="text-red-600" />
            <span>{filtered.length} At-Risk Advisees</span>
          </div>
          <div className="relative">
            <Search
              size={15}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name or ID..."
              className="pl-9 pr-3 py-1.5 border border-gray-300 rounded-lg text-sm text-gray-800 focus:outline-none focus:border-primary w-64"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-100">
                <th className="py-3 px-6 font-heading font-semibold text-xs text-gray-500 uppercase tracking-wider">
                  Student
                </th>
                <th className="py-3 px-4 font-heading font-semibold text-xs text-gray-500 uppercase tracking-wider">
                  University ID
                </th>
                <th className="py-3 px-4 font-heading font-semibold text-xs text-gray-500 uppercase tracking-wider">
                  Department / Level
                </th>
                <th className="py-3 px-4 font-heading font-semibold text-xs text-gray-500 uppercase tracking-wider">
                  GPA
                </th>
                <th className="py-3 px-4 font-heading font-semibold text-xs text-gray-500 uppercase tracking-wider">
                  Attendance
                </th>
                <th className="py-3 px-4 font-heading font-semibold text-xs text-gray-500 uppercase tracking-wider">
                  Reason
                </th>
                <th className="py-3 px-6 text-right font-heading font-semibold text-xs text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-sm text-gray-500">
                    No at-risk students match your filter.
                  </td>
                </tr>
              ) : (
                filtered.map((s) => (
                  <tr
                    key={s._id}
                    onClick={() =>
                      navigate(ROUTES.ADVISOR.STUDENT_PROGRESS.replace(":id", s._id))
                    }
                    className="hover:bg-gray-50/70 transition-colors cursor-pointer"
                  >
                    <td className="py-3.5 px-6">
                      <div className="font-medium text-sm text-gray-900">
                        {s.name || s.userId?.name}
                      </div>
                      <div className="text-xs text-gray-500">
                        {s.email || s.userId?.email}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs text-gray-700">
                      {s.universityId || s.userId?.universityId}
                    </td>
                    <td className="py-3.5 px-4 text-sm text-gray-600">
                      {s.departmentName || "General"} • Level {s.level ?? "-"}
                    </td>
                    <td className="py-3.5 px-4 font-mono font-bold text-sm text-red-600">
                      {typeof s.GPA === "number" ? s.GPA.toFixed(2) : "N/A"}
                    </td>
                    <td className="py-3.5 px-4 text-sm text-gray-700">
                      {s.attendanceRate !== null && s.attendanceRate !== undefined
                        ? `${s.attendanceRate}%`
                        : "—"}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="inline-flex px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-50 text-red-700 border border-red-200">
                        {s.riskReason || "Academic Risk"}
                      </span>
                    </td>
                    <td className="py-3.5 px-6 text-right">
                      <button
                        onClick={() =>
                          navigate(ROUTES.ADVISOR.STUDENT_PROGRESS.replace(":id", s._id))
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-primary bg-purple-50 hover:bg-purple-100 border-none cursor-pointer"
                      >
                        <Eye size={13} />
                        <span>View Progress</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default AtRisk;
