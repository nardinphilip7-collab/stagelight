"use client";

import { useEffect, useState } from "react";
import { Sun, Moon } from "lucide-react";

/**
 * Sun/Moon theme toggle. Flips the `theme-light` class on <html>,
 * persists the choice to localStorage (`sl_theme`), and stays in sync
 * with the no-flash boot script in layout.tsx.
 */
export function ThemeToggle({ className = "" }: { className?: string }) {
  const [mounted, setMounted] = useState(false);
  const [light, setLight] = useState(false);

  useEffect(() => {
    setMounted(true);
    setLight(document.documentElement.classList.contains("theme-light"));
  }, []);

  function toggle() {
    const next = !light;
    setLight(next);
    document.documentElement.classList.toggle("theme-light", next);
    try {
      localStorage.setItem("sl_theme", next ? "light" : "dark");
    } catch {
      /* ignore */
    }
  }

  // Avoid hydration mismatch: reserve space, render icon only once mounted.
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={light ? "Switch to dark theme" : "Switch to light theme"}
      title={light ? "Switch to dark theme" : "Switch to light theme"}
      className={`flex items-center justify-center w-9 h-9 rounded-full transition-colors text-[var(--as-text-muted)] hover:text-[var(--as-text)] hover:bg-[rgb(var(--as-fg-rgb)/0.06)] ${className}`}
    >
      {mounted && (light ? <Moon className="w-[18px] h-[18px]" /> : <Sun className="w-[18px] h-[18px]" />)}
    </button>
  );
}
