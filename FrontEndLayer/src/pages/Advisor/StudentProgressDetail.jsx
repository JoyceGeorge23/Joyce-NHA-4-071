import { useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useAdvisor } from "../../hooks/useAdvisor";
import PageHeader from "../../shared/components/PageHeader";
import LoadingSkeleton from "../../shared/components/LoadingSkeleton";
import { ROUTES } from "../../routes/RoutePaths";
import { ArrowLeft, Calendar } from "lucide-react";

const StudentProgressDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { studentProgress, loading, loadStudentProgress } = useAdvisor();

  useEffect(() => {
    if (id) {
      loadStudentProgress(id);
    }
  }, [id, loadStudentProgress]);

  if (loading && !studentProgress) {
    return (
      <div className="max-w-6xl mx-auto py-4">
        <LoadingSkeleton type="card" count={4} />
      </div>
    );
  }

  if (!studentProgress) {
    return (
      <div className="max-w-6xl mx-auto py-12 text-center text-gray-500">
        No student progress data available.
      </div>
    );
  }

  const {
    student,
    enrollments = [],
    attendanceSummary = [],
    totalCreditsEarned,
    completedCoursesCount,
  } = studentProgress;

  return (
    <div className="flex flex-col gap-6 max-w-6xl mx-auto pb-10">
      <PageHeader
        title={student?.name || "Student Progress"}
        subtitle={`${student?.universityId || ""}${student?.departmentName ? ` • ${student.departmentName} Department` : ""}${student?.email ? ` • ${student.email}` : ""}`}
      >
        <button
          onClick={() => navigate(ROUTES.ADVISOR.STUDENTS)}
          className="flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-lg bg-white text-gray-700 font-medium text-sm hover:bg-gray-50 cursor-pointer"
        >
          <ArrowLeft size={15} />
          <span>Back to Students</span>
        </button>
        <button
          onClick={() => navigate(ROUTES.ADVISOR.SESSIONS)}
          className="flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-white font-medium text-sm border-none shadow-sm hover:opacity-95 cursor-pointer"
        >
          <Calendar size={15} />
          <span>Schedule Session</span>
        </button>
      </PageHeader>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-gray-100 shadow-sm rounded-xl p-5 border-l-4 border-l-primary">
          <div className="text-xs uppercase font-semibold text-gray-500 tracking-wider">
            Cumulative GPA
          </div>
          <div
            className={`text-3xl font-bold mt-1 ${
              (student?.GPA ?? 4) < 2.0 ? "text-red-600" : "text-primary"
            }`}
          >
            {student?.GPA?.toFixed(2) ?? "N/A"}
          </div>
        </div>
        <div className="bg-white border border-gray-100 shadow-sm rounded-xl p-5 border-l-4 border-l-blue-600">
          <div className="text-xs uppercase font-semibold text-gray-500 tracking-wider">
            Academic Level
          </div>
          <div className="text-3xl font-bold text-gray-900 mt-1">
            Level {student?.level ?? "N/A"}
          </div>
        </div>
        <div className="bg-white border border-gray-100 shadow-sm rounded-xl p-5 border-l-4 border-l-emerald-600">
          <div className="text-xs uppercase font-semibold text-gray-500 tracking-wider">
            Credits Earned
          </div>
          <div className="text-3xl font-bold text-gray-900 mt-1">
            {totalCreditsEarned ?? 0}
          </div>
        </div>
        <div className="bg-white border border-gray-100 shadow-sm rounded-xl p-5 border-l-4 border-l-amber-500">
          <div className="text-xs uppercase font-semibold text-gray-500 tracking-wider">
            Courses Completed
          </div>
          <div className="text-3xl font-bold text-gray-900 mt-1">
            {completedCoursesCount ?? 0}
          </div>
        </div>
      </div>

      {/* Enrollments */}
      <div className="bg-white border border-gray-100 shadow-sm rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100">
          <h3 className="font-heading font-semibold text-base text-gray-900 m-0">
            Course Enrollments
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-100">
                <th className="py-3 px-6 font-heading font-semibold text-xs text-gray-500 uppercase tracking-wider">
                  Course
                </th>
                <th className="py-3 px-4 font-heading font-semibold text-xs text-gray-500 uppercase tracking-wider">
                  Credits
                </th>
                <th className="py-3 px-4 font-heading font-semibold text-xs text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="py-3 px-6 font-heading font-semibold text-xs text-gray-500 uppercase tracking-wider">
                  Grade
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {enrollments.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-8 text-center text-sm text-gray-500">
                    No course enrollments recorded yet.
                  </td>
                </tr>
              ) : (
                enrollments.map((e, idx) => (
                  <tr key={idx} className="hover:bg-gray-50/70 transition-colors">
                    <td className="py-3.5 px-6 text-gray-900 text-sm font-medium">
                      <span className="font-mono text-primary font-semibold">
                        {e.courseCode || "COURSE"}
                      </span>{" "}
                      — {e.courseName || ""}
                    </td>
                    <td className="py-3.5 px-4 text-gray-600 text-sm">
                      {e.credits ?? "—"}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-medium capitalize ${
                          e.status === "completed"
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                            : e.status === "enrolled"
                              ? "bg-blue-50 text-blue-700 border border-blue-200"
                              : "bg-red-50 text-red-700 border border-red-200"
                        }`}
                      >
                        {e.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-6 font-mono font-semibold text-sm text-gray-800">
                      {e.grade || "In Progress"}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Attendance Summary */}
      <div className="bg-white border border-gray-100 shadow-sm rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100">
          <h3 className="font-heading font-semibold text-base text-gray-900 m-0">
            Recent Attendance Log
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-100">
                <th className="py-3 px-6 font-heading font-semibold text-xs text-gray-500 uppercase tracking-wider">
                  Session Date
                </th>
                <th className="py-3 px-6 font-heading font-semibold text-xs text-gray-500 uppercase tracking-wider">
                  Status
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {attendanceSummary.length === 0 ? (
                <tr>
                  <td colSpan={2} className="py-8 text-center text-sm text-gray-500">
                    No attendance sessions recorded yet.
                  </td>
                </tr>
              ) : (
                attendanceSummary.slice(0, 15).map((att, idx) => (
                  <tr key={idx} className="hover:bg-gray-50/70 transition-colors">
                    <td className="py-3 px-6 text-gray-800 text-sm">
                      {att.date ? new Date(att.date).toLocaleDateString() : "N/A"}
                    </td>
                    <td className="py-3 px-6">
                      <span
                        className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-medium capitalize ${
                          att.status === "present"
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                            : att.status === "late"
                              ? "bg-amber-50 text-amber-700 border border-amber-200"
                              : "bg-red-50 text-red-700 border border-red-200"
                        }`}
                      >
                        {att.status || "unknown"}
                      </span>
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

export default StudentProgressDetail;
