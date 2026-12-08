"use client";

import { useEffect, useState } from "react";
import type { Locale } from "../lib/knowledge";

const preferenceKey = "talatai-theme";
const mediaQuery = "(prefers-color-scheme: dark)";

export function ThemeToggle({locale}: {locale: Locale}) {
  const [dark, setDark] = useState(false);
  useEffect(() => {
    const media = matchMedia(mediaQuery);
    const sync = () => {
      let preference: string | null = null;
      try { preference = localStorage.getItem(preferenceKey); } catch { }
      const theme = preference === "dark" || preference === "light" ? preference : media.matches ? "dark" : "light";
      document.documentElement.dataset.theme = theme;
      setDark(theme === "dark");
    };
    sync();
    media.addEventListener("change", sync);
    window.addEventListener("storage", sync);
    return () => { media.removeEventListener("change", sync); window.removeEventListener("storage", sync); };
  }, []);

  function toggle() {
    const theme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = theme;
    setDark(theme === "dark");
    try { localStorage.setItem(preferenceKey, theme); } catch { }
  }

  return <button className="theme-toggle" type="button" data-theme-toggle onClick={toggle}
    aria-label={locale === "ar" ? "المظهر الداكن" : "Dark theme"} aria-pressed={dark}>
    <span className="theme-glyph" aria-hidden="true" />
  </button>;
}
