"use client";

import { createContext, useContext, useEffect, useState, useCallback } from "react";
import { themes, defaultTheme, type Theme } from "./registry";
import { generateThemeVars } from "./utils";

const STORAGE_KEY = "ui-theme";
const CUSTOM_KEY  = "ui-custom-themes";
const DELETED_KEY = "ui-deleted-themes";
const DARK_KEY    = "ui-theme-dark";

const BUILTIN_IDS = new Set(themes.map(t => t.id));

// Merge built-in presets with user customisations:
// - a custom theme sharing a built-in id OVERRIDES that preset (in-place edits)
// - ids in `deleted` are hidden from the list
// - remaining customs are appended as brand-new themes
function mergeThemes(custom: Theme[], deleted: string[]): Theme[] {
  const overrides = new Map(custom.map(t => [t.id, t]));
  const deletedSet = new Set(deleted);

  const base = themes
    .filter(t => !deletedSet.has(t.id))
    .map(t => overrides.get(t.id) ?? t);

  const pureCustom = custom.filter(t => !BUILTIN_IDS.has(t.id) && !deletedSet.has(t.id));

  return [...base, ...pureCustom];
}

type ThemeContextType = {
  current:          Theme;
  allThemes:        Theme[];
  setTheme:         (id: string) => void;
  addCustomTheme:   (theme: Theme) => void;
  deleteCustomTheme:(id: string) => void;
  updateThemePreview:(options: Partial<Theme>) => void;
  resetThemePreview:() => void;
};

