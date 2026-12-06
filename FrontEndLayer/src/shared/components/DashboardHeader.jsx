import { useState, useEffect, useRef } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import { useLanguage } from "../../i18n/LanguageContext";
import { Bell, User, LogOut, Search, Menu, Globe } from "lucide-react";
import { ROUTES } from "../../routes/RoutePaths";

const pageTitleKeys = {
  "/admin/dashboard": "nav.items.Dashboard",
  "/admin/users": "nav.items.User Management",
  "/admin/courses": "Course Management",
  "/admin/departments": "nav.items.Department Management",
  "/admin/semesters": "nav.items.Semester Configuration",
  "/admin/complaints": "nav.items.Complaint Management",
  "/admin/registration": "nav.items.Registration Control",
  "/admin/reports": "nav.items.Reports & Analytics",
  "/admin/policies": "Academic Policies",
  "/admin/settings": "nav.items.System Settings",
  "/student/dashboard": "nav.items.Dashboard",
  "/student/enrollment": "nav.items.Semester Registration",
  "/student/semester-registration": "nav.items.Semester Registration",
  "/student/schedule": "nav.items.Schedule",
  "/student/exam-schedule": "nav.items.Exam Schedule",
  "/student/transcript": "nav.items.Transcript",
  "/student/study-plan": "nav.items.Study Plan",
  "/student/advising": "nav.items.Advising",
  "/student/complaints": "nav.items.Complaints",
  "/student/payments": "nav.items.Payments",
  "/student/attendance": "nav.items.Attendance",
  "/student/profile": "nav.items.Profile",
  "/student/notifications": "nav.items.Notifications",
  "/student/gpa-calculator": "nav.items.GPA Calculator",
  "/student/settings": "nav.items.Settings",
  "/professor/dashboard": "nav.items.Dashboard",
  "/advisor/dashboard": "nav.items.Dashboard",
  "/advisor/at-risk": "nav.items.At-Risk Monitoring",
  "/advisor/students": "nav.items.Student List",
  "/advisor/sessions": "nav.items.Advising Sessions",
  "/advisor/graduation": "nav.items.Graduation Requirements",
  "/advisor/issues": "nav.items.Issue Resolution",
};

