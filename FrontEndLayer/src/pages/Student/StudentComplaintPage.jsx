import { useEffect, useState } from "react";
import { useComplaint } from "../../hooks/useComplaint";
import { useLanguage } from "../../i18n/LanguageContext";
import PageHeader from "../../shared/components/PageHeader";
import StatusBadge from "../../shared/components/StatusBadge";
import LoadingSkeleton from "../../shared/components/LoadingSkeleton";
import { Plus, MessageSquare } from "lucide-react";
import { format } from "date-fns";

const btnPrimary = "flex items-center p-[9px_16px] gap-2 bg-primary rounded-lg border-none text-white font-body text-sm sm:text-base cursor-pointer";

const StudentComplaintPage = () => {
  const { complaints, loadComplaints, submitComplaint, loading, error } = useComplaint();
  const { t } = useLanguage();
  const [showForm, setShowForm] = useState(false);
  const [subject, setSubject] = useState("");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    loadComplaints();
  }, []);

  const handleSubmit = async () => {
    if (!subject.trim() || !description.trim()) return;
    setSubmitting(true);
    try {
      const res = await submitComplaint({ subject, description });
      if (res?.meta?.requestStatus === "fulfilled") {
        setSubject("");
        setDescription("");
        setShowForm(false);
        loadComplaints();
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingSkeleton count={3} />;

  return (
    <div className="flex flex-col gap-6 md:gap-8 max-w-[960px] mx-auto">
      <PageHeader title={t("complaints.title")} subtitle={t("complaints.subtitle")}>
        <button className={btnPrimary} onClick={() => setShowForm(!showForm)}>
          <Plus size={16} />
          <span className="hidden sm:inline">{t("complaints.newComplaint")}</span>
        </button>
      </PageHeader>

      {error && (
        <div className="p-4 bg-danger/10 border border-danger rounded-lg text-danger font-heading text-sm">{error}</div>
      )}

      {showForm && (
        <div className="bg-white border border-primary rounded-xl p-4 sm:p-6 shadow-sm">
          <h3 className="font-heading font-semibold text-base sm:text-lg m-0 mb-4 text-text-primary">
            {t("complaints.formTitle")}
          </h3>
          <div className="flex flex-col gap-3">
            <input
              type="text"
              placeholder={t("complaints.subjectPlaceholder")}
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="p-[10px_12px] border border-border-color rounded-lg font-heading text-sm"
            />
            <textarea
              placeholder={t("complaints.descriptionPlaceholder")}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={5}
              className="p-3 border border-border-color rounded-lg font-heading text-sm resize-vertical"
            />
          </div>
          <div className="flex gap-2 mt-4">
            <button
              onClick={handleSubmit}
              disabled={!subject.trim() || !description.trim() || submitting}
              className={`${btnPrimary} ${!subject.trim() || !description.trim() ? "opacity-50" : ""}`}
            >
              {submitting ? t("common.submitting") : t("complaints.submitButton")}
            </button>
            <button
              onClick={() => setShowForm(false)}
              className="px-4 py-2 border border-text-muted rounded-lg bg-transparent text-primary font-body text-sm sm:text-base cursor-pointer"
            >
              {t("common.cancel")}
            </button>
          </div>
        </div>
      )}

      <div className="flex flex-col gap-3 sm:gap-4">
        <h3 className="font-heading font-semibold text-lg sm:text-xl m-0 text-text-primary">
          {t("complaints.myComplaints")}
        </h3>

        {(!complaints || complaints.length === 0) ? (
          <div className="p-8 text-center font-heading text-text-muted">
            {t("complaints.empty")}
          </div>
        ) : (
          complaints.map((complaint) => (
            <div key={complaint._id} className="bg-white border border-border-color rounded-xl p-4 sm:p-6 shadow-sm">
              <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start mb-2 gap-2">
                <div className="flex items-center gap-3">
                  <MessageSquare size={20} color="#4F378A" className="shrink-0" />
                  <h4 className="font-heading font-semibold text-sm sm:text-base m-0 text-text-primary">
                    {complaint.subject}
                  </h4>
                </div>
                <StatusBadge status={complaint.status} />
              </div>
              <p className="font-heading text-sm text-text-secondary m-0 sm:ms-8">
                {complaint.description}
              </p>
              {complaint.createdAt && (
                <p className="font-heading text-xs text-text-muted mt-2 sm:ms-8">
                  {t("complaints.submittedOn", { date: format(new Date(complaint.createdAt), "MMM dd, yyyy") })}
                </p>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default StudentComplaintPage;
