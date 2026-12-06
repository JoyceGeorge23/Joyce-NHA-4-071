import React, { useState, useEffect, useMemo } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  fetchGlobalAssignments,
  fetchMyOfferings,
} from "../../store/professor/professorThunks";
import { createAssignment } from "../../services/professorService";
import {
  Plus,
  Calendar,
  Clock,
  Users,
  CheckCircle,
  Search,
  Download,
  Paperclip,
  X,
} from "lucide-react";

const AssignmentsPage = () => {
  const dispatch = useDispatch();
  const { assignments, offerings, loading, error } = useSelector(
    (state) => state.professor
  );

  const [activeTab, setActiveTab] = useState("All Assignments");
  const [courseFilter, setCourseFilter] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [formData, setFormData] = useState({
    offeringId: "",
    title: "",
    dueDate: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
    maxScore: 100,
  });

  const tabs = ["All Assignments", "Active", "Past Due"];

  useEffect(() => {
    dispatch(fetchGlobalAssignments());
    dispatch(fetchMyOfferings());
  }, [dispatch]);

  const offeringList = useMemo(
    () => (Array.isArray(offerings) ? offerings : []),
    [offerings]
  );

  useEffect(() => {
    if (!formData.offeringId && offeringList.length > 0) {
      setFormData((prev) => ({ ...prev, offeringId: offeringList[0]._id }));
    }
  }, [offeringList, formData.offeringId]);

  const rawList = useMemo(
    () => (Array.isArray(assignments?.list) ? assignments.list : []),
    [assignments]
  );

  const normalizedList = useMemo(() => {
    const now = Date.now();
    return rawList.map((a, idx) => {
      const dueMs = a?.dueDate ? new Date(a.dueDate).getTime() : NaN;
      const isValidDate = !Number.isNaN(dueMs);
      const isPast = isValidDate && dueMs < now;
      const daysDiff = isValidDate
        ? Math.ceil((dueMs - now) / (1000 * 60 * 60 * 24))
        : null;

      let dueIn = String(a?.dueIn ?? "");
      if (!dueIn && daysDiff !== null) {
        if (daysDiff < 0) dueIn = `Past due (${Math.abs(daysDiff)}d ago)`;
        else if (daysDiff === 0) dueIn = "Due today";
        else dueIn = `Due in ${daysDiff}d`;
      }

      const attachmentText = String(
        a?.attachment ?? (a?.maxScore ? `Max Score: ${a.maxScore} pts` : "No attachment")
      );

      const courseCode = String(a?.courseCode ?? a?.courseId ?? "COURSE");
      const courseName = String(a?.courseName ?? "");
      const percentage = Number(a?.percentage ?? (isPast ? 100 : 0));

      return {
        ...a,
        key: String(a?._id ?? a?.id ?? `assign-${idx}`),
        title: String(a?.title ?? "Untitled Assignment"),
        courseCode,
        courseName,
        attachmentText,
        dueDateFormatted: isValidDate
          ? new Date(dueMs).toLocaleDateString()
          : String(a?.dueDate ?? "TBD"),
        dueIn,
        isPast,
        percentage: Number.isFinite(percentage) ? Math.min(100, Math.max(0, percentage)) : 0,
        maxScore: Number(a?.maxScore ?? 100),
      };
    });
  }, [rawList]);

  const courseOptions = useMemo(() => {
    const codes = new Set();
    normalizedList.forEach((a) => {
      if (a.courseCode) codes.add(a.courseCode);
    });
    offeringList.forEach((o) => {
      if (o.courseId?.code) codes.add(o.courseId.code);
    });
    return Array.from(codes);
  }, [normalizedList, offeringList]);

  const filteredList = useMemo(() => {
    const q = String(searchQuery ?? "").trim().toLowerCase();
    return normalizedList.filter((a) => {
      if (activeTab === "Active" && a.isPast) return false;
      if (activeTab === "Past Due" && !a.isPast) return false;
      if (courseFilter !== "ALL" && a.courseCode !== courseFilter) return false;
      if (q) {
        const hay = `${a.title} ${a.courseCode} ${a.courseName} ${a.attachmentText}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [normalizedList, activeTab, courseFilter, searchQuery]);

  if (error) {
    return (
      <div className="p-8 text-danger font-heading font-bold text-xl flex items-center justify-center h-full">
        {error}
      </div>
    );
  }

  if (loading && !assignments) {
    return (
      <div className="p-8 text-white font-heading font-bold text-xl flex items-center justify-center h-full">
        Loading assignments...
      </div>
    );
  }

  const metrics = assignments?.metrics || {
    pending: normalizedList.filter((a) => !a.isPast).length,
    activeDeadlines: normalizedList.filter((a) => !a.isPast).length,
    totalStudents: 0,
    completionRate: "0%",
  };

  const handleCreateAssignment = async (e) => {
    e.preventDefault();
    if (!formData.offeringId || !formData.title.trim() || !formData.dueDate) {
      setFeedback({ type: "error", text: "Please fill in course, title, and due date." });
      return;
    }

    setSaving(true);
    setFeedback(null);
    const res = await createAssignment({
      offeringId: formData.offeringId,
      title: formData.title.trim(),
      dueDate: formData.dueDate,
      maxScore: Number(formData.maxScore) || 100,
    });
    setSaving(false);

    if (res?.success) {
      setFeedback({
        type: "success",
        text: `Assignment "${formData.title.trim()}" created and saved.`,
      });
      setFormData((prev) => ({ ...prev, title: "" }));
      setShowModal(false);
      dispatch(fetchGlobalAssignments());
    } else {
      setFeedback({
        type: "error",
        text: res?.error || "Failed to create assignment.",
      });
    }
  };

  const handleExportCsv = () => {
    const header = "Title,Course,Due Date,Max Score,Status";
    const rows = filteredList.map(
      (a) =>
        `"${a.title.replace(/"/g, '""')}","${a.courseCode}","${a.dueDateFormatted}","${a.maxScore}","${a.isPast ? "Past Due" : "Active"}"`
    );
    const blob = new Blob([[header, ...rows].join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "professor-assignments.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex flex-col gap-6 w-full max-w-7xl mx-auto text-text-primary relative pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="flex flex-col">
          <h1 className="font-heading font-bold text-[32px] m-0 text-white leading-tight">
            Global Assignments
          </h1>
          <p className="font-heading text-sm text-text-secondary mt-1">
            Manage and review all student coursework across your active courses.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setFeedback(null);
            setShowModal(true);
          }}
          className="flex items-center gap-2 px-5 py-2.5 bg-primary text-bg-page font-bold border-none rounded hover:opacity-90 cursor-pointer transition-opacity shadow-lg shadow-[rgba(52,211,153,0.2)]"
        >
          <Plus size={18} /> Create New Assignment
        </button>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`px-4 py-3 rounded-lg border text-sm font-medium flex items-center justify-between ${
            feedback.type === "success"
              ? "bg-[rgba(52,211,153,0.12)] border-primary text-primary"
              : "bg-[rgba(248,113,113,0.12)] border-danger text-danger"
          }`}
        >
          <span>{feedback.text}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="bg-transparent border-none text-current cursor-pointer"
          >
            <X size={15} />
          </button>
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-bg-light rounded-xl p-5 border border-primary relative overflow-hidden flex flex-col justify-between">
          <span className="text-xs text-text-secondary font-bold uppercase tracking-wider mb-2 relative z-10">
            Total Assignments
          </span>
          <span className="text-4xl font-bold text-primary relative z-10 block mb-2">
            {normalizedList.length}
          </span>
          <span className="text-[11px] text-text-secondary relative z-10">
            Across {courseOptions.length} courses
          </span>
          <div className="absolute right-[-10px] bottom-[-10px] opacity-10">
            <ClipboardListIcon size={100} />
          </div>
        </div>

        <div className="bg-bg-light rounded-xl p-5 border border-border relative overflow-hidden flex flex-col justify-between">
          <span className="text-xs text-text-secondary font-bold uppercase tracking-wider mb-2 relative z-10">
            Active Deadlines
          </span>
          <span className="text-4xl font-bold text-primary relative z-10 block mb-2">
            {String(metrics.activeDeadlines ?? 0).padStart(2, "0")}
          </span>
          <span className="text-[11px] text-text-secondary relative z-10">
            Upcoming submissions
          </span>
          <div className="absolute right-[-10px] bottom-[-10px] opacity-10">
            <Clock size={100} />
          </div>
        </div>

        <div className="bg-bg-light rounded-xl p-5 border border-border relative overflow-hidden flex flex-col justify-between">
          <span className="text-xs text-text-secondary font-bold uppercase tracking-wider mb-2 relative z-10">
            Total Students
          </span>
          <span className="text-4xl font-bold text-white relative z-10 block mb-2">
            {metrics.totalStudents ?? 0}
          </span>
          <span className="text-[11px] text-text-secondary relative z-10">
            Active course enrollments
          </span>
          <div className="absolute right-[-10px] bottom-[-10px] opacity-10">
            <Users size={100} />
          </div>
        </div>

        <div className="bg-bg-light rounded-xl p-5 border border-border relative overflow-hidden flex flex-col justify-between">
          <span className="text-xs text-text-secondary font-bold uppercase tracking-wider mb-2 relative z-10">
            Completion Rate
          </span>
          <span className="text-4xl font-bold text-white relative z-10 block mb-2">
            {metrics.completionRate || "0%"}
          </span>
          <span className="text-[11px] text-text-secondary relative z-10">
            Graded coursework ratio
          </span>
          <div className="absolute right-[-10px] bottom-[-10px] opacity-10">
            <CheckCircle size={100} />
          </div>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="flex flex-col md:flex-row justify-between items-stretch md:items-end gap-4 border-b border-border pb-4 mt-2">
        <div className="flex gap-6">
          {tabs.map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className={`bg-transparent border-none cursor-pointer pb-4 -mb-4 font-heading font-bold text-sm transition-colors ${
                activeTab === tab
                  ? "text-primary border-b-2 border-primary"
                  : "text-text-secondary hover:text-white"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search
              size={14}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search assignments..."
              className="pl-9 pr-3 py-2 bg-[#121620] border border-border rounded text-sm text-white placeholder-text-secondary outline-none focus:border-primary w-48"
            />
          </div>

          <select
            value={courseFilter}
            onChange={(e) => setCourseFilter(e.target.value)}
            className="bg-[#121620] border border-border text-white text-sm rounded px-3 py-2 outline-none focus:border-primary cursor-pointer"
          >
            <option value="ALL">All Courses</option>
            {courseOptions.map((code) => (
              <option key={code} value={code}>
                {code}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleExportCsv}
            className="flex items-center gap-2 px-4 py-2 bg-transparent border border-border text-text-secondary rounded text-sm hover:text-white transition-colors cursor-pointer"
          >
            <Download size={16} /> Export CSV
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="flex flex-col">
        <div className="grid grid-cols-12 gap-4 py-3 px-2 border-b border-border text-[11px] text-text-secondary font-bold uppercase tracking-wider items-center mb-2">
          <div className="col-span-4">Assignment Details</div>
          <div className="col-span-3">Course</div>
          <div className="col-span-3">Due Date</div>
          <div className="col-span-2 text-right">Max Score</div>
        </div>

        {filteredList.length === 0 ? (
          <div className="bg-bg-light border border-border rounded-lg p-10 text-center text-sm text-text-secondary">
            No assignments found matching your filters. Click &quot;Create New Assignment&quot; to add one.
          </div>
        ) : (
          filteredList.map((assignment) => {
            const attStr = String(assignment.attachmentText ?? "");
            const dueInStr = String(assignment.dueIn ?? "");
            const hasPdf = attStr.toLowerCase().includes(".pdf");
            const isOverdueText = attStr.toLowerCase().includes("overdue");
            const isPastLabel = dueInStr.toLowerCase().includes("past");

            return (
              <div
                key={assignment.key}
                className="grid grid-cols-12 gap-4 p-4 mb-3 bg-bg-light border border-border rounded-lg items-center relative overflow-hidden hover:border-primary/40 transition-colors"
              >
                <div className="col-span-4 flex flex-col gap-1 pl-1">
                  <span className="font-bold text-white text-[15px]">
                    {assignment.title}
                  </span>
                  <span className="text-xs text-text-secondary flex items-center gap-1.5">
                    {hasPdf ? <Paperclip size={12} /> : null}
                    <span className={isOverdueText ? "text-danger italic" : ""}>
                      {attStr}
                    </span>
                  </span>
                </div>

                <div className="col-span-3 flex flex-col gap-1 items-start">
                  <span className="px-2 py-0.5 bg-[rgba(255,255,255,0.05)] border border-[rgba(255,255,255,0.1)] rounded text-[10px] font-mono text-primary font-bold">
                    {assignment.courseCode}
                  </span>
                  <span className="text-xs text-text-secondary truncate max-w-full">
                    {assignment.courseName}
                  </span>
                </div>

                <div className="col-span-3 flex flex-col gap-1">
                  <span className="text-sm text-white flex items-center gap-1.5">
                    <Calendar size={14} className="text-text-secondary" />
                    {assignment.dueDateFormatted}
                  </span>
                  {dueInStr && (
                    <span
                      className={`text-[10px] font-bold uppercase tracking-wider ${
                        isPastLabel ? "text-text-secondary opacity-70" : "text-primary"
                      }`}
                    >
                      {dueInStr}
                    </span>
                  )}
                </div>

                <div className="col-span-2 text-right">
                  <span className="inline-block px-3 py-1 rounded-full text-xs font-mono font-bold bg-[rgba(52,211,153,0.12)] text-primary border border-primary/30">
                    {assignment.maxScore} pts
                  </span>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Create Assignment Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="bg-[#161B22] border border-border rounded-xl w-full max-w-md p-6 shadow-2xl space-y-5">
            <div className="flex justify-between items-center border-b border-border pb-3">
              <h3 className="font-heading font-bold text-lg text-white m-0">
                Create New Assignment
              </h3>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="bg-transparent border-none text-text-secondary hover:text-white cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreateAssignment} className="space-y-4">
              <div>
                <label className="block text-[11px] uppercase font-bold text-text-secondary mb-1">
                  Course Offering
                </label>
                <select
                  required
                  value={formData.offeringId}
                  onChange={(e) =>
                    setFormData({ ...formData, offeringId: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-[#121620] border border-border rounded text-sm text-white outline-none focus:border-primary"
                >
                  {offeringList.length === 0 ? (
                    <option value="">No offerings available</option>
                  ) : (
                    offeringList.map((o) => (
                      <option key={o._id} value={o._id}>
                        {o.courseId?.code || "COURSE"}: {o.courseId?.name || "Untitled"}
                      </option>
                    ))
                  )}
                </select>
              </div>

              <div>
                <label className="block text-[11px] uppercase font-bold text-text-secondary mb-1">
                  Assignment Title
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Lab 3 — Graph Algorithms"
                  value={formData.title}
                  onChange={(e) =>
                    setFormData({ ...formData, title: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-[#121620] border border-border rounded text-sm text-white outline-none focus:border-primary"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] uppercase font-bold text-text-secondary mb-1">
                    Due Date
                  </label>
                  <input
                    type="date"
                    required
                    value={formData.dueDate}
                    onChange={(e) =>
                      setFormData({ ...formData, dueDate: e.target.value })
                    }
                    className="w-full px-3 py-2 bg-[#121620] border border-border rounded text-sm text-white outline-none focus:border-primary"
                  />
                </div>
                <div>
                  <label className="block text-[11px] uppercase font-bold text-text-secondary mb-1">
                    Max Score
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={1000}
                    required
                    value={formData.maxScore}
                    onChange={(e) =>
                      setFormData({ ...formData, maxScore: e.target.value })
                    }
                    className="w-full px-3 py-2 bg-[#121620] border border-border rounded text-sm text-white outline-none focus:border-primary"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 bg-transparent border border-border rounded text-xs font-bold uppercase text-text-secondary hover:text-white cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 bg-primary text-bg-page rounded text-xs font-bold uppercase border-none cursor-pointer disabled:opacity-50"
                >
                  {saving ? "Creating..." : "Create Assignment"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

// SVG Icon Helper
const ClipboardListIcon = ({ size }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <rect x="8" y="2" width="8" height="4" rx="1" ry="1"></rect>
    <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"></path>
    <path d="M12 11h4"></path>
    <path d="M12 16h4"></path>
    <path d="M8 11h.01"></path>
    <path d="M8 16h.01"></path>
  </svg>
);

export default AssignmentsPage;
