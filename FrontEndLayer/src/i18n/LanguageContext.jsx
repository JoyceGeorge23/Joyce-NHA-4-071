import { createContext, useContext, useState, useEffect, useCallback, useRef } from "react";
import { useSelector, useDispatch } from "react-redux";
import { fetchSettings, saveSettings } from "../store/settings/settingsThunks";
import { translations, SUPPORTED_LANGUAGES } from "./translations";

const LanguageContext = createContext(null);

const resolveKey = (obj, path) => {
  const parts = path.split(".");
  let cur = obj;
  for (const part of parts) {
    if (cur && typeof cur === "object" && part in cur) {
      cur = cur[part];
    } else {
      return undefined;
    }
  }
  return typeof cur === "string" ? cur : undefined;
};

const normalizeLang = (val) => (SUPPORTED_LANGUAGES.includes(val) ? val : "en");

export const LanguageProvider = ({ children }) => {
  const dispatch = useDispatch();
  const preferences = useSelector((s) => s.settings.preferences);
  const user = useSelector((s) => s.auth.user);
  const isAuthenticated = useSelector((s) => s.auth.isAuthenticated);
  const hasFetchedRef = useRef(false);

  const [language, setLanguageState] = useState(() => {
    const saved = localStorage.getItem("preferredLanguage");
    const initial = saved ? normalizeLang(saved) : "en";
    if (typeof document !== "undefined") {
      document.documentElement.lang = initial;
      document.documentElement.dir = initial === "ar" ? "rtl" : "ltr";
    }
    return initial;
  });

  useEffect(() => {
    if (isAuthenticated && user?.role === "student" && !preferences && !hasFetchedRef.current) {
      hasFetchedRef.current = true;
      dispatch(fetchSettings());
    }
    if (!isAuthenticated) {
      hasFetchedRef.current = false;
    }
  }, [isAuthenticated, user?.role, preferences, dispatch]);

  useEffect(() => {
    const storedLocal = localStorage.getItem("preferredLanguage");
    if (
      !storedLocal &&
      preferences?.preferredLanguage &&
      SUPPORTED_LANGUAGES.includes(preferences.preferredLanguage)
    ) {
      setLanguageState(preferences.preferredLanguage);
      localStorage.setItem("preferredLanguage", preferences.preferredLanguage);
    }
  }, [preferences?.preferredLanguage]);

  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = language === "ar" ? "rtl" : "ltr";
  }, [language]);

  const setLanguage = useCallback(
    (lang) => {
      const next = normalizeLang(lang);
      setLanguageState(next);
      localStorage.setItem("preferredLanguage", next);
      document.documentElement.lang = next;
      document.documentElement.dir = next === "ar" ? "rtl" : "ltr";
      if (isAuthenticated && user?.role === "student") {
        dispatch(saveSettings({ preferredLanguage: next }));
      }
    },
    [isAuthenticated, user?.role, dispatch]
  );

  const t = useCallback(
    (key, vars = {}) => {
      const template =
        resolveKey(translations[language], key) ??
        resolveKey(translations.en, key) ??
        key;
      if (!vars || typeof template !== "string") return template;
      return template.replace(/\{(\w+)\}/g, (_, name) =>
        vars[name] !== undefined && vars[name] !== null ? String(vars[name]) : ""
      );
    },
    [language]
  );

  return (
    <LanguageContext.Provider
      value={{
        language,
        setLanguage,
        isRtl: language === "ar",
        t,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error("useLanguage must be used within a LanguageProvider");
  }
  return ctx;
};
