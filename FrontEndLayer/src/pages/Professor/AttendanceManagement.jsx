import React, { useState, useEffect, useMemo } from "react";
import { useDispatch, useSelector } from "react-redux";
import { fetchAttendanceRecords } from "../../store/professor/professorThunks";
import { markAttendance } from "../../services/professorService";
import {
  Download,
  Calendar,
  CheckCircle2,
  XCircle,
  Clock,
  Search,
  Check,
  X,
  Save,
  RotateCcw,
} from "lucide-react";

const AttendanceManagement = () => {
  const dispatch = useDispatch();
  const { attendance, loading, error } = useSelector((state) => state.professor);

  const [selectedOfferingId, setSelectedOfferingId] = useState("");
  const [selectedDate, setSelectedDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [activeTab, setActiveTab] = useState("unmarked"); // "unmarked" | "marked"
  const [selectedStudents, setSelectedStudents] = useState([]);
  const [studentStatus, setStudentStatus] = useState({});
  const [searchQuery, setSearchQuery] = useState("");
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    dispatch(fetchAttendanceRecords());
  }, [dispatch]);

  const offerings = useMemo(() => attendance?.offerings || [], [attendance]);
  const activeOfferingId = selectedOfferingId || attendance?.activeOfferingId || "";
  const students = useMemo(() => attendance?.students || [], [attendance]);
  const sessions = useMemo(() => attendance?.sessions || [], [attendance]);

  useEffect(() => {
    if (!selectedOfferingId && attendance?.activeOfferingId) {
      setSelectedOfferingId(attendance.activeOfferingId);
    }
  }, [attendance, selectedOfferingId]);

  // Populate only already-saved statuses for the selected date; unsaved students remain unmarked
  useEffect(() => {
    if (students.length === 0) {
      setStudentStatus({});
      setSelectedStudents([]);
      return;
    }

    const matchingSession = sessions.find(
      (s) => s.date && new Date(s.date).toISOString().slice(0, 10) === selectedDate
    );

    const studentIds = new Set(students.map((s) => String(s.id)));
    const nextStatus = {};

    if (matchingSession && Array.isArray(matchingSession.records)) {
      matchingSession.records.forEach((r) => {
        const sid =
          r.studentId && typeof r.studentId === "object"
            ? String(r.studentId._id || "")
            : String(r.studentId || "");
        if (sid && studentIds.has(sid) && r.status) {
          nextStatus[sid] = r.status;
        }
      });
    }

    setStudentStatus(nextStatus);
    setSelectedStudents([]);
  }, [students, sessions, selectedDate]);

  const unmarkedStudents = useMemo(
    () => students.filter((s) => !studentStatus[s.id]),
    [students, studentStatus]
  );

  const markedStudents = useMemo(
    () => students.filter((s) => Boolean(studentStatus[s.id])),
    [students, studentStatus]
  );

  const visibleStudents = useMemo(() => {
    const base = activeTab === "unmarked" ? unmarkedStudents : markedStudents;
    const q = String(searchQuery ?? "").trim().toLowerCase();
    if (!q) return base;
    return base.filter(
      (s) =>
        String(s.name ?? "").toLowerCase().includes(q) ||
        String(s.roll ?? "").toLowerCase().includes(q)
    );
  }, [activeTab, unmarkedStudents, markedStudents, searchQuery]);

  // KPIs computed across ALL enrolled students (both unmarked and marked)
  const liveMetrics = useMemo(() => {
    const total = students.length;
    let present = 0;
    let absent = 0;
    let late = 0;
    students.forEach((s) => {
      const st = studentStatus[s.id];
      if (st === "present") present += 1;
      else if (st === "absent") absent += 1;
      else if (st === "late") late += 1;
    });
    const presentRate =
      total > 0 ? `${Math.round(((present + late) / total) * 100)}%` : "0%";
    const absentRate =
      total > 0 ? `${Math.round((absent / total) * 100)}%` : "0%";
    return { total, present, presentRate, absent, absentRate, late };
  }, [students, studentStatus]);

  const activeOffering = useMemo(
    () => offerings.find((o) => String(o._id) === String(activeOfferingId)) || null,
    [offerings, activeOfferingId]
  );

  if (error) {
    return (
      <div className="p-8 text-danger font-heading font-bold text-xl flex items-center justify-center h-full">
        {error}
      </div>
    );
  }

  if (loading && !attendance) {
    return (
      <div className="p-8 text-white font-heading font-bold text-xl flex items-center justify-center h-full">
        Loading attendance data...
      </div>
    );
  }

  const handleOfferingChange = (e) => {
    const nextId = e.target.value;
    setSelectedOfferingId(nextId);
    setActiveTab("unmarked");
    setFeedback(null);
    dispatch(fetchAttendanceRecords(nextId));
  };

  const handleSelectAll = (e) => {
    if (e.target.checked) {
      setSelectedStudents(visibleStudents.map((s) => s.id));
    } else {
      setSelectedStudents([]);
    }
  };

  const handleSelect = (id) => {
    setSelectedStudents((prev) =>
      prev.includes(id)
        ? prev.filter((studentId) => studentId !== id)
        : [...prev, id]
    );
  };

  const handleMarkSingle = (studentId, status) => {
    setStudentStatus((prev) => ({ ...prev, [studentId]: status }));
    setSelectedStudents((prev) => prev.filter((id) => id !== studentId));
    setFeedback(null);
  };

  const handleUndoMark = (studentId) => {
    setStudentStatus((prev) => {
      const next = { ...prev };
      delete next[studentId];
      return next;
    });
    setSelectedStudents((prev) => prev.filter((id) => id !== studentId));
    setFeedback(null);
  };

  const handleBulkMark = (status) => {
    if (selectedStudents.length === 0) return;
    setStudentStatus((prev) => {
      const updated = { ...prev };
      selectedStudents.forEach((id) => {
        updated[id] = status;
      });
      return updated;
    });
    setSelectedStudents([]);
    setFeedback(null);
  };

  const handleSaveAttendance = async () => {
    if (!activeOfferingId) {
      setFeedback({
        type: "error",
        message: "Please select a course offering first.",
      });
      return;
    }

    const records = Object.entries(studentStatus)
      .filter(([, status]) => ["present", "absent", "late"].includes(status))
      .map(([studentId, status]) => ({
        studentId: String(studentId),
        status,
      }));

    if (records.length === 0) {
      setFeedback({
        type: "error",
        message: "Mark at least one student (Present, Late, or Absent) before saving.",
      });
      return;
    }

    setSaving(true);
    setFeedback(null);
    const result = await markAttendance(activeOfferingId, {
      date: selectedDate,
      records,
    });
    setSaving(false);

    if (result?.success) {
      setFeedback({
        type: "success",
        message: `Attendance saved for ${selectedDate} (${records.length} of ${students.length} students marked).`,
      });
      setSelectedStudents([]);
      dispatch(fetchAttendanceRecords(activeOfferingId));
    } else {
      setFeedback({
        type: "error",
        message: result?.error || "Failed to save attendance. Please try again.",
      });
    }
  };

  const handleExportCsv = () => {
    const header = "Name,Roll ID,Semester,Attendance %,Session Status";
    const rows = students.map(
      (s) =>
        `"${s.name}","${s.roll}","${s.semester}","${s.attendance}","${studentStatus[s.id] || "unmarked"}"`
    );
    const csv = [header, ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `attendance-${activeOffering?.courseId?.code || "course"}-${selectedDate}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const courseCodeLabel = activeOffering?.courseId?.code || "Selected Course";

  return (
    <div className="flex flex-col gap-6 w-full max-w-7xl mx-auto text-text-primary relative pb-20">
      {/* Header & Controls */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
        <div className="flex flex-col">
          <h1 className="font-heading font-bold text-[32px] m-0 text-white leading-tight">
            Attendance Management
          </h1>
          <p className="font-heading text-sm text-text-secondary mt-1">
            Mark each student to check them off the active roster, or switch to Marked to review and edit.
          </p>
        </div>

        <div className="flex flex-wrap flex-row items-end gap-4">
          <div className="flex flex-col gap-1">
            <span className="text-[10px] text-text-secondary font-bold uppercase tracking-wider">
              Academic Course
            </span>
            <select
              value={activeOfferingId}
              onChange={handleOfferingChange}
              className="w-60 px-3 py-2 bg-[#121620] border border-border rounded text-sm text-white outline-none focus:border-primary cursor-pointer"
            >
              {offerings.length === 0 ? (
                <option value="">No courses assigned</option>
              ) : (
                offerings.map((o) => (
                  <option key={o._id} value={o._id}>
                    {o.courseId?.code || "COURSE"}: {o.courseId?.name || "Untitled"}
                  </option>
                ))
              )}
            </select>
          </div>

          <div className="flex flex-col gap-1">
            <span className="text-[10px] text-text-secondary font-bold uppercase tracking-wider">
              Session Date
            </span>
            <div className="relative flex items-center">
              <Calendar
                size={14}
                className="absolute left-3 text-text-secondary pointer-events-none"
              />
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => {
                  setSelectedDate(e.target.value);
                  setActiveTab("unmarked");
                  setFeedback(null);
                }}
                className="w-44 pl-9 pr-3 py-2 bg-[#121620] border border-border rounded text-sm text-white outline-none focus:border-primary cursor-pointer"
              />
            </div>
          </div>

          <button
            type="button"
            onClick={handleExportCsv}
            className="flex items-center gap-2 px-4 py-2 bg-[#064E3B] text-primary border border-primary rounded text-sm font-bold font-heading cursor-pointer hover:bg-primary hover:text-bg-page transition-colors h-[38px]"
          >
            <Download size={16} /> Export CSV
          </button>
        </div>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`px-4 py-3 rounded-lg border text-sm font-medium ${
            feedback.type === "success"
              ? "bg-[rgba(52,211,153,0.12)] border-primary text-primary"
              : "bg-[rgba(248,113,113,0.12)] border-danger text-danger"
          }`}
        >
          {feedback.message}
        </div>
      )}

      {/* Summary Cards (Computed Across ALL Enrolled Students) */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-bg-light rounded-xl p-5 border border-border flex flex-col justify-between">
          <div className="flex justify-between items-start mb-2">
            <span className="text-xs text-text-secondary font-bold uppercase tracking-wider">
              Total Students
            </span>
            <UsersIcon size={16} className="text-text-secondary" />
          </div>
          <div>
            <span className="text-3xl font-bold text-white block">
              {liveMetrics.total}
            </span>
            <span className="text-[11px] text-text-secondary">
              Registered in {courseCodeLabel}
            </span>
          </div>
        </div>

        <div className="bg-bg-light rounded-xl p-5 border border-primary flex flex-col justify-between">
          <div className="flex justify-between items-start mb-2">
            <span className="text-xs text-white font-bold uppercase tracking-wider">
              Present Today
            </span>
            <CheckCircle2 size={16} className="text-primary" />
          </div>
          <div>
            <span className="text-3xl font-bold text-white block">
              {liveMetrics.present}
            </span>
            <span className="text-[11px] text-primary">
              {liveMetrics.presentRate} attendance rate
            </span>
          </div>
        </div>

        <div className="bg-bg-light rounded-xl p-5 border border-border flex flex-col justify-between">
          <div className="flex justify-between items-start mb-2">
            <span className="text-xs text-text-secondary font-bold uppercase tracking-wider">
              Absent
            </span>
            <XCircle size={16} className="text-danger" />
          </div>
          <div>
            <span className="text-3xl font-bold text-white block">
              {String(liveMetrics.absent).padStart(2, "0")}
            </span>
            <span className="text-[11px] text-danger">
              {liveMetrics.absentRate} unexcused
            </span>
          </div>
        </div>

        <div className="bg-bg-light rounded-xl p-5 border border-border flex flex-col justify-between">
          <div className="flex justify-between items-start mb-2">
            <span className="text-xs text-text-secondary font-bold uppercase tracking-wider">
              Late
            </span>
            <Clock size={16} className="text-primary" />
          </div>
          <div>
            <span className="text-3xl font-bold text-white block">
              {String(liveMetrics.late).padStart(2, "0")}
            </span>
            <span className="text-[11px] text-text-secondary">
              Tardy / Partial Attendance
            </span>
          </div>
        </div>
      </div>

      {/* Table Section */}
      <div className="bg-bg-light border border-border rounded-xl overflow-hidden flex flex-col">
        {/* Tabs + Toolbar */}
        <div className="flex flex-wrap flex-row items-center justify-between gap-4 p-4 border-b border-border bg-[rgba(255,255,255,0.02)]">
          <div className="flex flex-wrap items-center gap-4">
            {/* Unmarked / Marked Tabs */}
            <div className="flex items-center gap-1.5 bg-[#121620] p-1 rounded-lg border border-border">
              <button
                type="button"
                onClick={() => {
                  setActiveTab("unmarked");
                  setSelectedStudents([]);
                }}
                className={`px-3 py-1.5 rounded text-xs font-bold border-none cursor-pointer transition-colors ${
                  activeTab === "unmarked"
                    ? "bg-primary text-bg-page"
                    : "bg-transparent text-text-secondary hover:text-white"
                }`}
              >
                Unmarked ({unmarkedStudents.length})
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveTab("marked");
                  setSelectedStudents([]);
                }}
                className={`px-3 py-1.5 rounded text-xs font-bold border-none cursor-pointer transition-colors ${
                  activeTab === "marked"
                    ? "bg-primary text-bg-page"
                    : "bg-transparent text-text-secondary hover:text-white"
                }`}
              >
                Marked ({markedStudents.length})
              </button>
            </div>

            <label className="flex items-center gap-2 cursor-pointer text-sm text-text-secondary font-bold">
              <input
                type="checkbox"
                className="w-4 h-4 rounded border-border bg-transparent cursor-pointer accent-primary"
                onChange={handleSelectAll}
                checked={
                  visibleStudents.length > 0 &&
                  selectedStudents.length === visibleStudents.length
                }
              />
              Select All
            </label>

            <div className="flex items-center gap-2 border-l border-border pl-4">
              <span className="text-xs text-text-secondary font-bold uppercase tracking-wider">
                Bulk Mark:
              </span>
              <button
                type="button"
                disabled={selectedStudents.length === 0}
                onClick={() => handleBulkMark("present")}
                className="px-3 py-1 bg-transparent border border-primary text-primary rounded text-xs font-bold cursor-pointer hover:bg-primary hover:text-bg-page disabled:opacity-40 transition-colors"
              >
                Present
              </button>
              <button
                type="button"
                disabled={selectedStudents.length === 0}
                onClick={() => handleBulkMark("late")}
                className="px-3 py-1 bg-transparent border border-yellow-400 text-yellow-400 rounded text-xs font-bold cursor-pointer hover:bg-yellow-400 hover:text-bg-page disabled:opacity-40 transition-colors"
              >
                Late
              </button>
              <button
                type="button"
                disabled={selectedStudents.length === 0}
                onClick={() => handleBulkMark("absent")}
                className="px-3 py-1 bg-transparent border border-danger text-danger rounded text-xs font-bold cursor-pointer hover:bg-danger hover:text-white disabled:opacity-40 transition-colors"
              >
                Absent
              </button>
            </div>
          </div>

          <div className="relative">
            <Search
              size={14}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter student..."
              className="w-48 h-8 pl-9 pr-3 bg-[#121620] border border-border rounded text-sm text-white placeholder-text-secondary outline-none focus:border-primary transition-colors"
            />
          </div>
        </div>

        {/* Table Header */}
        <div className="grid grid-cols-12 gap-4 p-4 border-b border-border text-[11px] text-text-secondary font-bold uppercase tracking-wider items-center">
          <div className="col-span-1">#</div>
          <div className="col-span-3">Student Name</div>
          <div className="col-span-2">Roll ID</div>
          <div className="col-span-2">Semester</div>
          <div className="col-span-2 text-center">Total Attendance</div>
          <div className="col-span-2 text-center">
            {activeTab === "unmarked" ? "Mark Status" : "Status / Undo"}
          </div>
        </div>

        {/* Table Body */}
        <div className="flex flex-col">
          {students.length === 0 ? (
            <div className="p-8 text-center text-sm text-text-secondary">
              No enrolled students found for this course offering.
            </div>
          ) : visibleStudents.length === 0 ? (
            <div className="p-10 text-center flex flex-col items-center gap-3">
              {activeTab === "unmarked" && unmarkedStudents.length === 0 ? (
                <>
                  <CheckCircle2 size={32} className="text-primary" />
                  <p className="text-base font-semibold text-white m-0">
                    All students have been marked for this session.
                  </p>
                  <p className="text-xs text-text-secondary m-0">
                    Click &quot;Save Attendance&quot; below to persist to MongoDB, or switch to{" "}
                    <button
                      type="button"
                      onClick={() => setActiveTab("marked")}
                      className="bg-transparent border-none text-primary font-bold cursor-pointer underline p-0"
                    >
                      Marked ({markedStudents.length})
                    </button>{" "}
                    to review or edit any status.
                  </p>
                </>
              ) : activeTab === "marked" && markedStudents.length === 0 ? (
                <p className="text-sm text-text-secondary m-0">
                  No students have been marked yet for {selectedDate}. Switch to{" "}
                  <button
                    type="button"
                    onClick={() => setActiveTab("unmarked")}
                    className="bg-transparent border-none text-primary font-bold cursor-pointer underline p-0"
                  >
                    Unmarked ({unmarkedStudents.length})
                  </button>{" "}
                  to start taking roll call.
                </p>
              ) : (
                <p className="text-sm text-text-secondary m-0">
                  No students match your search filter.
                </p>
              )}
            </div>
          ) : (
            visibleStudents.map((student) => {
              const currentStatus = studentStatus[student.id];
              return (
                <div
                  key={student.id}
                  className="grid grid-cols-12 gap-4 p-4 border-b border-[rgba(255,255,255,0.05)] items-center hover:bg-[rgba(255,255,255,0.02)] transition-colors"
                >
                  <div className="col-span-1">
                    <input
                      type="checkbox"
                      className="w-4 h-4 rounded border-border bg-transparent cursor-pointer accent-primary"
                      checked={selectedStudents.includes(student.id)}
                      onChange={() => handleSelect(student.id)}
                    />
                  </div>
                  <div className="col-span-3 flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center text-white font-bold text-xs">
                      {student.avatar}
                    </div>
                    <span className="text-white text-sm font-semibold">
                      {student.name}
                    </span>
                  </div>
                  <div className="col-span-2 text-text-secondary text-sm">
                    {student.roll}
                  </div>
                  <div className="col-span-2 text-text-secondary text-sm">
                    {student.semester}
                  </div>
                  <div className="col-span-2 text-center">
                    <span
                      className={`text-sm font-bold ${
                        (student.attendancePct ?? 100) >= 85
                          ? "text-primary"
                          : "text-danger"
                      }`}
                    >
                      {student.attendance}
                    </span>
                  </div>
                  <div className="col-span-2 flex justify-center items-center gap-1.5">
                    <button
                      type="button"
                      title="Mark Present"
                      onClick={() => handleMarkSingle(student.id, "present")}
                      className={`w-7 h-7 rounded-full flex items-center justify-center cursor-pointer transition-colors ${
                        currentStatus === "present"
                          ? "bg-primary text-bg-page border-none"
                          : "bg-transparent text-text-secondary border border-border hover:border-primary hover:text-primary"
                      }`}
                    >
                      <Check
                        size={13}
                        strokeWidth={currentStatus === "present" ? 4 : 2}
                      />
                    </button>
                    <button
                      type="button"
                      title="Mark Late"
                      onClick={() => handleMarkSingle(student.id, "late")}
                      className={`w-7 h-7 rounded-full flex items-center justify-center cursor-pointer transition-colors ${
                        currentStatus === "late"
                          ? "bg-yellow-400 text-bg-page border-none"
                          : "bg-transparent text-text-secondary border border-border hover:border-yellow-400 hover:text-yellow-400"
                      }`}
                    >
                      <Clock size={13} />
                    </button>
                    <button
                      type="button"
                      title="Mark Absent"
                      onClick={() => handleMarkSingle(student.id, "absent")}
                      className={`w-7 h-7 rounded-full flex items-center justify-center cursor-pointer transition-colors ${
                        currentStatus === "absent"
                          ? "bg-danger text-white border-none"
                          : "bg-transparent text-text-secondary border border-border hover:border-danger hover:text-danger"
                      }`}
                    >
                      <X
                        size={13}
                        strokeWidth={currentStatus === "absent" ? 4 : 2}
                      />
                    </button>
                    {activeTab === "marked" && (
                      <button
                        type="button"
                        title="Undo / Move back to Unmarked"
                        onClick={() => handleUndoMark(student.id)}
                        className="w-7 h-7 rounded-full flex items-center justify-center cursor-pointer bg-transparent text-text-secondary border border-border hover:text-white hover:border-white transition-colors ml-1"
                      >
                        <RotateCcw size={12} />
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer with Save Button */}
        <div className="flex flex-wrap justify-between items-center gap-3 p-4 text-xs text-text-secondary font-mono">
          <span>
            {activeTab === "unmarked"
              ? `${unmarkedStudents.length} unmarked remaining • ${markedStudents.length} of ${liveMetrics.total} marked`
              : `Showing ${visibleStudents.length} of ${markedStudents.length} marked students (${liveMetrics.total} total)`}
          </span>
          <button
            type="button"
            disabled={saving || markedStudents.length === 0}
            onClick={handleSaveAttendance}
            className="flex items-center gap-2 px-5 py-2.5 bg-primary text-bg-page rounded-lg text-sm font-bold font-heading cursor-pointer border-none shadow-[0_4px_20px_rgba(52,211,153,0.3)] hover:opacity-90 disabled:opacity-50 transition-opacity"
          >
            <Save size={16} />
            {saving
              ? "Saving..."
              : `Save Attendance (${markedStudents.length})`}
          </button>
        </div>
      </div>
    </div>
  );
};

// Helper for users icon
const UsersIcon = ({ size, className }) => (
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
    className={className}
  >
    <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"></path>
    <circle cx="9" cy="7" r="4"></circle>
    <path d="M22 21v-2a4 4 0 0 0-3-3.87"></path>
    <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
  </svg>
);

export default AttendanceManagement;
