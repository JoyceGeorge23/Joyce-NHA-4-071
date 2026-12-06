import { useEffect, useMemo } from "react";
import { useStudyPlan } from "../../hooks/useStudyPlan";
import { useStudent } from "../../hooks/useStudent";
import { useLanguage } from "../../i18n/LanguageContext";
import PageHeader from "../../shared/components/PageHeader";
import ProgressBar from "../../shared/components/ProgressBar";
import LoadingSkeleton from "../../shared/components/LoadingSkeleton";
import { CheckCircle, Circle, Clock, Lock } from "lucide-react";

const StudyPlanPage = () => {
  const { studyPlan, loadStudyPlan, loading, error } = useStudyPlan();
  const { profile, loadProfile } = useStudent();
  const { t } = useLanguage();

  useEffect(() => {
    loadStudyPlan();
    loadProfile();
  }, []);

  const years = useMemo(() => {
    const rawYears = studyPlan?.years || [];
    let priorTermIncomplete = false;

    return rawYears.map((year) => ({
      ...year,
      semesters: (year.semesters || []).map((sem) => {
        const blockedByPrior = priorTermIncomplete;
        const normalizedCourses = (sem.courses || []).map((course) => {
          const isEnrolled =
            course.status === "enrolled" || course.grade === "In Progress";
          if (blockedByPrior) {
            return {
              ...course,
              completed: false,
              status: isEnrolled ? "enrolled" : "locked",
              grade: isEnrolled ? "In Progress" : null,
            };
          }
          return course;
        });

        const hasInProgress = normalizedCourses.some(
          (c) => c.status === "enrolled" || c.grade === "In Progress"
        );
        const allCompleted =
          !blockedByPrior &&
          normalizedCourses.length > 0 &&
          normalizedCourses.every((c) => Boolean(c.completed));

        if (!allCompleted) {
          priorTermIncomplete = true;
        }

        const termStatus = blockedByPrior
          ? hasInProgress
            ? "in_progress"
            : "locked"
          : allCompleted
            ? "completed"
            : hasInProgress || normalizedCourses.some((c) => c.completed)
              ? "in_progress"
              : "planned";

        const termGpa =
          termStatus === "completed" && typeof sem.termGpa === "number"
            ? sem.termGpa
            : null;

        return {
          ...sem,
          termStatus,
          termGpa,
          courses: normalizedCourses,
        };
      }),
    }));
  }, [studyPlan]);

  if (loading && !studyPlan) return <LoadingSkeleton count={3} />;

  const totalRequired =
    studyPlan?.totalRequired ||
    years.reduce(
      (sum, y) =>
        sum +
        (y.semesters || []).reduce(
          (ss, sem) =>
            ss + (sem.courses || []).reduce((cs, c) => cs + (c.credits || 0), 0),
          0
        ),
      0
    );
  const totalEarned = years.reduce(
    (sum, y) =>
      sum +
      (y.semesters || []).reduce(
        (ss, sem) =>
          ss +
          (sem.courses || []).reduce(
            (cs, c) => cs + (c.completed ? c.credits || 0 : 0),
            0
          ),
        0
      ),
    0
  );
  const cumulativeGpa =
    typeof studyPlan?.cumulativeGpa === "number"
      ? studyPlan.cumulativeGpa
      : typeof profile?.GPA === "number"
        ? profile.GPA
        : null;

  return (
    <div className="flex flex-col gap-6 md:gap-8 max-w-[960px] mx-auto pb-10">
      <PageHeader title={t("studyPlan.title")} subtitle={t("studyPlan.subtitle")} />

      {error && (
        <div className="p-4 bg-danger/10 border border-danger rounded-lg text-danger font-heading text-sm">
          {error}
        </div>
      )}

      {/* Degree Overview Banner */}
      <div className="bg-primary rounded-xl p-5 sm:p-8 flex flex-col gap-3 sm:gap-4 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-3">
          <div>
            <h3 className="font-heading font-semibold text-lg sm:text-2xl m-0 text-white">
              {studyPlan?.degreeName || profile?.program || t("studyPlan.degreeProgram")}
            </h3>
            <p className="font-heading text-sm text-[#E0D2FF] opacity-85 mt-1 mb-0">
              {profile?.departmentName || studyPlan?.departmentName || studyPlan?.department || ""}
            </p>
          </div>
          {cumulativeGpa !== null && (
            <div className="bg-white/15 backdrop-blur-sm rounded-xl px-4 py-2.5 flex flex-col sm:items-end self-start">
              <span className="text-[11px] uppercase tracking-wider font-heading font-semibold text-[#E0D2FF]">
                Cumulative GPA
              </span>
              <span className="text-2xl font-heading font-bold text-white leading-tight">
                {cumulativeGpa.toFixed(2)}
              </span>
            </div>
          )}
        </div>

        <div className="flex gap-3 sm:gap-4 items-center">
          <span className="font-body text-sm sm:text-base text-[#E0D2FF] opacity-90">
            {t("studyPlan.creditsCompleted", {
              earned: totalEarned,
              required: totalRequired,
            })}
          </span>
          <span className="font-heading font-semibold text-sm text-white">
            {totalRequired > 0 ? Math.round((totalEarned / totalRequired) * 100) : 0}%
          </span>
        </div>
        <ProgressBar value={totalEarned} max={totalRequired || 120} color="#FFFFFF" height={10} />
      </div>

      {/* Academic Years */}
      {years.map((year) => (
        <div key={year.year} className="space-y-4">
          <h3 className="font-heading font-semibold text-lg sm:text-xl m-0 text-text-primary">
            {t("studyPlan.yearLabel", { year: year.year })}
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {(year.semesters || []).map((sem) => {
              const semCourses = sem.courses || [];
              const semCredits =
                sem.totalCredits ??
                semCourses.reduce((s, c) => s + (c.credits || 0), 0);
              const hasTermGpa =
                typeof sem.termGpa === "number" && !Number.isNaN(sem.termGpa);
              const termStatus = sem.termStatus || "planned";

              return (
                <div
                  key={`${year.year}-${sem.name}`}
                  className="bg-white border border-border rounded-xl overflow-hidden shadow-sm flex flex-col"
                >
                  {/* Semester Header with Term GPA + Credits */}
                  <div className="px-4 sm:px-5 py-3 bg-bg-light flex flex-wrap items-center justify-between gap-2 border-b border-border/50">
                    <div className="flex items-center gap-2">
                      <span className="font-heading font-bold text-sm sm:text-base text-primary">
                        {sem.name}
                      </span>
                      <span className="text-xs font-heading text-text-muted">
                        • {semCredits} {t("common.cr")}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      {termStatus === "completed" && hasTermGpa ? (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-heading font-bold bg-primary text-white">
                          Term GPA: {sem.termGpa.toFixed(2)}
                        </span>
                      ) : termStatus === "in_progress" ? (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-heading font-semibold bg-amber-100 text-amber-800">
                          In Progress
                        </span>
                      ) : termStatus === "locked" ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-heading font-medium bg-gray-100 text-gray-500 border border-gray-200">
                          <Lock size={11} />
                          Upcoming / Locked
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-heading font-medium bg-white text-text-secondary border border-border">
                          Planned
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Courses List */}
                  <div className="p-3 sm:p-4 flex-1">
                    {semCourses.length === 0 ? (
                      <div className="py-4 text-center text-xs text-text-muted">
                        No courses assigned for this term.
                      </div>
                    ) : (
                      semCourses.map((course, idx) => {
                        const isEnrolled = course.status === "enrolled" || course.grade === "In Progress";
                        return (
                          <div
                            key={`${course.code}-${idx}`}
                            className={`flex items-center gap-2.5 py-2.5 ${
                              idx < semCourses.length - 1 ? "border-b border-bg-light" : ""
                            }`}
                          >
                            {course.completed ? (
                              <CheckCircle
                                size={18}
                                className="text-primary shrink-0"
                              />
                            ) : isEnrolled ? (
                              <Clock
                                size={18}
                                className="text-amber-600 shrink-0"
                              />
                            ) : (
                              <Circle
                                size={18}
                                className="text-[#CBC4D2] shrink-0"
                              />
                            )}

                            <div className="flex-1 min-w-0">
                              <span className="font-heading font-semibold text-xs sm:text-sm text-text-primary">
                                {course.code}
                              </span>
                              <span className="font-heading text-xs sm:text-sm text-text-secondary ms-1.5">
                                {course.name}
                              </span>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              {course.grade && course.grade !== "Completed" && (
                                <span
                                  className={`px-2 py-0.5 rounded text-[11px] font-heading font-bold ${
                                    isEnrolled
                                      ? "bg-amber-50 text-amber-700"
                                      : "bg-bg-light text-primary"
                                  }`}
                                >
                                  {course.grade}
                                </span>
                              )}
                              <span className="font-heading text-xs text-text-muted">
                                {course.credits} {t("common.cr")}
                              </span>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
};

export default StudyPlanPage;
