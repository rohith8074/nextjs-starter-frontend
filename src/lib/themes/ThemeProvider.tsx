"use client";

import { createContext, useContext, useEffect, useState, useCallback } from "react";
import { themes, defaultTheme, type Theme } from "./registry";

const STORAGE_KEY = "ui-theme";
const CUSTOM_KEY  = "ui-custom-themes";

type ThemeContextType = {
  current:          Theme;
  allThemes:        Theme[];
  setTheme:         (id: string) => void;
  addCustomTheme:   (theme: Theme) => void;
  deleteCustomTheme:(id: string) => void;
};

const ThemeContext = createContext<ThemeContextType>({
  current:          defaultTheme,
  allThemes:        themes,
  setTheme:         () => {},
  addCustomTheme:   () => {},
  deleteCustomTheme:() => {},
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [currentId,    setCurrentId]    = useState("default");
  const [customThemes, setCustomThemes] = useState<Theme[]>([]);

  // Restore saved theme + custom themes on mount
  useEffect(() => {
    const savedId = localStorage.getItem(STORAGE_KEY) ?? "default";
    const savedCustom: Theme[] = JSON.parse(localStorage.getItem(CUSTOM_KEY) ?? "[]");

    setCustomThemes(savedCustom);

    const all = [...themes, ...savedCustom];
    const found = all.find(t => t.id === savedId) ?? defaultTheme;
    applyThemeVars(found);
    setCurrentId(found.id);
  }, []);

  const setTheme = useCallback((id: string) => {
    const all = [...themes, ...customThemes];
    const found = all.find(t => t.id === id) ?? defaultTheme;
    applyThemeVars(found);
    setCurrentId(id);
    localStorage.setItem(STORAGE_KEY, id);
  }, [customThemes]);

  const addCustomTheme = useCallback((theme: Theme) => {
    setCustomThemes(prev => {
      const updated = [...prev.filter(t => t.id !== theme.id), theme];
      localStorage.setItem(CUSTOM_KEY, JSON.stringify(updated));
      return updated;
    });
    applyThemeVars(theme);
    setCurrentId(theme.id);
    localStorage.setItem(STORAGE_KEY, theme.id);
  }, []);

  const deleteCustomTheme = useCallback((id: string) => {
    setCustomThemes(prev => {
      const updated = prev.filter(t => t.id !== id);
      localStorage.setItem(CUSTOM_KEY, JSON.stringify(updated));
      return updated;
    });
    // Fall back to default if active theme was deleted
    setCurrentId(prev => {
      if (prev === id) {
        applyThemeVars(defaultTheme);
        localStorage.setItem(STORAGE_KEY, "default");
        return "default";
      }
      return prev;
    });
  }, []);

  const allThemes   = [...themes, ...customThemes];
  const currentTheme = allThemes.find(t => t.id === currentId) ?? defaultTheme;

  return (
    <ThemeContext.Provider value={{ current: currentTheme, allThemes, setTheme, addCustomTheme, deleteCustomTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export const useTheme = () => useContext(ThemeContext);

function applyThemeVars(theme: Theme) {
  const root = document.documentElement;
  root.setAttribute("data-theme", theme.id);
  Object.entries(theme.vars).forEach(([key, value]) => {
    root.style.setProperty(key, value);
  });
}
