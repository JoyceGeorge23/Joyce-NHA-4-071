import { useEffect, useState } from "react";
import { useAdvisor } from "../../hooks/useAdvisor";
import PageHeader from "../../shared/components/PageHeader";
import LoadingSkeleton from "../../shared/components/LoadingSkeleton";
import { CheckCircle2, Clock, XCircle } from "lucide-react";

const badgeStyle = (status) => {
  switch (status) {
    case "resolved":
      return "bg-emerald-50 text-emerald-700 border border-emerald-200";
    case "in_progress":
      return "bg-blue-50 text-blue-700 border border-blue-200";
    case "rejected":
      return "bg-red-50 text-red-700 border border-red-200";
    default:
      return "bg-amber-50 text-amber-700 border border-amber-200";
  }
};

const IssueResolutionPage = () => {
  const { issues, loading, loadIssues, updateIssue } = useAdvisor();
  const [filter, setFilter] = useState("all");
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    loadIssues();
  }, [loadIssues]);

  const handleStatusChange = async (issueId, status) => {
    const res = await updateIssue(issueId, status);
    if (!res?.error) {
      setFeedback({
        type: "success",
        text: `Issue marked as ${status.replace("_", " ")}.`,
      });
      loadIssues();
    } else {
      setFeedback({
        type: "error",
        text: res.payload || "Failed to update issue status.",
      });
    }
  };

  const complaints = issues?.complaints || [];

  if (loading && complaints.length === 0) {
    return (
      <div className="max-w-6xl mx-auto py-4">
        <LoadingSkeleton type="table" count={5} />
      </div>
    );
  }

  const filtered = complaints.filter((c) => {
    if (filter === "open") return ["pending", "in_progress"].includes(c.status);
    if (filter === "resolved") return c.status === "resolved";
    return true;
  });

  return (
    <div className="flex flex-col gap-6 max-w-6xl mx-auto pb-10">
      <PageHeader
        title="Issue Resolution"
        subtitle="Review, track, and resolve academic complaints and inquiries submitted by your advisees."
      />

      {feedback && (
        <div
          className={`px-4 py-3 rounded-xl text-sm font-medium border ${
            feedback.type === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-700"
              : "bg-red-50 border-red-200 text-red-700"
          }`}
        >
          {feedback.text}
        </div>
      )}

      <div className="bg-white border border-gray-100 shadow-sm rounded-xl overflow-hidden">
        <div className="p-4 border-b border-gray-100 flex items-center gap-2">
          {[
            { id: "all", label: `All (${complaints.length})` },
            {
              id: "open",
              label: `Open (${complaints.filter((c) => ["pending", "in_progress"].includes(c.status)).length})`,
            },
            {
              id: "resolved",
              label: `Resolved (${complaints.filter((c) => c.status === "resolved").length})`,
            },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setFilter(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border-none cursor-pointer transition-colors ${
                filter === tab.id
                  ? "bg-primary text-white"
                  : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-100">
                <th className="py-3 px-6 font-heading font-semibold text-xs text-gray-500 uppercase tracking-wider">
                  Student
                </th>
                <th className="py-3 px-4 font-heading font-semibold text-xs text-gray-500 uppercase tracking-wider">
                  Subject & Description
                </th>
                <th className="py-3 px-4 font-heading font-semibold text-xs text-gray-500 uppercase tracking-wider">
                  Submitted
                </th>
                <th className="py-3 px-4 font-heading font-semibold text-xs text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="py-3 px-6 text-right font-heading font-semibold text-xs text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-gray-500 text-sm">
                    No student issues found for this filter.
                  </td>
                </tr>
              ) : (
                filtered.map((issue) => {
                  const stuName =
                    issue.studentId?.userId?.name || "Student";
                  const stuUid =
                    issue.studentId?.userId?.universityId || "";
                  return (
                    <tr key={issue._id} className="hover:bg-gray-50/70 transition-colors">
                      <td className="py-4 px-6">
                        <div className="font-medium text-sm text-gray-900">
                          {stuName}
                        </div>
                        {stuUid && (
                          <div className="text-xs font-mono text-gray-500">
                            {stuUid}
                          </div>
                        )}
                      </td>
                      <td className="py-4 px-4 max-w-md">
                        <div className="text-gray-900 text-sm font-medium">
                          {issue.subject || "Untitled Issue"}
                        </div>
                        <div className="text-gray-500 text-xs mt-0.5 line-clamp-2">
                          {issue.description || "—"}
                        </div>
                      </td>
                      <td className="py-4 px-4 text-xs text-gray-500 whitespace-nowrap">
                        {issue.createdAt
                          ? new Date(issue.createdAt).toLocaleDateString()
                          : "—"}
                      </td>
                      <td className="py-4 px-4">
                        <span
                          className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-medium capitalize ${badgeStyle(
                            issue.status
                          )}`}
                        >
                          {(issue.status || "pending").replace("_", " ")}
                        </span>
                      </td>
                      <td className="py-4 px-6 text-right">
                        <div className="inline-flex items-center gap-2 justify-end">
                          {issue.status === "pending" && (
                            <button
                              onClick={() => handleStatusChange(issue._id, "in_progress")}
                              className="inline-flex items-center gap-1 px-2.5 py-1 bg-blue-50 text-blue-700 border border-blue-200 rounded-md text-xs font-semibold cursor-pointer hover:bg-blue-100"
                            >
                              <Clock size={13} />
                              <span>In Progress</span>
                            </button>
                          )}
                          {issue.status !== "resolved" && (
                            <button
                              onClick={() => handleStatusChange(issue._id, "resolved")}
                              className="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-md text-xs font-semibold cursor-pointer hover:bg-emerald-100"
                            >
                              <CheckCircle2 size={13} />
                              <span>Resolve</span>
                            </button>
                          )}
                          {issue.status !== "resolved" &&
                            issue.status !== "rejected" && (
                              <button
                                onClick={() => handleStatusChange(issue._id, "rejected")}
                                className="inline-flex items-center gap-1 px-2.5 py-1 bg-red-50 text-red-700 border border-red-200 rounded-md text-xs font-semibold cursor-pointer hover:bg-red-100"
                              >
                                <XCircle size={13} />
                                <span>Reject</span>
                              </button>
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

export default IssueResolutionPage;
