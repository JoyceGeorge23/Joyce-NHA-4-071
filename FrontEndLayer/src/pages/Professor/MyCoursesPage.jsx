import React, { useEffect, useState, useMemo } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { fetchProfessorCourses, createProfessorCourse } from "../../store/professor/professorThunks";
import { getSemestersList } from "../../services/professorService";
import {
  Users, Clock, Filter, Plus, User, FileText, BellRing, BarChart2,
  PlusCircle, X, CheckCircle, AlertCircle, MapPin, BookOpen,
} from "lucide-react";

const INITIAL_FORM = {
  code: "",
  name: "",
  credits: "3",
  semesterId: "",
  schedule: "Mon/Wed 10:00-11:30",
  classroom: "Room 201",
  capacity: "30",
};

const MyCoursesPage = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { courses, loading, error } = useSelector((state) => state.professor);

  const [showFilters, setShowFilters] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [semesterFilter, setSemesterFilter] = useState("all");

  const [showModal, setShowModal] = useState(false);
  const [semesters, setSemesters] = useState([]);
  const [form, setForm] = useState(INITIAL_FORM);
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    dispatch(fetchProfessorCourses());
    getSemestersList().then((res) => {
      if (res.success && Array.isArray(res.data)) {
        setSemesters(res.data);
        const preferred =
          res.data.find((s) => s.registrationStatus === "open") ||
          res.data.find((s) => s.registrationStatus === "ongoing") ||
          res.data[0];
        if (preferred?._id) {
          setForm((prev) => ({ ...prev, semesterId: prev.semesterId || preferred._id }));
        }
      }
    });
  }, [dispatch]);

  const showToast = (type, message) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 4000);
  };

  const openModal = () => {
    setFormError("");
    if (!form.semesterId && semesters.length > 0) {
      const preferred =
        semesters.find((s) => s.registrationStatus === "open") ||
        semesters.find((s) => s.registrationStatus === "ongoing") ||
        semesters[0];
      setForm((prev) => ({ ...prev, semesterId: preferred?._id || "" }));
    }
    setShowModal(true);
  };

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    setFormError("");

    if (!form.code.trim() || !form.name.trim() || !form.semesterId || !form.schedule.trim()) {
      setFormError("Please fill in course code, title, semester, and schedule.");
      return;
    }

    setSubmitting(true);
    const resultAction = await dispatch(
      createProfessorCourse({
        code: form.code.trim().toUpperCase(),
        name: form.name.trim(),
        credits: Number(form.credits) || 3,
        semesterId: form.semesterId,
        schedule: form.schedule.trim(),
        classroom: form.classroom.trim() || "Room 101",
        capacity: Number(form.capacity) || 30,
      })
    );
    setSubmitting(false);

    if (createProfessorCourse.fulfilled.match(resultAction)) {
      const created = resultAction.payload;
      setShowModal(false);
      setForm((prev) => ({
        ...INITIAL_FORM,
        semesterId: prev.semesterId,
      }));
      showToast(
        "success",
        `Course ${created?.courseId?.code || form.code.toUpperCase()} created and published to students!`
      );
      dispatch(fetchProfessorCourses());
    } else {
      setFormError(resultAction.payload || "Failed to create course.");
    }
  };

  const courseList = Array.isArray(courses) ? courses : [];

  const filteredCourses = useMemo(() => {
    return courseList.filter((item) => {
      const code = (item.courseId?.code || "").toLowerCase();
      const name = (item.courseId?.name || "").toLowerCase();
      const semId = item.semesterId?._id || item.semesterId || "";
      const matchesSearch =
        !searchQuery.trim() ||
        code.includes(searchQuery.toLowerCase()) ||
        name.includes(searchQuery.toLowerCase());
      const matchesSem = semesterFilter === "all" || semId === semesterFilter;
      return matchesSearch && matchesSem;
    });
  }, [courseList, searchQuery, semesterFilter]);

  const activeSemesterName = useMemo(() => {
    const openOrOngoing =
      semesters.find((s) => s.registrationStatus === "open") ||
      semesters.find((s) => s.registrationStatus === "ongoing");
    return openOrOngoing?.name || "Current Term";
  }, [semesters]);

  const totalEnrolled = courseList.reduce((sum, c) => sum + (c.enrolledCount || 0), 0);
  const totalAssignments = courseList.reduce((sum, c) => sum + (c.assignmentsCount || 0), 0);
  const totalPendingGrades = courseList.reduce((sum, c) => sum + (c.pendingGradesCount || 0), 0);
  const totalCredits = courseList.reduce((sum, c) => sum + (c.courseId?.credits || 3), 0);

  if (loading && !courses) {
    return (
      <div className="p-8 text-white font-heading font-bold text-xl flex items-center justify-center h-full">
        Loading courses data...
      </div>
    );
  }

  const featuredCourse = filteredCourses[0] || null;
  const regularCourses = filteredCourses.slice(1);

  return (
    <div className="flex flex-col gap-6 w-full max-w-7xl mx-auto text-text-primary">
      {/* Toast Notification */}
      {toast && (
        <div
          className={`flex items-center justify-between gap-3 px-4 py-3 rounded-lg border text-sm font-heading ${
            toast.type === "success"
              ? "bg-[rgba(52,211,153,0.12)] border-primary text-primary"
              : "bg-[rgba(248,113,113,0.12)] border-danger text-danger"
          }`}
        >
          <div className="flex items-center gap-2">
            {toast.type === "success" ? <CheckCircle size={18} /> : <AlertCircle size={18} />}
            <span>{toast.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="bg-transparent border-none text-current cursor-pointer p-0"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* Header section */}
      <div className="flex flex-col sm:flex-row justify-between items-start gap-4">
        <div className="flex flex-col">
          <h1 className="font-heading font-bold text-[32px] m-0 text-white leading-tight">
            Teaching Overview
          </h1>
          <p className="font-heading text-sm text-text-secondary mt-1">
            Managing {courseList.length} active course offering{courseList.length === 1 ? "" : "s"} ({activeSemesterName})
          </p>
        </div>
        <div className="flex flex-row gap-3">
          <button
            type="button"
            onClick={() => setShowFilters((prev) => !prev)}
            className={`flex items-center gap-2 px-4 py-2 border rounded text-sm font-heading cursor-pointer transition-colors ${
              showFilters
                ? "bg-[rgba(255,255,255,0.08)] border-primary text-primary"
                : "bg-transparent border-border hover:bg-[rgba(255,255,255,0.05)] text-white"
            }`}
          >
            <Filter size={16} /> Filter
          </button>
          <button
            type="button"
            onClick={openModal}
            className="flex items-center gap-2 px-4 py-2 bg-primary text-bg-page font-bold border-none rounded text-sm font-heading hover:opacity-90 cursor-pointer transition-opacity"
          >
            <Plus size={16} /> New Course
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-[rgba(248,113,113,0.12)] border border-danger rounded-lg text-danger font-heading text-sm">
          {error}
        </div>
      )}

      {/* Filter bar */}
      {showFilters && (
        <div className="flex flex-wrap gap-3 items-center bg-bg-light border border-border rounded-xl p-4">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by course code or title..."
            className="flex-1 min-w-[200px] px-3 py-2 bg-[#121620] border border-border rounded-lg text-sm text-white outline-none focus:border-primary"
          />
          <select
            value={semesterFilter}
            onChange={(e) => setSemesterFilter(e.target.value)}
            className="px-3 py-2 bg-[#121620] border border-border rounded-lg text-sm text-white outline-none focus:border-primary cursor-pointer"
          >
            <option value="all">All Semesters</option>
            {semesters.map((s) => (
              <option key={s._id} value={s._id}>
                {s.name} ({s.code})
              </option>
            ))}
          </select>
          {(searchQuery || semesterFilter !== "all") && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setSemesterFilter("all");
              }}
              className="px-3 py-2 bg-transparent border border-border rounded-lg text-xs text-text-secondary hover:text-white cursor-pointer"
            >
              Reset
            </button>
          )}
        </div>
      )}

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Featured Course */}
        {featuredCourse && (
          <div className="col-span-1 lg:col-span-2 bg-bg-light rounded-xl border border-primary relative overflow-hidden flex flex-col justify-between p-6">
            <div className="flex justify-between items-start mb-4 gap-3">
              <div className="flex items-center gap-2 flex-wrap">
                <div className="px-2.5 py-1 bg-[rgba(52,211,153,0.12)] text-primary rounded text-xs font-mono font-bold">
                  {featuredCourse.courseId?.code || "COURSE"}
                </div>
                {featuredCourse.semesterId?.name && (
                  <span className="px-2.5 py-1 bg-[#121620] text-text-secondary rounded text-xs font-heading">
                    {featuredCourse.semesterId.name}
                  </span>
                )}
                {featuredCourse.courseId?.credits && (
                  <span className="px-2 py-1 bg-[#121620] text-text-secondary rounded text-xs font-mono">
                    {featuredCourse.courseId.credits} cr
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2 text-xs text-text-secondary">
                {featuredCourse.schedule && (
                  <span className="flex items-center gap-1">
                    <Clock size={14} /> {featuredCourse.schedule}
                  </span>
                )}
                {featuredCourse.classroom && (
                  <span className="flex items-center gap-1">
                    <MapPin size={14} /> {featuredCourse.classroom}
                  </span>
                )}
              </div>
            </div>

            <h2 className="font-heading font-bold text-2xl text-white m-0 mb-6">
              {featuredCourse.courseId?.name || "Untitled Course"}
            </h2>

            <div className="grid grid-cols-3 gap-4 mb-6">
              <div className="bg-[#121620] rounded-lg p-4 flex flex-col gap-1">
                <span className="text-[10px] text-text-secondary uppercase tracking-wider font-bold">
                  Enrolled / Seats
                </span>
                <span className="text-2xl font-bold text-white">
                  {featuredCourse.enrolledCount ?? 0} / {featuredCourse.capacity ?? 30}
                </span>
              </div>
              <div className="bg-[#121620] rounded-lg p-4 flex flex-col gap-1">
                <span className="text-[10px] text-text-secondary uppercase tracking-wider font-bold">
                  Avg. Grade
                </span>
                <span className="text-2xl font-bold text-primary">
                  {featuredCourse.avgGrade || "--"}
                </span>
              </div>
              <div className="bg-[#121620] rounded-lg p-4 flex flex-col gap-1">
                <span className="text-[10px] text-text-secondary uppercase tracking-wider font-bold">
                  Assignments
                </span>
                <span className="text-2xl font-bold text-white">
                  {featuredCourse.assignmentsCount ?? 0}
                </span>
              </div>
            </div>

            <div className="flex flex-col gap-2 mb-6">
              <div className="flex justify-between text-xs text-text-secondary font-bold">
                <span>Grading Progress</span>
                <span>{featuredCourse.progress ?? 0}%</span>
              </div>
              <div className="w-full bg-[#121620] h-2 rounded-full overflow-hidden">
                <div
                  className="bg-primary h-full rounded-full transition-all"
                  style={{ width: `${featuredCourse.progress ?? 0}%` }}
                />
              </div>
            </div>

            <div className="flex justify-end gap-4 mt-auto">
              <button
                type="button"
                onClick={() => navigate("/professor/attendance")}
                className="bg-transparent text-text-secondary font-bold text-sm border-none cursor-pointer hover:text-white transition-colors"
              >
                Manage Attendance
              </button>
              <button
                type="button"
                onClick={() => navigate("/professor/grades")}
                className="bg-primary text-bg-page font-bold text-sm px-6 py-2.5 rounded cursor-pointer border-none hover:opacity-90 transition-opacity"
              >
                Grade Students
              </button>
            </div>
          </div>
        )}

        {/* Regular Courses */}
        {regularCourses.map((course) => (
          <div
            key={course._id}
            className="col-span-1 bg-bg-light rounded-xl border border-border p-6 flex flex-col justify-between hover:border-primary/60 transition-colors"
          >
            <div className="flex justify-between items-start mb-4 gap-2">
              <div className="flex items-center gap-2">
                <div className="px-2 py-1 bg-border text-text-primary rounded text-xs font-mono font-bold">
                  {course.courseId?.code || "COURSE"}
                </div>
                {course.courseId?.credits && (
                  <span className="text-xs text-text-secondary font-mono">
                    {course.courseId.credits} cr
                  </span>
                )}
              </div>
              {course.semesterId?.code && (
                <span className="px-2 py-0.5 bg-[#121620] text-text-secondary rounded text-[11px] font-mono">
                  {course.semesterId.code}
                </span>
              )}
            </div>

            <h3 className="font-heading font-bold text-lg text-white m-0 mb-4">
              {course.courseId?.name || "Untitled Course"}
            </h3>

            <div className="flex flex-col gap-2.5 mb-6 flex-1">
              <div className="flex items-center gap-3 text-sm text-text-secondary">
                <Users size={15} />
                <span>
                  {course.enrolledCount ?? 0} / {course.capacity ?? 30} Enrolled
                </span>
              </div>
              {course.schedule && (
                <div className="flex items-center gap-3 text-sm text-text-secondary">
                  <Clock size={15} /> <span>{course.schedule}</span>
                </div>
              )}
              {course.classroom && (
                <div className="flex items-center gap-3 text-sm text-text-secondary">
                  <MapPin size={15} /> <span>{course.classroom}</span>
                </div>
              )}
            </div>

            <div className="flex flex-col gap-2 mb-5">
              <div className="flex justify-between text-[10px] text-text-secondary font-bold uppercase">
                <span>Grading Progress</span>
                <span>{course.progress ?? 0}%</span>
              </div>
              <div className="w-full bg-[#121620] h-1.5 rounded-full overflow-hidden">
                <div
                  className="bg-primary h-full rounded-full transition-all"
                  style={{ width: `${course.progress ?? 0}%` }}
                />
              </div>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => navigate("/professor/assignments")}
                className="flex-1 bg-transparent border border-border text-text-secondary hover:text-white hover:border-text-secondary font-bold text-xs py-2 rounded cursor-pointer transition-colors"
              >
                Assignments ({course.assignmentsCount ?? 0})
              </button>
              <button
                type="button"
                onClick={() => navigate("/professor/grades")}
                className="flex-1 bg-transparent border border-primary/50 text-primary hover:bg-primary/10 font-bold text-xs py-2 rounded cursor-pointer transition-colors"
              >
                Grades
              </button>
            </div>
          </div>
        ))}

        {/* Add New Course Dashed Card */}
        <div
          onClick={openModal}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => e.key === "Enter" && openModal()}
          className="col-span-1 border border-dashed border-border hover:border-primary rounded-xl p-6 flex flex-col items-center justify-center text-center hover:bg-[rgba(255,255,255,0.02)] cursor-pointer transition-colors min-h-[260px]"
        >
          <div className="w-12 h-12 rounded-full bg-[#121620] flex items-center justify-center text-primary mb-4">
            <PlusCircle size={24} />
          </div>
          <h3 className="font-heading font-bold text-lg text-white m-0 mb-2">
            Create New Course
          </h3>
          <p className="text-xs text-text-secondary m-0 leading-relaxed max-w-[220px]">
            Add a new course offering with schedule and capacity. It will be published immediately for student enrollment.
          </p>
        </div>
      </div>

      {/* Bottom Summary Cards (Live DB Metrics) */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mt-2">
        <div className="bg-bg-light rounded-xl p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded bg-[rgba(255,255,255,0.05)] flex items-center justify-center text-primary">
            <User size={24} />
          </div>
          <div className="flex flex-col">
            <span className="text-[10px] text-text-secondary font-bold tracking-wider uppercase mb-1">
              Total Enrolled
            </span>
            <span className="text-xl font-bold text-white">{totalEnrolled}</span>
          </div>
        </div>

        <div className="bg-bg-light rounded-xl p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded bg-[rgba(52,211,153,0.1)] flex items-center justify-center text-primary">
            <BookOpen size={24} />
          </div>
          <div className="flex flex-col">
            <span className="text-[10px] text-text-secondary font-bold tracking-wider uppercase mb-1">
              Active Offerings
            </span>
            <span className="text-xl font-bold text-white">{courseList.length}</span>
          </div>
        </div>

        <div className="bg-bg-light rounded-xl p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded bg-[rgba(248,113,113,0.1)] flex items-center justify-center text-danger">
            <BellRing size={24} />
          </div>
          <div className="flex flex-col">
            <span className="text-[10px] text-text-secondary font-bold tracking-wider uppercase mb-1">
              Pending Grades
            </span>
            <span className="text-xl font-bold text-white">{totalPendingGrades}</span>
          </div>
        </div>

        <div className="bg-bg-light rounded-xl p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded bg-[rgba(255,255,255,0.05)] flex items-center justify-center text-primary">
            <BarChart2 size={24} />
          </div>
          <div className="flex flex-col">
            <span className="text-[10px] text-text-secondary font-bold tracking-wider uppercase mb-1">
              Assignments / Credits
            </span>
            <span className="text-xl font-bold text-white">
              {totalAssignments} / {totalCredits} cr
            </span>
          </div>
        </div>
      </div>

      {/* Create New Course Modal */}
      {showModal && (
        <div
          className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4"
          onClick={() => !submitting && setShowModal(false)}
        >
          <div
            className="bg-bg-light border border-border rounded-xl w-full max-w-lg p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-5">
              <div>
                <h2 className="font-heading font-bold text-xl text-white m-0">
                  Create New Course
                </h2>
                <p className="font-heading text-xs text-text-secondary m-0 mt-1">
                  Adds a new course offering to MongoDB and makes it available to students.
                </p>
              </div>
              <button
                type="button"
                onClick={() => !submitting && setShowModal(false)}
                className="bg-transparent border-none text-text-secondary hover:text-white cursor-pointer p-1"
              >
                <X size={20} />
              </button>
            </div>

            {formError && (
              <div className="mb-4 p-3 rounded-lg bg-[rgba(248,113,113,0.12)] border border-danger text-danger text-xs font-heading">
                {formError}
              </div>
            )}

            <form onSubmit={handleCreateSubmit} className="flex flex-col gap-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-heading font-semibold text-text-secondary uppercase tracking-wider">
                    Course Code *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.code}
                    onChange={(e) => setForm({ ...form, code: e.target.value })}
                    placeholder="e.g. AI305"
                    className="px-3 py-2.5 bg-[#121620] border border-border rounded-lg text-sm text-white outline-none focus:border-primary"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-heading font-semibold text-text-secondary uppercase tracking-wider">
                    Credit Hours *
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={6}
                    required
                    value={form.credits}
                    onChange={(e) => setForm({ ...form, credits: e.target.value })}
                    className="px-3 py-2.5 bg-[#121620] border border-border rounded-lg text-sm text-white outline-none focus:border-primary"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-heading font-semibold text-text-secondary uppercase tracking-wider">
                  Course Title *
                </label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. Applied Machine Learning"
                  className="px-3 py-2.5 bg-[#121620] border border-border rounded-lg text-sm text-white outline-none focus:border-primary"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-heading font-semibold text-text-secondary uppercase tracking-wider">
                    Semester *
                  </label>
                  <select
                    required
                    value={form.semesterId}
                    onChange={(e) => setForm({ ...form, semesterId: e.target.value })}
                    className="px-3 py-2.5 bg-[#121620] border border-border rounded-lg text-sm text-white outline-none focus:border-primary cursor-pointer"
                  >
                    <option value="">Select semester...</option>
                    {semesters.map((s) => (
                      <option key={s._id} value={s._id}>
                        {s.name} ({s.code})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-heading font-semibold text-text-secondary uppercase tracking-wider">
                    Max Seats *
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={500}
                    required
                    value={form.capacity}
                    onChange={(e) => setForm({ ...form, capacity: e.target.value })}
                    className="px-3 py-2.5 bg-[#121620] border border-border rounded-lg text-sm text-white outline-none focus:border-primary"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-heading font-semibold text-text-secondary uppercase tracking-wider">
                    Schedule Slot *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.schedule}
                    onChange={(e) => setForm({ ...form, schedule: e.target.value })}
                    placeholder="e.g. Mon/Wed 10:00-11:30"
                    className="px-3 py-2.5 bg-[#121620] border border-border rounded-lg text-sm text-white outline-none focus:border-primary"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-heading font-semibold text-text-secondary uppercase tracking-wider">
                    Classroom
                  </label>
                  <input
                    type="text"
                    value={form.classroom}
                    onChange={(e) => setForm({ ...form, classroom: e.target.value })}
                    placeholder="e.g. Room 204"
                    className="px-3 py-2.5 bg-[#121620] border border-border rounded-lg text-sm text-white outline-none focus:border-primary"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 mt-2 pt-4 border-t border-border">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 bg-transparent border border-border rounded-lg text-sm font-heading text-text-secondary hover:text-white cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex items-center gap-2 px-5 py-2 bg-primary text-bg-page font-bold border-none rounded-lg text-sm font-heading hover:opacity-90 cursor-pointer disabled:opacity-50"
                >
                  <Plus size={16} />
                  {submitting ? "Creating..." : "Create Course"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default MyCoursesPage;
