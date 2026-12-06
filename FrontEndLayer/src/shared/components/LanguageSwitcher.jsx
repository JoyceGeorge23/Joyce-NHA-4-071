import { useState, useEffect, useRef } from "react";
import { Globe, Check } from "lucide-react";
import { useLanguage } from "../../i18n/LanguageContext";

const LANGUAGE_OPTIONS = [
  { code: "en", short: "EN", label: "English" },
  { code: "ar", short: "عربي", label: "العربية" },
  { code: "fr", short: "FR", label: "Français" },
];

const LanguageSwitcher = () => {
  const { language, setLanguage, t } = useLanguage();
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  const current = LANGUAGE_OPTIONS.find((opt) => opt.code === language) || LANGUAGE_OPTIONS[0];

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={t("auth.switchLanguage")}
        title={t("auth.switchLanguage")}
        className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[#CBC4D2] bg-[#FDF7FF] hover:border-[#4F378A] text-[#4F378A] font-['Hanken_Grotesk'] font-semibold text-xs cursor-pointer transition-colors"
      >
        <Globe size={16} />
        <span>{current.short}</span>
      </button>

      {open && (
        <div className="absolute end-0 top-full mt-2 w-36 bg-white border border-[#E6E0E9] rounded-xl shadow-lg overflow-hidden z-50">
          {LANGUAGE_OPTIONS.map((opt) => {
            const active = opt.code === language;
            return (
              <button
                key={opt.code}
                type="button"
                onClick={() => {
                  setLanguage(opt.code);
                  setOpen(false);
                }}
                className={`flex items-center justify-between w-full px-3.5 py-2.5 text-sm font-['Hanken_Grotesk'] border-none cursor-pointer transition-colors text-start ${
                  active
                    ? "bg-[#4F378A]/10 text-[#4F378A] font-semibold"
                    : "bg-white text-[#1D1B20] hover:bg-[#F2ECF4]"
                }`}
              >
                <span>{opt.label}</span>
                {active && <Check size={14} className="text-[#4F378A]" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default LanguageSwitcher;
