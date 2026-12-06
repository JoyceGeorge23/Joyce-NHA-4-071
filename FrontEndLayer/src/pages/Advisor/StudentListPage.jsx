import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAdvisor } from "../../hooks/useAdvisor";
import PageHeader from "../../shared/components/PageHeader";
import LoadingSkeleton from "../../shared/components/LoadingSkeleton";
import { ROUTES } from "../../routes/RoutePaths";
import { Search, Eye, GraduationCap } from "lucide-react";

const StudentListPage = () => {
  const { assignedStudents, loading, loadStudents } = useAdvisor();
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [filterStanding, setFilterStanding] = useState("all");

  useEffect(() => {
    loadStudents();
  }, [loadStudents]);

  if (loading && !assignedStudents) {
    return (
      <div className="max-w-6xl mx-auto py-4">
        <LoadingSkeleton type="table" count={5} />
      </div>
    );
  }

  const students = Array.isArray(assignedStudents)
    ? assignedStudents
    : assignedStudents?.students || [];
  const filtered = students.filter((student) => {
    const name = (student.name || student.userId?.name || "").toLowerCase();
    const uid = (student.universityId || student.userId?.universityId || "").toLowerCase();
    const matchesSearch =
      !search.trim() ||
      name.includes(search.trim().toLowerCase()) ||
      uid.includes(search.trim().toLowerCase());

    const atRisk = student.isAtRisk || (typeof student.GPA === "number" && student.GPA < 2.0);
    if (filterStanding === "at_risk") return matchesSearch && atRisk;
    if (filterStanding === "good") return matchesSearch && !atRisk;
    return matchesSearch;
  });

  return (
    <div className="flex flex-col gap-6 max-w-6xl mx-auto pb-10">
      <PageHeader
        title="Assigned Students"
        subtitle="View and monitor academic progress for all advisees assigned to you."
      >
        <button
          onClick={() => navigate(ROUTES.ADVISOR.GRADUATION)}
          className="flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-lg bg-white text-primary font-medium text-sm hover:bg-gray-50 cursor-pointer transition-colors"
        >
          <GraduationCap size={16} />
          <span>Graduation Audit</span>
        </button>
      </PageHeader>

      <div className="bg-white border border-gray-100 shadow-sm rounded-xl overflow-hidden">
        <div className="p-4 border-b border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            {[
              { id: "all", label: `All (${students.length})` },
              {
                id: "at_risk",
                label: `At-Risk (${students.filter((s) => s.isAtRisk || (s.GPA ?? 4) < 2.0).length})`,
              },
              {
                id: "good",
                label: `Good Standing (${students.filter((s) => !(s.isAtRisk || (s.GPA ?? 4) < 2.0)).length})`,
              },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setFilterStanding(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border-none cursor-pointer transition-colors ${
                  filterStanding === tab.id
                    ? "bg-primary text-white"
                    : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                }`}
              >
                {tab.label}
              </button>
            ))}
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
              placeholder="Search student or ID..."
              className="pl-9 pr-3 py-1.5 border border-gray-300 rounded-lg text-sm text-gray-800 focus:outline-none focus:border-primary w-64"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-100">
                <th className="py-3 px-6 font-heading font-semibold text-xs text-gray-500 uppercase tracking-wider">
                  Name
                </th>
                <th className="py-3 px-4 font-heading font-semibold text-xs text-gray-500 uppercase tracking-wider">
                  University ID
                </th>
                <th className="py-3 px-4 font-heading font-semibold text-xs text-gray-500 uppercase tracking-wider">
                  Department
                </th>
                <th className="py-3 px-4 font-heading font-semibold text-xs text-gray-500 uppercase tracking-wider">
                  Level
                </th>
                <th className="py-3 px-4 font-heading font-semibold text-xs text-gray-500 uppercase tracking-wider">
                  GPA
                </th>
                <th className="py-3 px-4 font-heading font-semibold text-xs text-gray-500 uppercase tracking-wider">
                  Standing
                </th>
                <th className="py-3 px-6 text-right font-heading font-semibold text-xs text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-gray-500 text-sm">
                    No assigned students found.
                  </td>
                </tr>
              ) : (
                filtered.map((student) => {
                  const sid = student._id || student.id;
                  const gpa = student.GPA;
                  const atRisk = student.isAtRisk || (typeof gpa === "number" && gpa < 2.0);
                  return (
                    <tr
                      key={sid}
                      onClick={() =>
                        navigate(ROUTES.ADVISOR.STUDENT_PROGRESS.replace(":id", sid))
                      }
                      className="hover:bg-gray-50/70 transition-colors cursor-pointer"
                    >
                      <td className="py-3.5 px-6">
                        <div className="font-medium text-sm text-gray-900">
                          {student.name || student.userId?.name || "Unknown"}
                        </div>
                        <div className="text-xs text-gray-500">
                          {student.email || student.userId?.email || ""}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-gray-700 text-xs font-mono">
                        {student.universityId || student.userId?.universityId || "N/A"}
                      </td>
                      <td className="py-3.5 px-4 text-gray-600 text-sm">
                        {student.departmentName || student.program || "General"}
                      </td>
                      <td className="py-3.5 px-4 text-gray-600 text-sm">
                        Level {student.level ?? "N/A"}
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`font-mono font-bold text-sm ${
                            atRisk ? "text-red-600" : "text-primary"
                          }`}
                        >
                          {typeof gpa === "number" ? gpa.toFixed(2) : "N/A"}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-medium ${
                            atRisk
                              ? "bg-red-50 text-red-700 border border-red-200"
                              : "bg-emerald-50 text-emerald-700 border border-emerald-200"
                          }`}
                        >
                          {atRisk ? student.riskReason || "At-Risk" : "Good Standing"}
                        </span>
                      </td>
                      <td className="py-3.5 px-6 text-right">
                        <button
                          onClick={() =>
                            navigate(ROUTES.ADVISOR.STUDENT_PROGRESS.replace(":id", sid))
                          }
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-purple-50 text-primary rounded-lg text-xs font-semibold hover:bg-purple-100 border-none cursor-pointer transition-colors"
                        >
                          <Eye size={13} />
                          <span>View Progress</span>
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default StudentListPage;
