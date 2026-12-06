import { useEffect, useMemo, useRef, useState } from "react";
import { useAdvisor } from "../../hooks/useAdvisor";
import PageHeader from "../../shared/components/PageHeader";
import LoadingSkeleton from "../../shared/components/LoadingSkeleton";
import { Plus, X, Check, Ban, CalendarCheck, Reply, UserCheck } from "lucide-react";

const statusStyle = (status) => {
  switch (status) {
    case "completed":
      return "bg-emerald-50 text-emerald-700 border border-emerald-200";
    case "scheduled":
      return "bg-blue-50 text-blue-700 border border-blue-200";
    case "cancelled":
      return "bg-red-50 text-red-700 border border-red-200";
    default:
      return "bg-amber-50 text-amber-700 border border-amber-200";
  }
};

const AdvisingSessionsPage = () => {
  const {
    sessions,
    assignedStudents,
    semesters,
    loading,
    loadSessions,
    loadStudents,
    loadSemesters,
    createSession,
    updateSession,
  } = useAdvisor();

  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({ studentId: "", semesterId: "", notes: "" });
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [replyContext, setReplyContext] = useState(null);

  const formRef = useRef(null);
  const notesRef = useRef(null);

  useEffect(() => {
    loadSessions();
    loadStudents();
    loadSemesters();
  }, [loadSessions, loadStudents, loadSemesters]);

  const students = useMemo(
    () => (Array.isArray(assignedStudents) ? assignedStudents : assignedStudents?.students || []),
    [assignedStudents]
  );
  const semesterList = useMemo(() => (Array.isArray(semesters) ? semesters : []), [semesters]);
  const sessionList = useMemo(() => (Array.isArray(sessions) ? sessions : []), [sessions]);

  const defaultSemesterId = useMemo(() => {
    const active =
      semesterList.find((s) => ["open", "ongoing"].includes(s.registrationStatus)) ||
      semesterList[0];
    return active?._id || "";
  }, [semesterList]);

  const selectedStudent = useMemo(
    () => students.find((s) => String(s._id) === String(formData.studentId)) || null,
    [students, formData.studentId]
  );

  const openNewSessionForm = () => {
    if (showForm) {
      setShowForm(false);
      setFormError("");
      setReplyContext(null);
      return;
    }
    setFeedback(null);
    setFormError("");
    setReplyContext(null);
    setFormData((prev) => ({
      studentId: prev.studentId || "",
      semesterId: prev.semesterId || defaultSemesterId,
      notes: "",
    }));
    setShowForm(true);
  };

  const handleReplyToSession = (session) => {
    const targetStudentId =
      typeof session.studentId === "object" ? session.studentId?._id : session.studentId;
    const targetSemesterId =
      (typeof session.semesterId === "object" ? session.semesterId?._id : session.semesterId) ||
      defaultSemesterId;
    const stuName = session.studentId?.userId?.name || "Assigned Student";
    const stuUid = session.studentId?.userId?.universityId || "";

    setFeedback(null);
    setFormError("");
    setReplyContext({
      sessionId: session._id,
      studentName: stuName,
      universityId: stuUid,
      originalNotes: session.notes || "",
    });
    setFormData({
      studentId: targetStudentId ? String(targetStudentId) : "",
      semesterId: targetSemesterId ? String(targetSemesterId) : "",
      notes: session.notes ? `Re: ${session.notes}\n` : "",
    });
    setShowForm(true);

    setTimeout(() => {
      formRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
      notesRef.current?.focus();
    }, 50);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError("");

    if (!formData.studentId) {
      setFormError("Please select a student before scheduling or sending a session.");
      return;
    }
    if (!formData.semesterId) {
      setFormError("Please select a semester for this advising session.");
      return;
    }

    setSubmitting(true);
    const res = await createSession(formData);
    setSubmitting(false);

    if (!res?.error) {
      const targetName =
        selectedStudent?.userId?.name ||
        selectedStudent?.name ||
        replyContext?.studentName ||
        "selected student";
      const targetUid =
        selectedStudent?.userId?.universityId ||
        selectedStudent?.universityId ||
        replyContext?.universityId ||
        "";

      setFeedback({
        type: "success",
        text: `Advising session scheduled for ${targetName}${targetUid ? ` (${targetUid})` : ""}.`,
      });
      setFormData({ studentId: "", semesterId: defaultSemesterId, notes: "" });
      setReplyContext(null);
      setShowForm(false);
      loadSessions();
    } else {
      setFeedback({
        type: "error",
        text: res.payload || "Failed to schedule session.",
      });
    }
  };

  const handleStatusUpdate = async (e, sessionId, status) => {
    e.stopPropagation();
    const res = await updateSession(sessionId, { status });
    if (!res?.error) {
      setFeedback({ type: "success", text: `Session marked as ${status}.` });
      loadSessions();
    } else {
      setFeedback({ type: "error", text: res.payload || "Failed to update session status." });
    }
  };

  if (loading && sessionList.length === 0) {
    return (
      <div className="max-w-6xl mx-auto py-4">
        <LoadingSkeleton type="card" count={3} />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 max-w-6xl mx-auto pb-10">
      <PageHeader
        title="Advising Sessions"
        subtitle="Schedule and manage academic advising appointments with your advisees."
      >
        <button
          type="button"
          onClick={openNewSessionForm}
          className="flex items-center gap-2 px-4 py-2 bg-primary text-white font-medium text-sm rounded-lg border-none shadow-sm hover:opacity-95 cursor-pointer transition-opacity"
        >
          {showForm ? <X size={15} /> : <Plus size={15} />}
          <span>{showForm ? "Cancel" : "New Session"}</span>
        </button>
      </PageHeader>

      {feedback && (
        <div
          className={`px-4 py-3 rounded-xl text-sm font-medium border flex items-center justify-between gap-2 ${
            feedback.type === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-700"
              : "bg-red-50 border-red-200 text-red-700"
          }`}
        >
          <span>{feedback.text}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="bg-transparent border-none text-current cursor-pointer p-0.5"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {showForm && (
        <form
          ref={formRef}
          noValidate
          onSubmit={handleSubmit}
          className="bg-white border border-gray-200 shadow-sm rounded-xl p-6 space-y-4"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <h3 className="font-heading font-semibold text-base text-gray-900 m-0">
              {replyContext ? "Reply / Schedule Follow-Up Session" : "Schedule New Advising Session"}
            </h3>

            {selectedStudent && (
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-purple-50 border border-purple-200 text-xs font-semibold text-primary">
                <UserCheck size={13} />
                <span>
                  Recipient: {selectedStudent.userId?.name || selectedStudent.name} (
                  {selectedStudent.userId?.universityId || selectedStudent.universityId || "ID"})
                </span>
              </div>
            )}
          </div>

          {formError && (
            <div className="px-3.5 py-2.5 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs uppercase font-semibold text-gray-600 tracking-wider mb-1.5">
                Student <span className="text-red-500">*</span>
              </label>
              <select
                value={formData.studentId}
                onChange={(e) => {
                  setFormData({ ...formData, studentId: e.target.value });
                  if (formError) setFormError("");
                }}
                className={`w-full px-3 py-2 bg-white border rounded-lg text-gray-900 text-sm focus:outline-none focus:border-primary ${
                  formError && !formData.studentId ? "border-red-400" : "border-gray-300"
                }`}
              >
                <option value="">
                  {students.length === 0 ? "No assigned advisees found" : "Select a student..."}
                </option>
                {students.map((s) => (
                  <option key={s._id} value={s._id}>
                    {s.userId?.name || s.name || "Unknown"} —{" "}
                    {s.userId?.universityId || s.universityId || ""}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs uppercase font-semibold text-gray-600 tracking-wider mb-1.5">
                Semester <span className="text-red-500">*</span>
              </label>
              <select
                value={formData.semesterId}
                onChange={(e) => {
                  setFormData({ ...formData, semesterId: e.target.value });
                  if (formError) setFormError("");
                }}
                className={`w-full px-3 py-2 bg-white border rounded-lg text-gray-900 text-sm focus:outline-none focus:border-primary ${
                  formError && !formData.semesterId ? "border-red-400" : "border-gray-300"
                }`}
              >
                <option value="">Select a semester...</option>
                {semesterList.map((sem) => (
                  <option key={sem._id} value={sem._id}>
                    {sem.name || sem.code || "Unknown"}{" "}
                    {sem.registrationStatus ? `(${sem.registrationStatus})` : ""}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs uppercase font-semibold text-gray-600 tracking-wider mb-1.5">
              Session Notes / Reply Message
            </label>
            <textarea
              ref={notesRef}
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              className="w-full px-3 py-2 bg-white border border-gray-300 rounded-lg text-gray-900 text-sm focus:outline-none focus:border-primary h-24 resize-none"
              placeholder="Study plan review, course selection, GPA recovery plan..."
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={openNewSessionForm}
              className="px-4 py-2 bg-white border border-gray-300 text-gray-700 font-medium text-sm rounded-lg cursor-pointer hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 bg-primary hover:opacity-95 text-white font-semibold text-sm rounded-lg border-none cursor-pointer disabled:opacity-50"
            >
              {submitting ? "Scheduling..." : "Create Session"}
            </button>
          </div>
        </form>
      )}

      <div className="bg-white border border-gray-100 shadow-sm rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-100">
                <th className="py-3 px-6 font-heading font-semibold text-xs text-gray-500 uppercase tracking-wider">
                  Student
                </th>
                <th className="py-3 px-4 font-heading font-semibold text-xs text-gray-500 uppercase tracking-wider">
                  Semester
                </th>
                <th className="py-3 px-4 font-heading font-semibold text-xs text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="py-3 px-4 font-heading font-semibold text-xs text-gray-500 uppercase tracking-wider">
                  Notes
                </th>
                <th className="py-3 px-6 text-right font-heading font-semibold text-xs text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {sessionList.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-gray-500 text-sm">
                    No advising sessions found.
                  </td>
                </tr>
              ) : (
                sessionList.map((session) => {
                  const stuName =
                    session.studentId?.userId?.name || "Assigned Student";
                  const stuUid = session.studentId?.userId?.universityId || "";
                  return (
                    <tr
                      key={session._id}
                      onClick={() => handleReplyToSession(session)}
                      title="Click to reply / schedule with this student"
                      className="hover:bg-gray-50/70 transition-colors cursor-pointer"
                    >
                      <td className="py-3.5 px-6">
                        <div className="font-medium text-sm text-gray-900">{stuName}</div>
                        {stuUid && (
                          <div className="text-xs font-mono text-gray-500">{stuUid}</div>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-gray-600 text-sm">
                        {session.semesterId?.name || session.semesterId?.code || "—"}
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-medium capitalize ${statusStyle(
                            session.status
                          )}`}
                        >
                          {session.status || "pending"}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-gray-600 text-sm max-w-[260px]">
                        <span className="line-clamp-2">{session.notes || "—"}</span>
                      </td>
                      <td className="py-3.5 px-6 text-right">
                        <div className="inline-flex items-center gap-2 justify-end">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleReplyToSession(session);
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 bg-purple-50 text-primary border border-purple-200 rounded-md text-xs font-semibold cursor-pointer hover:bg-purple-100"
                          >
                            <Reply size={13} />
                            <span>Reply / Schedule</span>
                          </button>
                          {session.status === "pending" && (
                            <button
                              type="button"
                              onClick={(e) => handleStatusUpdate(e, session._id, "scheduled")}
                              className="inline-flex items-center gap-1 px-2.5 py-1 bg-blue-50 text-blue-700 border border-blue-200 rounded-md text-xs font-semibold cursor-pointer hover:bg-blue-100"
                            >
                              <CalendarCheck size={13} />
                              <span>Approve</span>
                            </button>
                          )}
                          {(session.status === "scheduled" ||
                            session.status === "pending") && (
                            <>
                              <button
                                type="button"
                                onClick={(e) => handleStatusUpdate(e, session._id, "completed")}
                                className="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-md text-xs font-semibold cursor-pointer hover:bg-emerald-100"
                              >
                                <Check size={13} />
                                <span>Complete</span>
                              </button>
                              <button
                                type="button"
                                onClick={(e) => handleStatusUpdate(e, session._id, "cancelled")}
                                className="inline-flex items-center gap-1 px-2.5 py-1 bg-red-50 text-red-700 border border-red-200 rounded-md text-xs font-semibold cursor-pointer hover:bg-red-100"
                              >
                                <Ban size={13} />
                                <span>Cancel</span>
                              </button>
                            </>
                          )}
                        </div>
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

export default AdvisingSessionsPage;
