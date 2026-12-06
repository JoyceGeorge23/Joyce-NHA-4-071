import { useEffect, useState } from "react";
import { useAdvisor } from "../../hooks/useAdvisor";
import PageHeader from "../../shared/components/PageHeader";
import LoadingSkeleton from "../../shared/components/LoadingSkeleton";
import { GraduationCap, BookOpen, Award } from "lucide-react";

const GraduationRequirements = () => {
  const {
    graduationAudit,
    loading,
    assignedStudents,
    loadStudents,
    loadGraduationAudit,
  } = useAdvisor();
  const [selectedStudentId, setSelectedStudentId] = useState("");

  useEffect(() => {
    loadStudents();
  }, [loadStudents]);

  const students = Array.isArray(assignedStudents)
    ? assignedStudents
    : assignedStudents?.students || [];

  useEffect(() => {
    if (!selectedStudentId && students.length > 0) {
      const firstId = students[0]._id;
      setSelectedStudentId(firstId);
      loadGraduationAudit(firstId);
    }
  }, [students, selectedStudentId, loadGraduationAudit]);

  const handleSelectChange = (e) => {
    const nextId = e.target.value;
    setSelectedStudentId(nextId);
    if (nextId) {
      loadGraduationAudit(nextId);
    }
  };

  if (loading && !graduationAudit && students.length === 0) {
    return (
      <div className="max-w-6xl mx-auto py-4">
        <LoadingSkeleton type="card" count={3} />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 max-w-6xl mx-auto pb-10">
      <PageHeader
        title="Graduation Requirements"
        subtitle="Audit degree completion, earned credits, and required departmental coursework."
      />

      <div className="bg-white border border-gray-100 shadow-sm rounded-xl p-5 flex flex-col sm:flex-row sm:items-center gap-4">
        <label className="text-xs font-semibold uppercase tracking-wider text-gray-500 shrink-0">
          Select Advisee:
        </label>
        <select
          value={selectedStudentId}
          onChange={handleSelectChange}
          className="flex-1 px-4 py-2.5 bg-white border border-gray-300 rounded-lg text-gray-900 text-sm focus:outline-none focus:border-primary"
        >
          <option value="">Choose an assigned student...</option>
          {students.map((s) => (
            <option key={s._id} value={s._id}>
              {s.userId?.name || s.name || "Unknown"} —{" "}
              {s.userId?.universityId || s.universityId || ""} (Level {s.level ?? "-"})
            </option>
          ))}
        </select>
      </div>

      {graduationAudit ? (
        <div className="bg-white border border-gray-100 shadow-sm rounded-xl p-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-4">
            <div className="flex items-start gap-3">
              <div className="w-11 h-11 rounded-xl bg-purple-50 text-primary flex items-center justify-center shrink-0">
                <GraduationCap size={22} />
              </div>
              <div>
                <h2 className="font-heading font-semibold text-xl text-gray-900 m-0">
                  {graduationAudit.studentName || "Student"}
                </h2>
                <p className="text-sm text-gray-500 mt-0.5 mb-0">
                  <span className="font-mono">{graduationAudit.universityId || ""}</span>
                  {graduationAudit.departmentName
                    ? ` • ${graduationAudit.departmentName} Department`
                    : ""}
                </p>
              </div>
            </div>
            <div className="sm:text-right">
              <div className="text-3xl font-bold text-primary">
                {graduationAudit.progress ?? 0}%
              </div>
              <div className="text-xs text-gray-500 uppercase tracking-wider font-semibold">
                Degree Completion
              </div>
            </div>
          </div>

          <div className="w-full bg-gray-100 rounded-full h-3 overflow-hidden">
            <div
              style={{ width: `${Math.min(100, graduationAudit.progress ?? 0)}%` }}
              className="bg-primary rounded-full h-3 transition-all"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="bg-gray-50 border border-gray-100 rounded-xl p-4 flex items-center gap-4">
              <div className="w-10 h-10 rounded-lg bg-purple-100 text-primary flex items-center justify-center">
                <BookOpen size={18} />
              </div>
              <div>
                <div className="text-xs uppercase font-semibold text-gray-500 tracking-wider">
                  Completed Courses
                </div>
                <div className="text-2xl font-bold text-gray-900 mt-0.5">
                  {graduationAudit.completedCount ?? 0} /{" "}
                  {graduationAudit.totalRequiredCourses ?? 0}
                </div>
              </div>
            </div>

            <div className="bg-gray-50 border border-gray-100 rounded-xl p-4 flex items-center gap-4">
              <div className="w-10 h-10 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center">
                <Award size={18} />
              </div>
              <div>
                <div className="text-xs uppercase font-semibold text-gray-500 tracking-wider">
                  Earned Credit Hours
                </div>
                <div className="text-2xl font-bold text-gray-900 mt-0.5">
                  {graduationAudit.completedCredits ?? 0} /{" "}
                  {graduationAudit.totalRequiredCredits ?? 0}
                </div>
              </div>
            </div>
          </div>

          <div>
            <h3 className="font-heading font-semibold text-sm text-gray-700 uppercase tracking-wider mb-3">
              Completed Coursework
            </h3>
            <div className="border border-gray-100 rounded-xl overflow-hidden">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-100">
                    <th className="py-3 px-4 font-heading font-semibold text-xs text-gray-500 uppercase tracking-wider">
                      Code
                    </th>
                    <th className="py-3 px-4 font-heading font-semibold text-xs text-gray-500 uppercase tracking-wider">
                      Course Title
                    </th>
                    <th className="py-3 px-4 font-heading font-semibold text-xs text-gray-500 uppercase tracking-wider">
                      Credits
                    </th>
                    <th className="py-3 px-4 font-heading font-semibold text-xs text-gray-500 uppercase tracking-wider">
                      Final Grade
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {!graduationAudit.completedCourses ||
                  graduationAudit.completedCourses.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="py-8 text-center text-sm text-gray-500">
                        No completed courses recorded yet for this student.
                      </td>
                    </tr>
                  ) : (
                    graduationAudit.completedCourses.map((c, idx) => (
                      <tr key={idx} className="hover:bg-gray-50/70 transition-colors">
                        <td className="py-3 px-4 text-primary text-xs font-mono font-semibold">
                          {c.code || "—"}
                        </td>
                        <td className="py-3 px-4 text-gray-900 text-sm font-medium">
                          {c.name || "—"}
                        </td>
                        <td className="py-3 px-4 text-gray-600 text-sm">
                          {c.credits ?? "—"} hrs
                        </td>
                        <td className="py-3 px-4">
                          <span className="inline-flex px-2.5 py-0.5 rounded-full text-xs font-mono font-bold bg-purple-50 text-primary border border-purple-200">
                            {c.grade || "—"}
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
      ) : (
        !loading && (
          <div className="bg-white border border-gray-100 rounded-xl py-12 text-center text-gray-500 text-sm">
            Select an advisee above to view their graduation audit.
          </div>
        )
      )}
    </div>
  );
};

export default GraduationRequirements;
