import { useState, useEffect, useMemo, useCallback, useRef } from "react";
import { useStudent } from "../../hooks/useStudent";
import { useTranscript } from "../../hooks/useTranscript";
import { useEnrollment } from "../../hooks/useEnrollment";
import { useLanguage } from "../../i18n/LanguageContext";
import PageHeader from "../../shared/components/PageHeader";
import KPICard from "../../shared/components/KPICard";
import LoadingSkeleton from "../../shared/components/LoadingSkeleton";
import { Trash2, Plus, Calculator, RotateCcw } from "lucide-react";

const gradePoints = {
  A: 4.0,
  "A-": 3.7,
  "B+": 3.3,
  B: 3.0,
  "B-": 2.7,
  "C+": 2.3,
  C: 2.0,
  "C-": 1.7,
  "D+": 1.3,
  D: 1.0,
  F: 0.0,
};

const gpaToNearestGrade = (gpa) => {
  const num = Number(gpa);
  if (!Number.isFinite(num) || num <= 0) return "A";
  if (num >= 3.85) return "A";
  if (num >= 3.5) return "A-";
  if (num >= 3.15) return "B+";
  if (num >= 2.85) return "B";
  if (num >= 2.5) return "B-";
  if (num >= 2.15) return "C+";
  if (num >= 1.85) return "C";
  if (num >= 1.5) return "C-";
  if (num >= 1.15) return "D+";
  if (num >= 0.85) return "D";
  return "F";
};

