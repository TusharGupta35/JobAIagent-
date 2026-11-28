"use client";

import { createContext, useContext, useEffect, useState } from "react";

export type ThemeId = "cyan" | "violet" | "crimson" | "titanium";
export type LayoutMode = "sidebar" | "topbar";

export const THEMES: Array<{ id: ThemeId; label: string; swatch: string }> = [
  { id: "cyan", label: "Abyssal Cyan", swatch: "#06b6d4" },
  { id: "violet", label: "Royal Obsidian", swatch: "#8b5cf6" },
  { id: "crimson", label: "Crimson Carbon", swatch: "#f43f5e" },
  { id: "titanium", label: "Titanium Slate", swatch: "#38bdf8" },
];

interface ThemeContextValue {
  theme: ThemeId;
  setTheme: (t: ThemeId) => void;
  layout: LayoutMode;
  setLayout: (l: LayoutMode) => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: "cyan",
  setTheme: () => {},
  layout: "sidebar",
  setLayout: () => {},
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<ThemeId>("cyan");
  const [layout, setLayoutState] = useState<LayoutMode>("sidebar");

  useEffect(() => {
    const savedTheme = localStorage.getItem("jh_theme") as ThemeId | null;
    const savedLayout = localStorage.getItem("jh_layout") as LayoutMode | null;
    if (savedTheme && THEMES.some((t) => t.id === savedTheme)) {
      setThemeState(savedTheme);
      document.documentElement.setAttribute("data-theme", savedTheme);
    } else {
      document.documentElement.setAttribute("data-theme", "cyan");
    }
    if (savedLayout === "sidebar" || savedLayout === "topbar") {
      setLayoutState(savedLayout);
    }
  }, []);

  function setTheme(next: ThemeId) {
    setThemeState(next);
    localStorage.setItem("jh_theme", next);
    document.documentElement.setAttribute("data-theme", next);
  }

  function setLayout(next: LayoutMode) {
    setLayoutState(next);
    localStorage.setItem("jh_layout", next);
  }

  return (
    <ThemeContext.Provider value={{ theme, setTheme, layout, setLayout }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
