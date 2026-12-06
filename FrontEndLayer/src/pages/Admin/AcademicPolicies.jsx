import { useState, useEffect } from "react";
import {
  Scale,
  Save,
  GraduationCap,
  ShieldCheck,
  Clock,
  BookOpen,
  RotateCcw,
} from "lucide-react";
import { getSettings, updateSettings } from "../../services/adminService";

const DEFAULT_POLICIES = {
  minPassingGpa: "2.00",
  probationThresholdGpa: "2.00",
  deansListGpa: "3.70",
  minAttendancePercent: "75",
  maxRegularCredits: "18",
  maxOverloadCredits: "21",
  minFullTimeCredits: "12",
  addDropWindowWeeks: "2",
  totalGraduationCredits: "120",
  maxCourseRetakes: "2",
  allowLateRegistrationOverride: true,
  requireAdvisorApprovalProbation: true,
};

const AcademicPolicies = () => {
  const [policies, setPolicies] = useState(DEFAULT_POLICIES);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    getSettings().then((res) => {
      if (res?.success && res.data) {
        const next = { ...DEFAULT_POLICIES };
        Object.keys(DEFAULT_POLICIES).forEach((key) => {
          const stored = res.data[`academicPolicy.${key}`];
          if (stored !== undefined && stored !== null) {
            next[key] = stored;
          }
        });
        setPolicies(next);
      }
      setLoading(false);
    });
  }, []);

  const handleChange = (key, value) => {
    setPolicies((prev) => ({ ...prev, [key]: value }));
    setFeedback(null);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);

    const payload = {};
    Object.entries(policies).forEach(([k, v]) => {
      payload[`academicPolicy.${k}`] = v;
    });

    const res = await updateSettings(payload);
    setSaving(false);

    if (res?.success) {
      setFeedback({
        type: "success",
        text: "Institutional academic policies saved to database successfully.",
      });
    } else {
      setFeedback({
        type: "error",
        text: res?.error || "Failed to save academic policies.",
      });
    }
  };

  const handleResetDefaults = () => {
    setPolicies(DEFAULT_POLICIES);
    setFeedback({
      type: "info",
      text: "Defaults restored locally. Click 'Save Policies' to persist.",
    });
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-[400px] font-heading text-admin-accent">
        Loading Academic Policies...
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSave}
      className="space-y-6 pb-12 animate-in fade-in duration-200"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-admin-border pb-6">
        <div>
          <h1 className="font-heading font-semibold text-2xl text-admin-text tracking-[-0.24px] m-0">
            Academic Policies & Regulations
          </h1>
          <p className="font-heading text-sm text-admin-text-muted mt-1 m-0">
            Configure university-wide GPA thresholds, attendance mandates, credit load limits, and graduation rules.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleResetDefaults}
            className="flex items-center gap-2 px-4 py-2 bg-transparent hover:bg-[#272A2C] border border-admin-border rounded font-heading font-bold text-[11px] uppercase tracking-[0.55px] text-admin-text-muted hover:text-admin-text cursor-pointer transition-colors"
          >
            <RotateCcw size={14} />
            <span>Reset Defaults</span>
          </button>

          <button
            type="submit"
            disabled={saving}
            className="flex items-center gap-2 px-5 py-2.5 bg-[#ADC6FF] hover:bg-[#8CAEFF] text-[#002E6A] font-heading font-bold text-[11px] uppercase tracking-[0.55px] rounded border-none cursor-pointer shadow-lg shadow-[#ADC6FF]/20 disabled:opacity-50 transition-all"
          >
            <Save size={15} />
            <span>{saving ? "Saving..." : "Save Policies"}</span>
          </button>
        </div>
      </div>

      {feedback && (
        <div
          className={`px-4 py-3 rounded-lg border text-sm font-heading ${
            feedback.type === "error"
              ? "bg-[#93000A]/25 border-[#FFB4AB]/40 text-[#FFB4AB]"
              : "bg-[#03B5D3]/15 border-[#4CD7F6]/40 text-[#4CD7F6]"
          }`}
        >
          {feedback.text}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Card 1: GPA & Academic Standing */}
        <div className="bg-admin-card border border-admin-border rounded-lg p-6 space-y-5 shadow-xl">
          <div className="flex items-center gap-2.5 border-b border-admin-border pb-4">
            <Scale size={18} className="text-[#ADC6FF]" />
            <h2 className="font-heading font-semibold text-lg text-admin-text m-0">
              GPA & Standing Thresholds
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-heading text-[11px] uppercase font-bold text-admin-text-muted mb-1.5">
                Minimum Passing GPA
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                max="4"
                value={policies.minPassingGpa}
                onChange={(e) => handleChange("minPassingGpa", e.target.value)}
                className="w-full px-3.5 py-2 bg-[#101415] border border-admin-border rounded font-mono text-sm text-admin-text focus:outline-none focus:border-admin-accent"
              />
            </div>

            <div>
              <label className="block font-heading text-[11px] uppercase font-bold text-admin-text-muted mb-1.5">
                Academic Probation Below
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                max="4"
                value={policies.probationThresholdGpa}
                onChange={(e) =>
                  handleChange("probationThresholdGpa", e.target.value)
                }
                className="w-full px-3.5 py-2 bg-[#101415] border border-admin-border rounded font-mono text-sm text-admin-text focus:outline-none focus:border-admin-accent"
              />
            </div>

            <div>
              <label className="block font-heading text-[11px] uppercase font-bold text-admin-text-muted mb-1.5">
                Dean's Honor List GPA
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                max="4"
                value={policies.deansListGpa}
                onChange={(e) => handleChange("deansListGpa", e.target.value)}
                className="w-full px-3.5 py-2 bg-[#101415] border border-admin-border rounded font-mono text-sm text-admin-text focus:outline-none focus:border-admin-accent"
              />
            </div>

            <div>
              <label className="block font-heading text-[11px] uppercase font-bold text-admin-text-muted mb-1.5">
                Minimum Attendance (%)
              </label>
              <input
                type="number"
                min="0"
                max="100"
                value={policies.minAttendancePercent}
                onChange={(e) =>
                  handleChange("minAttendancePercent", e.target.value)
                }
                className="w-full px-3.5 py-2 bg-[#101415] border border-admin-border rounded font-mono text-sm text-admin-text focus:outline-none focus:border-admin-accent"
              />
            </div>
          </div>
        </div>

        {/* Card 2: Credit Load & Registration Rules */}
        <div className="bg-admin-card border border-admin-border rounded-lg p-6 space-y-5 shadow-xl">
          <div className="flex items-center gap-2.5 border-b border-admin-border pb-4">
            <BookOpen size={18} className="text-[#4CD7F6]" />
            <h2 className="font-heading font-semibold text-lg text-admin-text m-0">
              Credit Load & Enrollment Limits
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-heading text-[11px] uppercase font-bold text-admin-text-muted mb-1.5">
                Min Full-Time Credits
              </label>
              <input
                type="number"
                min="1"
                max="30"
                value={policies.minFullTimeCredits}
                onChange={(e) =>
                  handleChange("minFullTimeCredits", e.target.value)
                }
                className="w-full px-3.5 py-2 bg-[#101415] border border-admin-border rounded font-mono text-sm text-admin-text focus:outline-none focus:border-admin-accent"
              />
            </div>

            <div>
              <label className="block font-heading text-[11px] uppercase font-bold text-admin-text-muted mb-1.5">
                Max Regular Credits
              </label>
              <input
                type="number"
                min="1"
                max="30"
                value={policies.maxRegularCredits}
                onChange={(e) =>
                  handleChange("maxRegularCredits", e.target.value)
                }
                className="w-full px-3.5 py-2 bg-[#101415] border border-admin-border rounded font-mono text-sm text-admin-text focus:outline-none focus:border-admin-accent"
              />
            </div>

            <div>
              <label className="block font-heading text-[11px] uppercase font-bold text-admin-text-muted mb-1.5">
                Max Overload Credits (GPA ≥ 3.5)
              </label>
              <input
                type="number"
                min="1"
                max="30"
                value={policies.maxOverloadCredits}
                onChange={(e) =>
                  handleChange("maxOverloadCredits", e.target.value)
                }
                className="w-full px-3.5 py-2 bg-[#101415] border border-admin-border rounded font-mono text-sm text-admin-text focus:outline-none focus:border-admin-accent"
              />
            </div>

            <div>
              <label className="block font-heading text-[11px] uppercase font-bold text-admin-text-muted mb-1.5">
                Add / Drop Window (Weeks)
              </label>
              <input
                type="number"
                min="1"
                max="12"
                value={policies.addDropWindowWeeks}
                onChange={(e) =>
                  handleChange("addDropWindowWeeks", e.target.value)
                }
                className="w-full px-3.5 py-2 bg-[#101415] border border-admin-border rounded font-mono text-sm text-admin-text focus:outline-none focus:border-admin-accent"
              />
            </div>
          </div>
        </div>

        {/* Card 3: Graduation Requirements */}
        <div className="bg-admin-card border border-admin-border rounded-lg p-6 space-y-5 shadow-xl">
          <div className="flex items-center gap-2.5 border-b border-admin-border pb-4">
            <GraduationCap size={18} className="text-[#ADC6FF]" />
            <h2 className="font-heading font-semibold text-lg text-admin-text m-0">
              Graduation & Retake Policy
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-heading text-[11px] uppercase font-bold text-admin-text-muted mb-1.5">
                Degree Required Credits
              </label>
              <input
                type="number"
                min="60"
                max="240"
                value={policies.totalGraduationCredits}
                onChange={(e) =>
                  handleChange("totalGraduationCredits", e.target.value)
                }
                className="w-full px-3.5 py-2 bg-[#101415] border border-admin-border rounded font-mono text-sm text-admin-text focus:outline-none focus:border-admin-accent"
              />
            </div>

            <div>
              <label className="block font-heading text-[11px] uppercase font-bold text-admin-text-muted mb-1.5">
                Max Course Retakes Allowed
              </label>
              <input
                type="number"
                min="0"
                max="5"
                value={policies.maxCourseRetakes}
                onChange={(e) =>
                  handleChange("maxCourseRetakes", e.target.value)
                }
                className="w-full px-3.5 py-2 bg-[#101415] border border-admin-border rounded font-mono text-sm text-admin-text focus:outline-none focus:border-admin-accent"
              />
            </div>
          </div>
        </div>

        {/* Card 4: Governance Toggles */}
        <div className="bg-admin-card border border-admin-border rounded-lg p-6 space-y-5 shadow-xl">
          <div className="flex items-center gap-2.5 border-b border-admin-border pb-4">
            <ShieldCheck size={18} className="text-[#4CD7F6]" />
            <h2 className="font-heading font-semibold text-lg text-admin-text m-0">
              Governance & Advising Controls
            </h2>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between gap-4 py-2 border-b border-admin-border/50">
              <div>
                <div className="font-heading font-semibold text-sm text-admin-text">
                  Require Advisor Approval for Probation Students
                </div>
                <div className="font-heading text-xs text-admin-text-muted mt-0.5">
                  Students below probation GPA cannot self-enroll without advisor sign-off.
                </div>
              </div>
              <button
                type="button"
                onClick={() =>
                  handleChange(
                    "requireAdvisorApprovalProbation",
                    !policies.requireAdvisorApprovalProbation
                  )
                }
                className={`w-12 h-6 rounded-full p-1 flex items-center transition-colors cursor-pointer border-none shrink-0 ${
                  policies.requireAdvisorApprovalProbation
                    ? "bg-[#4D8EFF] justify-end"
                    : "bg-[#323537] justify-start"
                }`}
              >
                <span className="w-4 h-4 rounded-full bg-white shadow-sm" />
              </button>
            </div>

            <div className="flex items-center justify-between gap-4 py-2">
              <div>
                <div className="font-heading font-semibold text-sm text-admin-text">
                  Allow Dean / Admin Late Registration Overrides
                </div>
                <div className="font-heading text-xs text-admin-text-muted mt-0.5">
                  Permits administrators to manually enroll students after the add/drop deadline.
                </div>
              </div>
              <button
                type="button"
                onClick={() =>
                  handleChange(
                    "allowLateRegistrationOverride",
                    !policies.allowLateRegistrationOverride
                  )
                }
                className={`w-12 h-6 rounded-full p-1 flex items-center transition-colors cursor-pointer border-none shrink-0 ${
                  policies.allowLateRegistrationOverride
                    ? "bg-[#4D8EFF] justify-end"
                    : "bg-[#323537] justify-start"
                }`}
              >
                <span className="w-4 h-4 rounded-full bg-white shadow-sm" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </form>
  );
};

export default AcademicPolicies;