const ThemeContext = createContext<ThemeContextType>({
  current:          defaultTheme,
  allThemes:        themes,
  setTheme:         () => {},
  addCustomTheme:   () => {},
  deleteCustomTheme:() => {},
  updateThemePreview:() => {},
  resetThemePreview:() => {},
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [currentId,    setCurrentId]    = useState("default");
  const [customThemes, setCustomThemes] = useState<Theme[]>([]);
  const [deletedIds,   setDeletedIds]   = useState<string[]>([]);
  const [previewTheme, setPreviewTheme] = useState<Theme | null>(null);

  // Restore saved theme + custom themes on mount
  useEffect(() => {
    const savedId = localStorage.getItem(STORAGE_KEY) ?? "default";
    const savedCustom: Theme[] = JSON.parse(localStorage.getItem(CUSTOM_KEY) ?? "[]");
    const savedDeleted: string[] = JSON.parse(localStorage.getItem(DELETED_KEY) ?? "[]");

    setCustomThemes(savedCustom);
    setDeletedIds(savedDeleted);

    const all = mergeThemes(savedCustom, savedDeleted);
    const found = all.find(t => t.id === savedId) ?? defaultTheme;
    applyThemeVars(found);
    setCurrentId(found.id);
  }, []);

  // System dark theme preference tracking
  useEffect(() => {
    const all = mergeThemes(customThemes, deletedIds);
    const activeTheme = previewTheme || all.find(t => t.id === currentId) || defaultTheme;

    if (activeTheme.mode !== "system") return;

    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
    const listener = () => {
      applyThemeVars(activeTheme);
    };

    mediaQuery.addEventListener("change", listener);
    return () => mediaQuery.removeEventListener("change", listener);
  }, [currentId, customThemes, deletedIds, previewTheme]);

  const setTheme = useCallback((id: string) => {
    const all = mergeThemes(customThemes, deletedIds);
    const found = all.find(t => t.id === id) ?? defaultTheme;
    applyThemeVars(found);
    setCurrentId(id);
    setPreviewTheme(null);
    localStorage.setItem(STORAGE_KEY, id);
  }, [customThemes, deletedIds]);

  const addCustomTheme = useCallback((theme: Theme) => {
    setCustomThemes(prev => {
      const updated = [...prev.filter(t => t.id !== theme.id), theme];
      localStorage.setItem(CUSTOM_KEY, JSON.stringify(updated));
      return updated;
    });
    // Saving a theme (incl. an edited built-in) un-hides it if it was deleted
    setDeletedIds(prev => {
      if (!prev.includes(theme.id)) return prev;
      const updated = prev.filter(d => d !== theme.id);
      localStorage.setItem(DELETED_KEY, JSON.stringify(updated));
      return updated;
    });
    applyThemeVars(theme);
    setCurrentId(theme.id);
    setPreviewTheme(null);
    localStorage.setItem(STORAGE_KEY, theme.id);
  }, []);

  const deleteCustomTheme = useCallback((id: string) => {
    // Drop any custom theme / built-in override with this id
    setCustomThemes(prev => {
      const updated = prev.filter(t => t.id !== id);
      localStorage.setItem(CUSTOM_KEY, JSON.stringify(updated));
      return updated;
    });
    // Built-in presets can't be removed from the registry, so mark them hidden
    if (BUILTIN_IDS.has(id)) {
      setDeletedIds(prev => {
        const updated = prev.includes(id) ? prev : [...prev, id];
        localStorage.setItem(DELETED_KEY, JSON.stringify(updated));
        return updated;
      });
    }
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

  // Live customizer preview methods (transient adjustments in UI before saving)
  const updateThemePreview = useCallback((options: Partial<Theme>) => {
    const all = mergeThemes(customThemes, deletedIds);
    const base = all.find(t => t.id === currentId) || defaultTheme;
    
    // Construct preview theme configuration
    const merged: Theme = {
      ...base,
      ...options,
      // Merge style record variables
      vars: {
        ...base.vars,
        ...(options.vars || {})
      }
    };

    setPreviewTheme(merged);
    applyThemeVars(merged);
  }, [currentId, customThemes, deletedIds]);

  const resetThemePreview = useCallback(() => {
    setPreviewTheme(null);
    const all = mergeThemes(customThemes, deletedIds);
    const found = all.find(t => t.id === currentId) ?? defaultTheme;
    applyThemeVars(found);
  }, [currentId, customThemes, deletedIds]);

  const allThemes   = mergeThemes(customThemes, deletedIds);
  const currentTheme = previewTheme || allThemes.find(t => t.id === currentId) || defaultTheme;

  return (
    <ThemeContext.Provider value={{
      current: currentTheme,
      allThemes,
      setTheme,
      addCustomTheme,
      deleteCustomTheme,
      updateThemePreview,
      resetThemePreview
    }}>
      {children}
    </ThemeContext.Provider>
  );
}

export const useTheme = () => useContext(ThemeContext);

function applyThemeVars(theme: Theme) {
  if (typeof window === "undefined") return;
  const root = document.documentElement;
  
  // Set global theme data selector
  root.setAttribute("data-theme", theme.id);

  // Dynamic App Title
  const titleVal = theme.brandName || theme.label || "Lyzr AI";
  document.title = `${titleVal} | Lyzr AI Enterprise`;

  // Dynamic Favicon Override
  const faviconUrl = theme.faviconUrl || "/favicon.ico";
  let link = document.querySelector("link[rel~='icon']") as HTMLLinkElement;
  if (!link) {
    link = document.createElement("link");
    link.rel = "icon";
    document.getElementsByTagName("head")[0].appendChild(link);
  }
  link.href = faviconUrl;

  // Generate detailed dynamic corporate variables
  const computed = generateThemeVars(theme);

  // Inject generated custom properties
  Object.entries(computed).forEach(([key, value]) => {
    root.style.setProperty(key, value);
  });

  // Inject any direct registry overrides
  if (theme.vars) {
    Object.entries(theme.vars).forEach(([key, value]) => {
      root.style.setProperty(key, value);
    });
  }

  // Handle Dark / Light / System Mode class toggle
  const isDark = 
    theme.mode === "dark" || 
    (theme.mode === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);

  if (isDark) {
    root.classList.add("dark");
  } else {
    root.classList.remove("dark");
  }

  try {
    localStorage.setItem(DARK_KEY, isDark ? "1" : "0");
  } catch {}
}
