import { useState, useEffect, useMemo } from "react";
import {
  BookOpen,
  Plus,
  Search,
  Building2,
  Award,
  Layers,
  X,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import {
  getAdminCourses,
  createAdminCourse,
  getDepartments,
} from "../../services/adminService";

const CourseManagement = () => {
  const [courses, setCourses] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [deptFilter, setDeptFilter] = useState("ALL");
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [formData, setFormData] = useState({
    code: "",
    name: "",
    credits: 3,
    departmentId: "",
  });

  const loadData = async () => {
    setLoading(true);
    const [courseRes, deptRes] = await Promise.all([
      getAdminCourses(),
      getDepartments(),
    ]);
    if (courseRes?.success && Array.isArray(courseRes.data)) {
      setCourses(courseRes.data);
    }
    if (deptRes?.success && Array.isArray(deptRes.data)) {
      setDepartments(deptRes.data);
      if (!formData.departmentId && deptRes.data.length > 0) {
        setFormData((prev) => ({ ...prev, departmentId: deptRes.data[0]._id }));
      }
    }
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, []);

  const filteredCourses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return courses.filter((c) => {
      const matchesSearch =
        !q ||
        (c.code || "").toLowerCase().includes(q) ||
        (c.name || "").toLowerCase().includes(q);
      const deptId =
        typeof c.departmentId === "object" ? c.departmentId?._id : c.departmentId;
      const matchesDept = deptFilter === "ALL" || String(deptId) === String(deptFilter);
      return matchesSearch && matchesDept;
    });
  }, [courses, searchQuery, deptFilter]);

  const totalPages = Math.ceil(filteredCourses.length / itemsPerPage) || 1;
  const paginatedCourses = filteredCourses.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const totalCredits = useMemo(
    () => courses.reduce((sum, c) => sum + (Number(c.credits) || 0), 0),
    [courses]
  );

  const handleCreateCourse = async (e) => {
    e.preventDefault();
    if (!formData.code.trim() || !formData.name.trim() || !formData.departmentId) {
      return;
    }
    setSaving(true);
    setFeedback(null);
    const res = await createAdminCourse({
      code: formData.code.trim().toUpperCase(),
      name: formData.name.trim(),
      credits: Number(formData.credits) || 3,
      departmentId: formData.departmentId,
    });
    setSaving(false);

    if (res?.success) {
      setFeedback({
        type: "success",
        text: `Course ${formData.code.trim().toUpperCase()} created successfully.`,
      });
      setIsModalOpen(false);
      setFormData((prev) => ({ ...prev, code: "", name: "", credits: 3 }));
      loadData();
    } else {
      setFeedback({
        type: "error",
        text: res?.error || "Failed to create course.",
      });
    }
  };

  return (
    <div className="space-y-6 pb-12 animate-in fade-in duration-200">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="font-heading font-semibold text-2xl text-admin-text tracking-[-0.24px] m-0">
            Course Catalog Management
          </h1>
          <p className="font-heading text-sm text-admin-text-muted mt-1 m-0">
            Manage university curriculum catalog, credit weights, and departmental course assignments.
          </p>
        </div>

        <button
          onClick={() => {
            setFeedback(null);
            setIsModalOpen(true);
          }}
          className="flex items-center gap-2 px-5 py-2.5 bg-[#ADC6FF] hover:bg-[#8CAEFF] text-[#002E6A] font-heading font-bold text-[11px] uppercase tracking-[0.55px] rounded border-none cursor-pointer shadow-lg shadow-[#ADC6FF]/20 transition-all"
        >
          <Plus size={16} />
          <span>Add New Course</span>
        </button>
      </div>

      {feedback && (
        <div
          className={`px-4 py-3 rounded-lg border text-sm font-heading ${
            feedback.type === "success"
              ? "bg-[#03B5D3]/15 border-[#4CD7F6]/40 text-[#4CD7F6]"
              : "bg-[#93000A]/25 border-[#FFB4AB]/40 text-[#FFB4AB]"
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-admin-card border border-admin-border rounded-lg p-5 flex items-center gap-4">
          <div className="w-11 h-11 rounded bg-[#4D8EFF]/20 flex items-center justify-center text-[#ADC6FF]">
            <BookOpen size={20} />
          </div>
          <div>
            <div className="font-heading font-bold text-[11px] text-admin-text-muted uppercase tracking-[0.55px]">
              Total Catalog Courses
            </div>
            <div className="font-heading font-bold text-3xl text-admin-text mt-0.5">
              {courses.length}
            </div>
          </div>
        </div>

        <div className="bg-admin-card border border-admin-border rounded-lg p-5 flex items-center gap-4">
          <div className="w-11 h-11 rounded bg-[#03B5D3]/20 flex items-center justify-center text-[#4CD7F6]">
            <Building2 size={20} />
          </div>
          <div>
            <div className="font-heading font-bold text-[11px] text-admin-text-muted uppercase tracking-[0.55px]">
              Academic Departments
            </div>
            <div className="font-heading font-bold text-3xl text-[#4CD7F6] mt-0.5">
              {departments.length}
            </div>
          </div>
        </div>

        <div className="bg-admin-card border border-admin-border rounded-lg p-5 flex items-center gap-4">
          <div className="w-11 h-11 rounded bg-[#4F378A]/30 flex items-center justify-center text-[#E9DDFF]">
            <Award size={20} />
          </div>
          <div>
            <div className="font-heading font-bold text-[11px] text-admin-text-muted uppercase tracking-[0.55px]">
              Total Credit Pool
            </div>
            <div className="font-heading font-bold text-3xl text-admin-text mt-0.5">
              {totalCredits} hrs
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-admin-card border border-admin-border rounded-lg p-4 flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-4">
        <div className="flex items-center gap-3">
          <Layers size={15} className="text-admin-text-muted" />
          <span className="font-heading font-bold text-[11px] uppercase tracking-wider text-admin-text-muted">
            Department:
          </span>
          <select
            value={deptFilter}
            onChange={(e) => {
              setDeptFilter(e.target.value);
              setCurrentPage(1);
            }}
            className="bg-[#101415] border border-admin-border rounded px-3 py-1.5 font-heading text-xs text-admin-text focus:outline-none focus:border-admin-accent cursor-pointer"
          >
            <option value="ALL">All Departments ({courses.length})</option>
            {departments.map((d) => (
              <option key={d._id} value={d._id}>
                {d.name} ({d.code})
              </option>
            ))}
          </select>
        </div>

        <div className="relative sm:w-64">
          <Search
            size={14}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-admin-text-muted"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCurrentPage(1);
            }}
            placeholder="Search code or course title..."
            className="w-full pl-9 pr-3 py-1.5 bg-[#101415] border border-admin-border rounded font-heading text-xs text-admin-text placeholder:text-admin-text-muted focus:outline-none focus:border-admin-accent"
          />
        </div>
      </div>

      {/* Courses Table */}
      <div className="bg-admin-card border border-admin-border rounded-lg overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[700px]">
            <thead>
              <tr className="bg-[#272A2C] border-b border-admin-border">
                <th className="py-4 px-6 font-heading font-bold text-[11px] text-admin-text-muted uppercase tracking-[0.55px]">
                  Course Code
                </th>
                <th className="py-4 px-6 font-heading font-bold text-[11px] text-admin-text-muted uppercase tracking-[0.55px]">
                  Course Title
                </th>
                <th className="py-4 px-6 font-heading font-bold text-[11px] text-admin-text-muted uppercase tracking-[0.55px]">
                  Department
                </th>
                <th className="py-4 px-6 font-heading font-bold text-[11px] text-admin-text-muted uppercase tracking-[0.55px]">
                  Credit Hours
                </th>
                <th className="py-4 px-6 font-heading font-bold text-[11px] text-admin-text-muted uppercase tracking-[0.55px] text-right">
                  Status
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-admin-border/40 font-heading">
              {loading ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-admin-text-muted">
                    Loading courses catalog...
                  </td>
                </tr>
              ) : paginatedCourses.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-admin-text-muted">
                    No courses match your search criteria.
                  </td>
                </tr>
              ) : (
                paginatedCourses.map((course) => {
                  const deptObj =
                    typeof course.departmentId === "object"
                      ? course.departmentId
                      : departments.find((d) => String(d._id) === String(course.departmentId));
                  return (
                    <tr
                      key={course._id}
                      className="hover:bg-[#272A2C]/50 transition-colors"
                    >
                      <td className="py-4 px-6 font-mono font-bold text-sm text-[#ADC6FF]">
                        {course.code}
                      </td>
                      <td className="py-4 px-6 font-semibold text-sm text-admin-text">
                        {course.name}
                      </td>
                      <td className="py-4 px-6 text-sm text-admin-text-muted">
                        {deptObj?.name || "General"}{" "}
                        {deptObj?.code ? `(${deptObj.code})` : ""}
                      </td>
                      <td className="py-4 px-6 font-mono text-sm text-admin-text">
                        {course.credits} Credits
                      </td>
                      <td className="py-4 px-6 text-right">
                        <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-[#03B5D3]/20 text-[#4CD7F6] border border-[#4CD7F6]/30">
                          Active
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex justify-between items-center px-6 py-4 bg-[#1D2022] border-t border-admin-border text-xs">
          <span className="text-admin-text-muted font-heading">
            Showing {paginatedCourses.length} of {filteredCourses.length} courses
          </span>
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="p-1.5 text-admin-text-muted hover:text-admin-text disabled:opacity-30 bg-transparent border-none cursor-pointer"
            >
              <ChevronLeft size={16} />
            </button>
            <span className="font-mono text-admin-text px-2">
              Page {currentPage} / {totalPages}
            </span>
            <button
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className="p-1.5 text-admin-text-muted hover:text-admin-text disabled:opacity-30 bg-transparent border-none cursor-pointer"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      </div>

      {/* Add Course Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="bg-[#1D2022] border border-admin-border rounded-xl w-full max-w-md p-6 shadow-2xl space-y-5">
            <div className="flex justify-between items-center border-b border-admin-border pb-3">
              <h3 className="font-heading font-semibold text-lg text-admin-text m-0">
                Add New Catalog Course
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-admin-text-muted hover:text-admin-text bg-transparent border-none cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreateCourse} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-heading text-[11px] uppercase font-bold text-admin-text-muted mb-1">
                    Course Code
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. CS410"
                    value={formData.code}
                    onChange={(e) =>
                      setFormData({ ...formData, code: e.target.value })
                    }
                    className="w-full px-3 py-2 bg-[#101415] border border-admin-border rounded text-sm text-admin-text focus:outline-none focus:border-admin-accent"
                  />
                </div>
                <div>
                  <label className="block font-heading text-[11px] uppercase font-bold text-admin-text-muted mb-1">
                    Credit Hours
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={6}
                    required
                    value={formData.credits}
                    onChange={(e) =>
                      setFormData({ ...formData, credits: e.target.value })
                    }
                    className="w-full px-3 py-2 bg-[#101415] border border-admin-border rounded text-sm text-admin-text focus:outline-none focus:border-admin-accent"
                  />
                </div>
              </div>

              <div>
                <label className="block font-heading text-[11px] uppercase font-bold text-admin-text-muted mb-1">
                  Course Title
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Distributed Cloud Systems"
                  value={formData.name}
                  onChange={(e) =>
                    setFormData({ ...formData, name: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-[#101415] border border-admin-border rounded text-sm text-admin-text focus:outline-none focus:border-admin-accent"
                />
              </div>

              <div>
                <label className="block font-heading text-[11px] uppercase font-bold text-admin-text-muted mb-1">
                  Department
                </label>
                <select
                  required
                  value={formData.departmentId}
                  onChange={(e) =>
                    setFormData({ ...formData, departmentId: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-[#101415] border border-admin-border rounded text-sm text-admin-text focus:outline-none focus:border-admin-accent"
                >
                  {departments.map((d) => (
                    <option key={d._id} value={d._id}>
                      {d.name} ({d.code})
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 bg-transparent border border-admin-border rounded text-xs font-bold uppercase text-admin-text-muted hover:text-admin-text cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 bg-[#ADC6FF] hover:bg-[#8CAEFF] text-[#002E6A] rounded text-xs font-bold uppercase border-none cursor-pointer disabled:opacity-50"
                >
                  {saving ? "Saving..." : "Create Course"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default CourseManagement;