const DashboardHeader = ({ onMenuToggle }) => {
  const { user, logout } = useAuth();
  const { language, setLanguage, t } = useLanguage();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);
  const navigate = useNavigate();
  const location = useLocation();
  const role = user?.role || "student";
  const isAdmin = role === "admin";

  const titleKey = pageTitleKeys[location.pathname];
  const pageTitle = titleKey
    ? (titleKey.startsWith("nav.") ? t(titleKey) : titleKey)
    : location.pathname.split("/").pop()?.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()) ||
      t("nav.items.Dashboard");

  const profileRoute =
    role === "student" ? ROUTES.STUDENT.PROFILE
    : role === "professor" ? ROUTES.PROFESSOR.DASHBOARD
    : role === "advisor" ? ROUTES.ADVISOR.DASHBOARD
    : ROUTES.ADMIN.DASHBOARD;

  const notificationsRoute =
    role === "student" ? ROUTES.STUDENT.NOTIFICATIONS
    : role === "professor" ? ROUTES.PROFESSOR.NOTIFICATIONS
    : ROUTES.ADVISOR.DASHBOARD;

  useEffect(() => {
    const handleClick = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  const handleLogout = async () => {
    setDropdownOpen(false);
    await logout();
    navigate(ROUTES.LOGIN);
  };

  const renderLangToggle = (variant = "light") => {
    const isAr = language === "ar";
    const isDark = variant === "dark";
    return (
      <div
        role="group"
        aria-label="Switch language"
        className={`inline-flex items-center gap-1 p-0.5 rounded-lg border ${
          isDark
            ? "bg-bg-page border-border"
            : "bg-white border-border"
        }`}
      >
        <Globe
          size={14}
          className={`ms-1.5 me-0.5 shrink-0 ${
            isDark ? "text-primary" : "text-primary"
          }`}
        />
        <button
          type="button"
          onClick={() => setLanguage("en")}
          aria-pressed={!isAr}
          className={`px-2 py-1 rounded-md text-xs font-heading font-bold border-none cursor-pointer transition-colors ${
            !isAr
              ? "bg-primary text-white"
              : isDark
                ? "bg-transparent text-sidebar-text hover:text-white"
                : "bg-transparent text-text-secondary hover:text-primary"
          }`}
        >
          EN
        </button>
        <button
          type="button"
          onClick={() => setLanguage("ar")}
          aria-pressed={isAr}
          className={`px-2 py-1 rounded-md text-xs font-heading font-bold border-none cursor-pointer transition-colors ${
            isAr
              ? "bg-primary text-white"
              : isDark
                ? "bg-transparent text-sidebar-text hover:text-white"
                : "bg-transparent text-text-secondary hover:text-primary"
          }`}
        >
          AR
        </button>
      </div>
    );
  };

  if (isAdmin) {
    return (
      <header
        className="box-border flex flex-row justify-between items-center px-4 md:px-8 h-[64px] bg-header-bg border-b border-border"
      >
        {/* Left: Title + Search */}
        <div className="flex flex-row items-center gap-4">
          <h2
            className="font-heading font-bold text-lg md:text-2xl leading-8 text-text-primary m-0"
            style={{ letterSpacing: "-0.24px" }}
          >
            {pageTitle}
          </h2>
          <div className="relative hidden md:block">
            <Search
              size={18}
              className="absolute start-3 top-1/2 -translate-y-1/2 text-admin-text-muted"
            />
            <input
              type="text"
              placeholder={t("nav.searchSystem")}
              className="w-[256px] h-8 ps-10 pe-4 py-1.5 font-heading font-normal text-[13px] leading-[17px] text-text-primary placeholder-admin-placeholder bg-admin-input border border-border rounded"
            />
          </div>
        </div>

        {/* Right: Language + Bell + Divider + User Dropdown */}
        <div className="flex flex-row items-center gap-2 md:gap-4">
          {renderLangToggle("dark")}
          <button className="p-2 bg-transparent border-none cursor-pointer">
            <Bell size={20} className="text-admin-accent" />
          </button>

          <div className="w-px h-8 hidden md:block" style={{ background: "#424754" }} />

          <div className="flex flex-row items-center gap-3 relative" ref={dropdownRef}>
            <button
              onClick={() => setDropdownOpen((p) => !p)}
              className="flex flex-row items-center gap-3 cursor-pointer bg-transparent border-none"
            >
              <div className="flex-col items-end text-right hidden md:flex">
                <span className="font-heading font-bold text-sm leading-5 text-white">
                  {user?.name || "Admin"}
                </span>
                <span className="font-heading font-normal text-[11px] leading-4 text-sidebar-text">
                  {t("nav.sysAdmin")}
                </span>
              </div>
              <div className="w-9 h-9 rounded-md bg-bg-light border border-border flex items-center justify-center overflow-hidden">
                <span className="text-white font-heading font-bold text-sm">
                  {user?.name?.charAt(0)?.toUpperCase() || "A"}
                </span>
              </div>
            </button>

            {dropdownOpen && (
              <div className="absolute end-0 top-full mt-2 w-48 bg-bg-light rounded-xl shadow-lg border border-border overflow-hidden z-50">
                <button
                  onClick={handleLogout}
                  className="flex items-center gap-3 w-full px-4 py-3 text-sm font-heading text-danger hover:bg-[rgba(255,255,255,0.05)] transition-colors bg-transparent border-none cursor-pointer text-start"
                >
                  <LogOut size={16} className="text-danger" />
                  {t("common.logout")}
                </button>
              </div>
            )}
          </div>
        </div>
      </header>
    );
  }

  if (role === "professor") {
    return (
      <header className="box-border flex flex-row justify-between items-center px-4 md:px-8 h-[64px] bg-header-bg border-b border-border">
        {/* Left: Hamburger + Search */}
        <div className="flex flex-row items-center gap-3">
          <button
            onClick={onMenuToggle}
            className="lg:hidden p-2 bg-transparent border-none cursor-pointer text-sidebar-text hover:text-white transition-colors"
          >
            <Menu size={20} />
          </button>
          <div className="relative hidden sm:block">
            <Search size={16} className="absolute start-3 top-1/2 -translate-y-1/2 text-sidebar-text" />
            <input
              type="text"
              placeholder={t("nav.searchFaculty")}
              className="w-[200px] md:w-[320px] h-9 ps-10 pe-4 py-2 font-heading font-normal text-[13px] leading-[17px] text-text-primary placeholder-text-muted bg-bg-page border border-border rounded-lg outline-none focus:border-primary transition-colors"
            />
          </div>
        </div>

        {/* Right: Language + Bell + User */}
        <div className="flex flex-row items-center gap-3 md:gap-5">
          {renderLangToggle("dark")}
          <div className="flex items-center gap-4">
            <button
              onClick={() => navigate(notificationsRoute)}
              className="relative p-2 rounded-full cursor-pointer bg-transparent border-none text-sidebar-text hover:text-white transition-colors"
            >
              <Bell size={20} />
            </button>
          </div>

          <div className="w-px h-8 bg-border hidden md:block" />

          <div className="flex flex-row items-center gap-3 relative" ref={dropdownRef}>
            <button
              onClick={() => setDropdownOpen((p) => !p)}
              className="flex flex-row items-center gap-3 cursor-pointer bg-transparent border-none"
            >
              <div className="flex-col items-end text-right hidden md:flex">
                <span className="font-heading font-bold text-sm leading-5 text-white">
                  {user?.name || user?.email || "Professor"}
                </span>
                <span className="font-heading font-normal text-[11px] leading-4 text-sidebar-text">
                  {t("nav.seniorFaculty")}
                </span>
              </div>
              <div className="w-9 h-9 rounded-md bg-bg-light border border-border flex items-center justify-center overflow-hidden">
                <span className="text-white font-heading font-bold text-sm">
                  {user?.name?.charAt(0)?.toUpperCase() || "AM"}
                </span>
              </div>
            </button>

            {dropdownOpen && (
              <div className="absolute end-0 top-full mt-2 w-48 bg-bg-light rounded-xl shadow-lg border border-border overflow-hidden z-50">
                <button
                  onClick={() => { setDropdownOpen(false); navigate(profileRoute); }}
                  className="flex items-center gap-3 w-full px-4 py-3 text-sm font-heading text-text-primary hover:bg-[rgba(255,255,255,0.05)] transition-colors bg-transparent border-none cursor-pointer text-start"
                >
                  <User size={16} className="text-primary" />
                  {t("common.profile")}
                </button>
                <div className="h-[1px] bg-border mx-3" />
                <button
                  onClick={handleLogout}
                  className="flex items-center gap-3 w-full px-4 py-3 text-sm font-heading text-danger hover:bg-[rgba(255,255,255,0.05)] transition-colors bg-transparent border-none cursor-pointer text-start"
                >
                  <LogOut size={16} className="text-danger" />
                  {t("common.logout")}
                </button>
              </div>
            )}
          </div>
        </div>
      </header>
    );
  }

  // Non-admin, non-professor header (student, advisor)
  return (
    <header className="flex flex-row justify-between items-center px-4 md:px-6 h-[64px] bg-header-bg border-b border-border">
      <div className="flex items-center gap-3">
        <button
          onClick={onMenuToggle}
          className="lg:hidden p-2 bg-transparent border-none cursor-pointer text-sidebar-text hover:text-white transition-colors"
        >
          <Menu size={20} />
        </button>
        <h2 className="font-heading font-bold text-lg md:text-2xl text-primary m-0">
          {pageTitle}
        </h2>
      </div>

      <div className="flex flex-row items-center gap-3 md:gap-4">
        {renderLangToggle("light")}
        <button
          onClick={() => navigate(notificationsRoute)}
          className="relative p-2 rounded-full cursor-pointer bg-transparent border-none"
        >
          <Bell size={20} color="#4F378A" />
        </button>

        <div className="relative" ref={dropdownRef}>
          <button
            onClick={() => setDropdownOpen((p) => !p)}
            className="flex items-center gap-2 cursor-pointer bg-transparent border-none"
          >
            <span className="font-heading text-sm text-text-secondary hidden sm:inline">{user?.name || "User"}</span>
            <div className="w-8 h-8 rounded-full border border-border bg-sidebar-text flex items-center justify-center overflow-hidden">
              <span className="text-sm text-primary font-semibold">
                {user?.name?.charAt(0)?.toUpperCase() || "U"}
              </span>
            </div>
          </button>

          {dropdownOpen && (
            <div className="absolute end-0 top-full mt-2 w-48 bg-white rounded-xl shadow-lg border border-border overflow-hidden z-50">
              <button
                onClick={() => { setDropdownOpen(false); navigate(profileRoute); }}
                className="flex items-center gap-3 w-full px-4 py-3 text-sm font-heading text-text-primary hover:bg-bg-light transition-colors bg-transparent border-none cursor-pointer text-start"
              >
                <User size={16} color="#4F378A" />
                {t("common.profile")}
              </button>
              <div className="h-[1px] bg-border mx-3" />
              <button
                onClick={handleLogout}
                className="flex items-center gap-3 w-full px-4 py-3 text-sm font-heading text-danger hover:bg-bg-light transition-colors bg-transparent border-none cursor-pointer text-start"
              >
                <LogOut size={16} color="#BA1A1A" />
                {t("common.logout")}
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default DashboardHeader;
