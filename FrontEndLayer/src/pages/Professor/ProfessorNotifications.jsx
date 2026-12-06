import React, { useState, useEffect, useRef, useMemo } from "react";
import { useDispatch, useSelector } from "react-redux";
import { fetchNotifications } from "../../store/professor/professorThunks";
import {
  sendProfessorNotification,
  deleteProfessorNotification,
} from "../../services/professorService";
import {
  Trash2,
  Paperclip,
  FileText,
  Send,
  X,
  CheckCircle2,
  AlertCircle,
  MessageSquare,
} from "lucide-react";

const formatBytes = (bytes) => {
  const num = Number(bytes) || 0;
  if (num < 1024) return `${num} B`;
  if (num < 1024 * 1024) return `${(num / 1024).toFixed(1)} KB`;
  return `${(num / (1024 * 1024)).toFixed(2)} MB`;
};

const getInitials = (name) =>
  String(name || "AC")
    .split(" ")
    .filter(Boolean)
    .map((p) => p[0])
    .join("")
    .toUpperCase()
    .slice(0, 2) || "AC";

const ProfessorNotifications = () => {
  const dispatch = useDispatch();
  const { notifications, loading, error } = useSelector((state) => state.professor);

  const fileInputRef = useRef(null);
  const [localMessages, setLocalMessages] = useState([]);
  const [activeId, setActiveId] = useState("");
  const [filterType, setFilterType] = useState("all");

  // Composer state
  const [recipientLabel, setRecipientLabel] = useState("All Enrolled Students");
  const [subjectText, setSubjectText] = useState("");
  const [messageText, setMessageText] = useState("");
  const [selectedFile, setSelectedFile] = useState(null);
  const [sending, setSending] = useState(false);
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    dispatch(fetchNotifications());
  }, [dispatch]);

  useEffect(() => {
    const incoming = Array.isArray(notifications?.messages)
      ? notifications.messages
      : [];
    setLocalMessages(incoming);
    if (incoming.length > 0 && !activeId) {
      setActiveId(String(incoming[0]._id || incoming[0].id || ""));
    }
  }, [notifications]);

  const filteredMessages = useMemo(() => {
    if (filterType === "all") return localMessages;
    return localMessages.filter(
      (m) => String(m.type || "").toLowerCase() === filterType
    );
  }, [localMessages, filterType]);

  const selectedMsg = useMemo(() => {
    if (filteredMessages.length === 0) return null;
    return (
      filteredMessages.find(
        (m) => String(m._id || m.id) === String(activeId)
      ) || filteredMessages[0]
    );
  }, [filteredMessages, activeId]);

  const liveMetrics = useMemo(() => {
    const unreadMessages = localMessages.filter((m) => !m.read).length;
    const urgentCount = localMessages.filter((m) => m.type === "urgent").length;
    const academicCount = localMessages.filter((m) => m.type === "academic").length;
    return {
      total: localMessages.length,
      unreadMessages,
      urgentCount,
      academicCount,
    };
  }, [localMessages]);

  if (error) {
    return (
      <div className="p-8 text-danger font-heading font-bold text-xl flex items-center justify-center h-full">
        {error}
      </div>
    );
  }

  if (loading && localMessages.length === 0 && !notifications) {
    return (
      <div className="p-8 text-white font-heading font-bold text-xl flex items-center justify-center h-full">
        Loading notifications...
      </div>
    );
  }

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile({
        name: file.name,
        size: file.size,
        mimeType: file.type || "application/octet-stream",
      });
    }
    e.target.value = "";
  };

  const handleSendMessage = async () => {
    const trimmedMessage = messageText.trim();
    if (!trimmedMessage) {
      setFeedback({ type: "error", text: "Please enter a message before sending." });
      return;
    }

    setSending(true);
    setFeedback(null);

    const payload = {
      title: subjectText.trim() || `Message to ${recipientLabel}`,
      message: trimmedMessage,
      type: recipientLabel === "Department / Admin" ? "info" : "academic",
      recipientLabel,
      ...(selectedFile ? { attachment: selectedFile } : {}),
    };

    const res = await sendProfessorNotification(payload);
    setSending(false);

    if (res?.success && res.data) {
      const created = res.data;
      setLocalMessages((prev) => [created, ...prev]);
      setActiveId(String(created._id));
      setMessageText("");
      setSubjectText("");
      setSelectedFile(null);
      setFeedback({
        type: "success",
        text: `Message sent to ${recipientLabel}${created.attachment?.name ? ` with attachment "${created.attachment.name}"` : ""} and saved.`,
      });
      dispatch(fetchNotifications());
    } else {
      setFeedback({
        type: "error",
        text: res?.error || "Failed to send message. Please try again.",
      });
    }
  };

  const handleDeleteMessage = async (msg) => {
    const id = msg?._id || msg?.id;
    if (!id) return;
    const res = await deleteProfessorNotification(id);
    if (res?.success) {
      setLocalMessages((prev) => prev.filter((m) => String(m._id || m.id) !== String(id)));
      setFeedback({ type: "success", text: "Message deleted." });
    } else {
      setFeedback({ type: "error", text: res?.error || "Could not delete message." });
    }
  };

  return (
    <div className="flex flex-col gap-6 w-full max-w-7xl mx-auto text-text-primary pb-10">
      {/* Header */}
      <div className="flex flex-col flex-shrink-0">
        <h1 className="font-heading font-bold text-[32px] m-0 text-white leading-tight">
          Communications Center
        </h1>
        <p className="font-heading text-sm text-text-secondary mt-1">
          Send announcements with attachments to students, communicate with administration, and manage academic alerts.
        </p>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`px-4 py-3 rounded-lg border text-sm font-medium flex items-center justify-between gap-3 ${
            feedback.type === "success"
              ? "bg-[rgba(52,211,153,0.12)] border-primary text-primary"
              : "bg-[rgba(248,113,113,0.12)] border-danger text-danger"
          }`}
        >
          <span className="flex items-center gap-2">
            {feedback.type === "success" ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
            {feedback.text}
          </span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="bg-transparent border-none text-current cursor-pointer p-0.5"
          >
            <X size={15} />
          </button>
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 flex-shrink-0">
        <div className="bg-bg-light border border-border border-l-4 border-l-primary rounded-r-xl p-5 flex flex-col justify-between">
          <span className="text-[10px] text-text-secondary font-bold uppercase tracking-wider mb-2">
            Total Messages
          </span>
          <span className="text-3xl font-bold text-primary">{liveMetrics.total}</span>
        </div>

        <div className="bg-bg-light border border-border border-l-4 border-l-danger rounded-r-xl p-5 flex flex-col justify-between">
          <span className="text-[10px] text-text-secondary font-bold uppercase tracking-wider mb-2">
            Unread Alerts
          </span>
          <span className="text-3xl font-bold text-danger">
            {String(liveMetrics.unreadMessages).padStart(2, "0")}
          </span>
        </div>

        <div className="bg-bg-light border border-border border-l-4 border-l-primary rounded-r-xl p-5 flex flex-col justify-between">
          <span className="text-[10px] text-text-secondary font-bold uppercase tracking-wider mb-2">
            Academic Broadcasts
          </span>
          <span className="text-3xl font-bold text-primary">
            {String(liveMetrics.academicCount).padStart(2, "0")}
          </span>
        </div>

        <div className="bg-bg-light border border-border rounded-xl p-5 flex flex-col justify-between">
          <div className="flex justify-between items-center mb-2">
            <span className="text-[10px] text-white font-bold uppercase tracking-wider">
              View Filter
            </span>
            <button
              type="button"
              onClick={() => setFilterType("all")}
              className="bg-transparent border-none text-[10px] text-primary font-bold uppercase tracking-wider cursor-pointer hover:text-white transition-colors"
            >
              Clear All
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {[
              { id: "all", label: "All" },
              { id: "academic", label: "Academic" },
              { id: "info", label: "Admin" },
              { id: "urgent", label: "Urgent" },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterType(tab.id)}
                className={`px-3 py-1 font-bold text-xs rounded-full cursor-pointer border-none transition-colors ${
                  filterType === tab.id
                    ? "bg-primary text-bg-page"
                    : "bg-[rgba(255,255,255,0.05)] text-text-secondary hover:text-white"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Content: Two Columns */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 min-h-[540px]">
        {/* Left Column: Message List */}
        <div className="lg:col-span-4 flex flex-col gap-3 max-h-[600px] overflow-y-auto pr-1">
          {filteredMessages.length === 0 ? (
            <div className="bg-bg-light border border-border rounded-xl p-8 text-center text-sm text-text-secondary flex flex-col items-center gap-2">
              <MessageSquare size={24} className="text-primary opacity-70" />
              <span>No messages yet. Use the composer to send an announcement or message.</span>
            </div>
          ) : (
            filteredMessages.map((msg) => {
              const id = String(msg._id || msg.id);
              const isSelected = String(selectedMsg?._id || selectedMsg?.id) === id;
              const dateLabel = msg.date
                ? new Date(msg.date).toLocaleDateString()
                : "Just now";
              return (
                <div
                  key={id}
                  onClick={() => setActiveId(id)}
                  className={`flex flex-col p-4 rounded-xl cursor-pointer transition-all relative ${
                    isSelected
                      ? "bg-bg-light border border-primary"
                      : "bg-bg-light border border-border hover:bg-[rgba(255,255,255,0.02)]"
                  }`}
                >
                  {isSelected && (
                    <div className="absolute left-0 top-0 bottom-0 w-1 bg-primary rounded-l-xl" />
                  )}
                  <div className="flex justify-between items-center mb-1.5 pl-1">
                    <span
                      className={`text-[10px] font-bold uppercase tracking-wider ${
                        msg.type === "urgent" ? "text-danger" : "text-primary"
                      }`}
                    >
                      {msg.type || "academic"}
                    </span>
                    <span className="text-[10px] text-text-secondary font-mono">
                      {dateLabel}
                    </span>
                  </div>
                  <span className="font-heading font-bold text-sm text-white mb-1 pl-1 truncate">
                    {msg.title || "Faculty Communication"}
                  </span>
                  <p className="text-xs text-text-secondary line-clamp-2 m-0 pl-1 leading-relaxed">
                    {msg.message}
                  </p>
                  {msg.attachment?.name && (
                    <div className="mt-2 pl-1 flex items-center gap-1.5 text-[11px] text-primary">
                      <Paperclip size={11} />
                      <span className="truncate">{msg.attachment.name}</span>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Right Column: Active Message Thread + Composer */}
        <div className="lg:col-span-8 bg-bg-light border border-border rounded-xl flex flex-col overflow-hidden">
          {selectedMsg ? (
            <>
              {/* Thread Header */}
              <div className="flex justify-between items-center p-5 border-b border-[rgba(255,255,255,0.05)]">
                <div className="flex items-center gap-3.5">
                  <div className="w-10 h-10 rounded-lg bg-[#064E3B] text-primary border border-primary/40 flex items-center justify-center font-bold text-sm">
                    {getInitials(selectedMsg.senderName || selectedMsg.title)}
                  </div>
                  <div className="flex flex-col">
                    <span className="font-heading font-bold text-lg text-white leading-tight">
                      {selectedMsg.senderName || "Faculty Communication"}
                    </span>
                    <span className="text-[11px] text-text-secondary mt-0.5">
                      To: <strong className="text-white">{selectedMsg.recipientLabel || "Faculty Inbox"}</strong>
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  title="Delete message"
                  onClick={() => handleDeleteMessage(selectedMsg)}
                  className="bg-transparent border-none text-text-secondary cursor-pointer hover:text-danger transition-colors p-1.5"
                >
                  <Trash2 size={18} />
                </button>
              </div>

              {/* Thread Subject */}
              <div className="flex flex-wrap justify-between items-center gap-2 px-5 py-3 border-b border-[rgba(255,255,255,0.05)] bg-[rgba(255,255,255,0.01)]">
                <span className="text-xs text-white font-bold uppercase tracking-wider">
                  Subject:{" "}
                  <span className="text-text-secondary font-normal normal-case">
                    {selectedMsg.title}
                  </span>
                </span>
                <span className="text-[11px] text-text-secondary font-mono">
                  {selectedMsg.date
                    ? new Date(selectedMsg.date).toLocaleString()
                    : "Just now"}
                </span>
              </div>

              {/* Thread Body */}
              <div className="flex-1 p-5 overflow-y-auto flex flex-col gap-4 text-sm text-white leading-relaxed min-h-[160px]">
                <p className="m-0 whitespace-pre-wrap">{selectedMsg.message}</p>

                {selectedMsg.attachment?.name && (
                  <div className="mt-2 p-3.5 border border-[rgba(52,211,153,0.3)] rounded-lg flex justify-between items-center bg-[rgba(52,211,153,0.06)]">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded bg-[#121620] flex items-center justify-center text-primary border border-border shrink-0">
                        <FileText size={18} />
                      </div>
                      <div className="flex flex-col min-w-0">
                        <span className="font-bold text-sm text-white truncate">
                          {selectedMsg.attachment.name}
                        </span>
                        <span className="text-[10px] text-text-secondary font-mono">
                          {formatBytes(selectedMsg.attachment.size)} •{" "}
                          {selectedMsg.attachment.mimeType || "Attachment"}
                        </span>
                      </div>
                    </div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-primary px-2.5 py-1 rounded bg-[#064E3B]">
                      Attached
                    </span>
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="flex-1 p-8 flex flex-col items-center justify-center text-center text-text-secondary text-sm min-h-[180px]">
              <MessageSquare size={28} className="text-primary mb-2 opacity-70" />
              <p className="m-0">
                Compose a new message below to broadcast announcements or attach course documents.
              </p>
            </div>
          )}

          {/* Compose Box */}
          <div className="p-5 border-t border-[rgba(255,255,255,0.08)] bg-[rgba(255,255,255,0.01)]">
            <div className="border border-[rgba(255,255,255,0.12)] rounded-lg bg-[#121620] p-4 flex flex-col gap-3 transition-colors focus-within:border-primary">
              {/* Recipient + Subject row */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <select
                  value={recipientLabel}
                  onChange={(e) => setRecipientLabel(e.target.value)}
                  className="bg-[#0F1319] border border-border rounded px-3 py-1.5 text-xs text-white outline-none focus:border-primary cursor-pointer"
                >
                  <option value="All Enrolled Students">To: All Enrolled Students</option>
                  <option value="Department / Admin">To: Department / Admin</option>
                  <option value="Academic Advisors">To: Academic Advisors</option>
                </select>
                <input
                  type="text"
                  value={subjectText}
                  onChange={(e) => setSubjectText(e.target.value)}
                  placeholder="Subject (e.g. Midterm Syllabus Update)..."
                  className="bg-[#0F1319] border border-border rounded px-3 py-1.5 text-xs text-white placeholder-text-secondary outline-none focus:border-primary"
                />
              </div>

              <textarea
                value={messageText}
                onChange={(e) => setMessageText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
                    e.preventDefault();
                    handleSendMessage();
                  }
                }}
                className="w-full bg-transparent border-none outline-none text-sm text-white placeholder-text-secondary resize-none min-h-[70px]"
                placeholder="Compose your message or announcement..."
              />

              {/* Selected File Preview Pill */}
              {selectedFile && (
                <div className="flex items-center justify-between gap-3 px-3 py-2 rounded-md bg-[rgba(52,211,153,0.1)] border border-primary/40 text-xs">
                  <div className="flex items-center gap-2 min-w-0 text-white">
                    <FileText size={14} className="text-primary shrink-0" />
                    <span className="font-medium truncate">{selectedFile.name}</span>
                    <span className="text-text-secondary font-mono shrink-0">
                      ({formatBytes(selectedFile.size)})
                    </span>
                  </div>
                  <button
                    type="button"
                    title="Remove attachment"
                    onClick={() => setSelectedFile(null)}
                    className="bg-transparent border-none text-text-secondary hover:text-danger cursor-pointer p-0.5 flex items-center"
                  >
                    <X size={14} />
                  </button>
                </div>
              )}

              {/* Actions Bar */}
              <div className="flex justify-between items-center pt-1 border-t border-[rgba(255,255,255,0.06)]">
                <div className="flex items-center gap-3">
                  <input
                    ref={fileInputRef}
                    type="file"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                  <button
                    type="button"
                    title="Attach file"
                    onClick={() => fileInputRef.current?.click()}
                    className="flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-transparent border border-border text-text-secondary text-xs cursor-pointer hover:text-white hover:border-primary transition-colors"
                  >
                    <Paperclip size={15} />
                    <span>{selectedFile ? "Change File" : "Attach File"}</span>
                  </button>
                </div>

                <button
                  type="button"
                  disabled={sending || !messageText.trim()}
                  onClick={handleSendMessage}
                  className="flex items-center gap-2 bg-[#064e3b] text-primary hover:bg-primary hover:text-bg-page border border-primary px-5 py-2 rounded font-bold text-xs uppercase tracking-wider cursor-pointer disabled:opacity-40 transition-colors"
                >
                  <Send size={14} />
                  <span>{sending ? "Sending..." : "Send Message"}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProfessorNotifications;