const GpaCalculatorPage = () => {
  const { t } = useLanguage();
  const { profile, loadProfile, loading: loadingProfile } = useStudent();
  const { transcript, loadTranscript, loading: loadingTranscript } = useTranscript();
  const { enrollments, loadEnrollments, loading: loadingEnrollments } = useEnrollment();

  const [courses, setCourses] = useState([]);
  const [currentGpa, setCurrentGpa] = useState("");
  const [currentCredits, setCurrentCredits] = useState("");
  const initializedRef = useRef(false);

  useEffect(() => {
    loadProfile();
    loadTranscript();
    loadEnrollments();
  }, []);

  // Build snapshot from the student's real MongoDB record
  const actualRecord = useMemo(() => {
    const semesters = Array.isArray(transcript?.semesters) ? transcript.semesters : [];
    const transcriptCourses = semesters.flatMap((sem) => sem.courses || []);

    const completedCourses = transcriptCourses.filter(
      (c) => c.status === "completed" && gradePoints[c.grade] !== undefined
    );
    const activeFromTranscript = transcriptCourses.filter(
      (c) => c.status === "enrolled" || c.grade === "In Progress"
    );

    const enrollmentList = Array.isArray(enrollments) ? enrollments : [];
    const activeFromEnrollments = enrollmentList
      .filter((e) => e.status === "enrolled")
      .map((e) => ({
        code: e.courseId?.code || "",
        name: e.courseId?.name || "",
        credits: e.courseId?.credits || 3,
        grade: e.grade,
        status: e.status,
      }));

    const activeCourses =
      activeFromTranscript.length > 0 ? activeFromTranscript : activeFromEnrollments;

    const completedCreditsSum = completedCourses.reduce(
      (sum, c) => sum + (Number(c.credits) || 0),
      0
    );
    const completedPointsSum = completedCourses.reduce(
      (sum, c) => sum + (Number(c.credits) || 0) * (gradePoints[c.grade] ?? 0),
      0
    );

    const computedPrevGpa =
      completedCreditsSum > 0
        ? completedPointsSum / completedCreditsSum
        : typeof profile?.GPA === "number"
          ? profile.GPA
          : 0;

    const defaultExpectedGrade = gpaToNearestGrade(computedPrevGpa);

    let initialCourses = [];
    let prevGpaStr = "";
    let prevCreditsStr = "";
    let sourceSummary = "";

    if (activeCourses.length > 0) {
      initialCourses = activeCourses.map((c) => ({
        name: c.code && c.name ? `${c.code} — ${c.name}` : c.name || c.code || "",
        credits: String(c.credits || 3),
        grade: gradePoints[c.grade] !== undefined ? c.grade : defaultExpectedGrade,
      }));
      prevGpaStr = computedPrevGpa > 0 ? computedPrevGpa.toFixed(2) : "0.00";
      prevCreditsStr = String(completedCreditsSum);
      sourceSummary = `Loaded ${activeCourses.length} active course${activeCourses.length === 1 ? "" : "s"} and ${completedCreditsSum} completed credits (GPA ${prevGpaStr}) from your academic record.`;
    } else if (completedCourses.length > 0) {
      initialCourses = completedCourses.map((c) => ({
        name: c.code && c.name ? `${c.code} — ${c.name}` : c.name || c.code || "",
        credits: String(c.credits || 3),
        grade: c.grade,
      }));
      prevGpaStr = "0.00";
      prevCreditsStr = "0";
      sourceSummary = `Loaded ${completedCourses.length} completed course${completedCourses.length === 1 ? "" : "s"} from your transcript.`;
    } else {
      initialCourses = [{ name: "", credits: "3", grade: "A" }];
      prevGpaStr = typeof profile?.GPA === "number" ? profile.GPA.toFixed(2) : "0.00";
      prevCreditsStr = "0";
      sourceSummary = "";
    }

    const hasRealData = activeCourses.length > 0 || completedCourses.length > 0 || typeof profile?.GPA === "number";

    return {
      courses: initialCourses,
      currentGpa: prevGpaStr,
      currentCredits: prevCreditsStr,
      sourceSummary,
      hasRealData,
    };
  }, [transcript, enrollments, profile]);

  const resetToActual = useCallback(() => {
    setCourses(actualRecord.courses.map((c) => ({ ...c })));
    setCurrentGpa(actualRecord.currentGpa);
    setCurrentCredits(actualRecord.currentCredits);
  }, [actualRecord]);

  useEffect(() => {
    const stillLoading = loadingProfile || loadingTranscript || loadingEnrollments;
    if (!stillLoading && !initializedRef.current) {
      initializedRef.current = true;
      resetToActual();
    }
  }, [loadingProfile, loadingTranscript, loadingEnrollments, resetToActual]);

  const addCourse = () =>
    setCourses((prev) => [...prev, { name: "", credits: "3", grade: "A" }]);

  const removeCourse = (i) => {
    setCourses((prev) => (prev.length > 1 ? prev.filter((_, idx) => idx !== i) : prev));
  };

  const update = (i, field, value) => {
    setCourses((prev) =>
      prev.map((c, idx) => (idx === i ? { ...c, [field]: value } : c))
    );
  };

  const isLoadingInitial =
    !initializedRef.current &&
    (loadingProfile || loadingTranscript || loadingEnrollments);

  if (isLoadingInitial) {
    return <LoadingSkeleton count={3} />;
  }

  const totalCredits = courses.reduce((s, c) => s + (parseFloat(c.credits) || 0), 0);
  const totalPoints = courses.reduce(
    (s, c) => s + (parseFloat(c.credits) || 0) * (gradePoints[c.grade] ?? 0),
    0
  );
  const semesterGpa = totalCredits > 0 ? totalPoints / totalCredits : 0;

  const prevGpa = parseFloat(currentGpa) || 0;
  const prevCredits = parseFloat(currentCredits) || 0;
  const combinedCredits = prevCredits + totalCredits;
  const cumulativeGpa =
    combinedCredits > 0
      ? (prevGpa * prevCredits + totalPoints) / combinedCredits
      : 0;

  return (
    <div className="flex flex-col gap-6 md:gap-8 max-w-[960px] mx-auto pb-10">
      <PageHeader
        title={t("gpaCalculator.title")}
        subtitle={t("gpaCalculator.subtitle")}
      >
        <button
          type="button"
          onClick={resetToActual}
          className="flex items-center gap-2 px-4 py-2 border border-border rounded-lg bg-white text-primary font-heading font-semibold text-sm hover:bg-bg-light cursor-pointer transition-colors"
        >
          <RotateCcw size={15} />
          <span>Reset to Actual Record</span>
        </button>
      </PageHeader>

      {actualRecord.sourceSummary && (
        <div className="px-4 py-3 rounded-xl bg-bg-light border border-border/70 text-xs sm:text-sm font-heading text-text-secondary flex items-center justify-between gap-3">
          <span>{actualRecord.sourceSummary}</span>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
        <KPICard label={t("gpaCalculator.semesterGpa")} borderColor="#4F378A">
          <span className="font-heading font-normal text-3xl sm:text-4xl text-primary">
            {semesterGpa.toFixed(2)}
          </span>
        </KPICard>
        <KPICard label={t("gpaCalculator.cumulativeGpa")} borderColor="#63597C">
          <span
            className="font-heading font-normal text-3xl sm:text-4xl"
            style={{ color: "#63597C" }}
          >
            {cumulativeGpa.toFixed(2)}
          </span>
        </KPICard>
        <KPICard
          label={t("gpaCalculator.totalCredits")}
          value={combinedCredits}
          subtitle={`${totalCredits} term + ${prevCredits} prior`}
          borderColor="#CFBCFF"
        />
      </div>

      <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 bg-bg-light p-3 sm:p-4 rounded-xl items-end">
        <div className="flex-1 w-full">
          <label className="font-heading text-xs text-text-secondary uppercase tracking-wider">
            {t("gpaCalculator.currentCumulativeGpa")}
          </label>
          <input
            type="number"
            step="0.01"
            min="0"
            max="4"
            value={currentGpa}
            onChange={(e) => setCurrentGpa(e.target.value)}
            placeholder="3.50"
            className="w-full p-3 bg-white border border-border rounded-lg font-heading text-sm box-border mt-1"
          />
        </div>
        <div className="flex-1 w-full">
          <label className="font-heading text-xs text-text-secondary uppercase tracking-wider">
            {t("gpaCalculator.completedCredits")}
          </label>
          <input
            type="number"
            min="0"
            value={currentCredits}
            onChange={(e) => setCurrentCredits(e.target.value)}
            placeholder="12"
            className="w-full p-3 bg-white border border-border rounded-lg font-heading text-sm box-border mt-1"
          />
        </div>
      </div>

      <div className="bg-white border border-border rounded-xl overflow-hidden shadow-sm">
        {/* Desktop table header */}
        <div className="hidden sm:flex px-6 py-4 border-b border-border bg-bg-light">
          <span className="flex-[2] font-heading font-semibold text-xs tracking-wider uppercase text-text-secondary">
            {t("common.course")}
          </span>
          <span className="flex-1 font-heading font-semibold text-xs tracking-wider uppercase text-text-secondary">
            {t("common.credits")}
          </span>
          <span className="flex-1 font-heading font-semibold text-xs tracking-wider uppercase text-text-secondary">
            {t("common.grade")}
          </span>
          <span className="w-10" />
        </div>
        {courses.map((c, i) => (
          <div
            key={i}
            className="flex flex-col sm:flex-row px-4 sm:px-6 py-3 items-stretch sm:items-center border-b border-border last:border-b-0 gap-2 sm:gap-0"
          >
            <input
              value={c.name}
              onChange={(e) => update(i, "name", e.target.value)}
              placeholder={t("gpaCalculator.coursePlaceholder")}
              className="sm:flex-[2] p-2 border border-border rounded-md font-heading text-sm sm:me-3"
            />
            <div className="flex gap-2 sm:contents">
              <input
                type="number"
                min="0"
                max="12"
                value={c.credits}
                onChange={(e) => update(i, "credits", e.target.value)}
                placeholder={t("gpaCalculator.creditsPlaceholder")}
                className="sm:flex-1 p-2 border border-border rounded-md font-heading text-sm sm:me-3 w-1/3"
              />
              <select
                value={c.grade}
                onChange={(e) => update(i, "grade", e.target.value)}
                className="sm:flex-1 p-2 border border-border rounded-md font-heading text-sm sm:me-3 w-1/3 bg-white"
              >
                {Object.keys(gradePoints).map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
              <button
                type="button"
                title="Remove course"
                onClick={() => removeCourse(i)}
                className="flex items-center justify-center gap-2 p-2 bg-transparent border-none text-danger cursor-pointer w-1/3 sm:w-10 sm:flex-none hover:opacity-80"
              >
                <Trash2 size={18} />
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={addCourse}
          className="flex items-center gap-2 px-4 py-[9px] bg-bg-light text-primary rounded-lg border-none font-body font-medium text-sm sm:text-base cursor-pointer hover:opacity-90"
        >
          <Plus size={16} /> {t("gpaCalculator.addCourse")}
        </button>
        <button
          type="button"
          onClick={resetToActual}
          className="flex items-center gap-2 px-4 py-[9px] bg-white border border-border text-text-secondary rounded-lg font-body text-sm sm:text-base cursor-pointer hover:text-primary"
        >
          <RotateCcw size={15} /> Reset to Actual Record
        </button>
      </div>

      <div className="bg-white border border-border rounded-xl p-4 sm:p-6 flex items-center gap-3 sm:gap-4 shadow-sm">
        <Calculator size={24} color="#4F378A" className="shrink-0" />
        <span className="font-heading text-sm sm:text-base text-text-primary">
          {t("gpaCalculator.resultPrefix")} <strong>{semesterGpa.toFixed(2)}</strong>{" "}
          {totalCredits > 0 && t("gpaCalculator.basedOn", { credits: totalCredits })}
          {prevCredits > 0 &&
            ` ${t("gpaCalculator.cumulativeResult", { gpa: cumulativeGpa.toFixed(2) })}`}
        </span>
      </div>
    </div>
  );
};

export default GpaCalculatorPage;
