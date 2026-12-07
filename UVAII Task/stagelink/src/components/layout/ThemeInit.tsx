"use client";

import { useEffect } from "react";

/**
 * Forces the bright `theme-light` class on <html> after hydration.
 * The app is light-only; this guards against hydration wiping the class set
 * by the inline boot script in layout.tsx.
 */
export function ThemeInit() {
  useEffect(() => {
    document.documentElement.classList.add("theme-light");
  }, []);

  return null;
}
