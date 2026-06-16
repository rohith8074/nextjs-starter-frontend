"use client";

import { useState, useEffect, useRef } from "react";
import {
  Settings, Check, X, Palette, Plus, Pencil,
  Sliders, Layout, Type, Navigation as NavIcon, Glasses, EyeOff,
  RefreshCw, Send, LayoutGrid, CheckSquare,
  Upload, ImageIcon, Loader2, Trash2, Eye, Shield
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useTheme } from "@/lib/themes/ThemeProvider";
import type { Theme } from "@/lib/themes/registry";
import { generateThemeVars } from "@/lib/themes/utils";
import { pageRoutes } from "@/config/nav";
import { optionPill, tabButton, actionButton, themeCard } from "@/lib/variants";

const RADIUS_OPTIONS = [
  { label: "Sharp",  value: "0rem" },
  { label: "Slight", value: "0.25rem" },
  { label: "Medium", value: "0.5rem"  },
  { label: "Round",  value: "1.0rem"    },
];

const FONT_OPTIONS: { label: string; value: Theme["fontFamily"] }[] = [
  { label: "Inter (Modern SaaS)", value: "Inter" },
  { label: "Segoe UI (Microsoft)", value: "Segoe UI" },
  { label: "Roboto (Google)", value: "Roboto" },
  { label: "IBM Plex (Technical)", value: "IBM Plex Sans" },
  { label: "System Default", value: "System-UI" },
];

const DENSITY_OPTIONS: { label: string; value: Theme["density"] }[] = [
  { label: "Compact (Data-Dense)", value: "compact" },
  { label: "Comfortable (Standard)", value: "comfortable" },
  { label: "Spacious (Relaxed)", value: "spacious" },
];

const MOTION_OPTIONS: { label: string; value: Theme["motion"] }[] = [
  { label: "None (Instant)", value: "none" },
  { label: "Reduced Motion", value: "reduced" },
  { label: "Standard Transitions", value: "normal" },
  { label: "Premium Cinematic", value: "premium" },
];

const SIDEBAR_WIDTH_OPTIONS: { label: string; value: Required<Theme>["sidebarWidth"] }[] = [
  { label: "Narrow (220px)", value: "narrow" },
  { label: "Standard (272px)", value: "standard" },
  { label: "Wide (320px)", value: "wide" },
];

const SIDEBAR_GAP_OPTIONS: { label: string; value: Required<Theme>["sidebarItemGap"] }[] = [
  { label: "Dense (2px)", value: "dense" },
  { label: "Standard (4px)", value: "standard" },
  { label: "Relaxed (8px)", value: "relaxed" },
];

const SIDEBAR_POSITION_OPTIONS: { label: string; value: Required<Theme>["sidebarPosition"] }[] = [
  { label: "Left navigation", value: "left" },
  { label: "Right navigation", value: "right" },
];

const SIDEBAR_COLLAPSE_OPTIONS: { label: string; value: Required<Theme>["sidebarCollapsible"] }[] = [
  { label: "Offcanvas (Hide)", value: "offcanvas" },
  { label: "Icon-only (Dock)", value: "icon" },
  { label: "None (Static)", value: "none" },
];

const SIDEBAR_VARIANT_OPTIONS: { label: string; value: Required<Theme>["sidebarVariantPref"] }[] = [
  { label: "Standard Flat", value: "sidebar" },
  { label: "Floating Card", value: "floating" },
  { label: "Inset rounded", value: "inset" },
];

const FONT_SCALE_OPTIONS: { label: string; value: Required<Theme>["uiFontScale"] }[] = [
  { label: "Compact (13px)", value: "compact" },
  { label: "Default (14px)", value: "default" },
  { label: "Large (16px)", value: "large" },
  { label: "Extra Large (18px)", value: "xl" },
];

const HEADING_FONT_OPTIONS: { label: string; value: Required<Theme>["headingFontToggle"] }[] = [
  { label: "Editorial Serif", value: "serif" },
  { label: "Strict Sans-Serif", value: "sans" },
];

const MAX_WIDTH_OPTIONS: { label: string; value: Required<Theme>["contentMaxWidth"] }[] = [
  { label: "Narrow (900px)", value: "narrow" },
  { label: "Standard (1050px)", value: "standard" },
  { label: "Wide (1400px)", value: "wide" },
  { label: "Full Width (100%)", value: "full" },
];

const SHADOW_OPTIONS: { label: string; value: Required<Theme>["cardShadow"] }[] = [
  { label: "None (Flat)", value: "none" },
  { label: "Subtle", value: "subtle" },
  { label: "Elevated", value: "elevated" },
  { label: "Dramatic Premium", value: "dramatic" },
];

const BORDER_OPTIONS: { label: string; value: Required<Theme>["cardBorder"] }[] = [
  { label: "None (Borderless)", value: "none" },
  { label: "Subtle lines", value: "subtle" },
  { label: "Visible solid", value: "visible" },
];

const FOCUS_RING_OPTIONS: { label: string; value: Required<Theme>["focusRingStyle"] }[] = [
  { label: "Default Ring", value: "ring" },
  { label: "Outline", value: "outline" },
  { label: "Underline glow", value: "underline" },
  { label: "None", value: "none" },
];

const SCROLLBAR_OPTIONS: { label: string; value: Required<Theme>["scrollbarStyle"] }[] = [
  { label: "Thin minimalist", value: "thin" },
  { label: "OS default scroll", value: "auto" },
  { label: "Hidden overlay", value: "hidden" },
];


export default function SettingsPage() {
  const {
    current,
    allThemes,
    setTheme,
    addCustomTheme,
    deleteCustomTheme,
    updateThemePreview,
    resetThemePreview
  } = useTheme();

  const [activeTab, setActiveTab] = useState<"colors" | "typography" | "layout" | "navigation" | "accessibility" | "brand">("colors");
  const [showForm, setShowForm] = useState(false);
  const [editingTheme, setEditingTheme] = useState<Theme | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  // Local customize form state supporting all variables
  const [form, setForm] = useState({
    name:             "",
    logoUrl:          "" as string,
    primaryHex:       "#7B4A24",
    sidebarHex:       "#2C1E14",
    accentHex:        "#A65A2C",
    gradientEndHex:   "#A65A2C",
    successHex:       "#16A34A",
    warningHex:       "#F59E0B",
    errorHex:         "#DC2626",
    infoHex:          "#0EA5E9",
    backgroundHex:    "#FAF7F5",
    cardHex:          "#FFFFFF",
    borderHex:        "#E7DED4",
    textPrimaryHex:   "#2E1F16",
    textSecondaryHex: "#8A7B6C",
    fontFamily:       "Inter" as Theme["fontFamily"],
    density:          "comfortable" as Theme["density"],
    sidebarVariant:   "dark" as Theme["sidebarVariant"],
    motion:           "normal" as Theme["motion"],
    mode:             "light" as Theme["mode"],
    radius:           "1.0rem",

    // Extended Customizations
    hiddenPages:      [] as string[],
    defaultRoute:     "/",
    sidebarWidth:     "standard" as Required<Theme>["sidebarWidth"],
    sidebarWidthPx:   272,
    sidebarItemGap:   "standard" as Required<Theme>["sidebarItemGap"],
    sidebarItemGapPx: 4,
    sidebarPosition:  "left" as Required<Theme>["sidebarPosition"],
    sidebarCollapsible: "offcanvas" as Required<Theme>["sidebarCollapsible"],
    sidebarVariantPref: "sidebar" as Required<Theme>["sidebarVariantPref"],
    uiFontScale:      "default" as Required<Theme>["uiFontScale"],
    headingFontToggle: "serif" as Required<Theme>["headingFontToggle"],
    contentMaxWidth:  "standard" as Required<Theme>["contentMaxWidth"],
    cardShadow:       "subtle" as Required<Theme>["cardShadow"],
    cardBorder:       "subtle" as Required<Theme>["cardBorder"],
    highContrast:     false,
    brandName:        "",
    faviconUrl:       "",
    welcomeMessage:   "Consultant",
    sectionOrder:     ["top", "journeys", "jira", "tools"] as string[],
    focusRingStyle:   "ring" as Required<Theme>["focusRingStyle"],
    scrollbarStyle:   "thin" as Required<Theme>["scrollbarStyle"],
  });

  const [nameError, setNameError] = useState("");
  const [logoUploading, setLogoUploading] = useState(false);
  const [logoError, setLogoError] = useState("");
  const logoInputRef = useRef<HTMLInputElement>(null);

  // Sync form when active theme or editing target shifts
  const syncFormFromTheme = (theme: Theme) => {
    setForm({
      name:             theme.label,
      logoUrl:          theme.logoUrl || "",
      primaryHex:       theme.primaryHex,
      sidebarHex:       theme.sidebarHex,
      accentHex:        theme.accentHex || theme.primaryHex,
      gradientEndHex:   theme.gradientEndHex || theme.primaryHex,
      successHex:       theme.successHex || "#16A34A",
      warningHex:       theme.warningHex || "#F59E0B",
      errorHex:         theme.errorHex || "#DC2626",
      infoHex:          theme.infoHex || "#0EA5E9",
      backgroundHex:    theme.backgroundHex || "#FAF7F5",
      cardHex:          theme.cardHex || "#FFFFFF",
      borderHex:        theme.borderHex || "#E7DED4",
      textPrimaryHex:   theme.textPrimaryHex || "#2E1F16",
      textSecondaryHex: theme.textSecondaryHex || "#8A7B6C",
      fontFamily:       theme.fontFamily || "Inter",
      density:          theme.density || "comfortable",
      sidebarVariant:   theme.sidebarVariant || "dark",
      motion:           theme.motion || "normal",
      mode:             theme.mode || "light",
      radius:           theme.radius || "1.0rem",

      // Extended Layout
      hiddenPages:      theme.hiddenPages || [],
      defaultRoute:     theme.defaultRoute || "/",
      sidebarWidth:     theme.sidebarWidth || "standard",
      sidebarWidthPx:   theme.sidebarWidthPx || 272,
      sidebarItemGap:   theme.sidebarItemGap || "standard",
      sidebarItemGapPx: theme.sidebarItemGapPx ?? (theme.sidebarItemGap === "dense" ? 2 : theme.sidebarItemGap === "relaxed" ? 8 : 4),
      sidebarPosition:  theme.sidebarPosition || "left",
      sidebarCollapsible: theme.sidebarCollapsible || "offcanvas",
      sidebarVariantPref: theme.sidebarVariantPref || "sidebar",
      uiFontScale:      theme.uiFontScale || "default",
      headingFontToggle: theme.headingFontToggle || "serif",
      contentMaxWidth:  theme.contentMaxWidth || "standard",
      cardShadow:       theme.cardShadow || "subtle",
      cardBorder:       theme.cardBorder || "subtle",
      highContrast:     theme.highContrast || false,
      brandName:        theme.brandName || "",
      faviconUrl:       theme.faviconUrl || "",
      welcomeMessage:   theme.welcomeMessage || "Consultant",
      sectionOrder:     theme.sectionOrder || ["top", "journeys", "jira", "tools"],
      focusRingStyle:   theme.focusRingStyle || "ring",
      scrollbarStyle:   theme.scrollbarStyle || "thin",
    });
  };

  // On mount hydrate form
  useEffect(() => {
    if (current) {
      syncFormFromTheme(current);
    }
  }, [current]);

  // Handle transient edits in form state and pipe to the active preview
  const handleFormChange = (updates: Partial<typeof form>) => {
    const updatedForm = { ...form, ...updates };
    setForm(updatedForm);
    
    // Convert form options to Theme variables
    updateThemePreview({
      ...editingTheme,
      label:            updatedForm.name,
      logoUrl:          updatedForm.logoUrl || undefined,
      primaryHex:       updatedForm.primaryHex,
      sidebarHex:       updatedForm.sidebarHex,
      accentHex:        updatedForm.accentHex,
      gradientEndHex:   updatedForm.gradientEndHex,
      successHex:       updatedForm.successHex,
      warningHex:       updatedForm.warningHex,
      errorHex:         updatedForm.errorHex,
      infoHex:          updatedForm.infoHex,
      backgroundHex:    updatedForm.backgroundHex,
      cardHex:          updatedForm.cardHex,
      borderHex:        updatedForm.borderHex,
      textPrimaryHex:   updatedForm.textPrimaryHex,
      textSecondaryHex: updatedForm.textSecondaryHex,
      fontFamily:       updatedForm.fontFamily,
      density:          updatedForm.density,
      sidebarVariant:   updatedForm.sidebarVariant,
      motion:           updatedForm.motion,
      mode:             updatedForm.mode,
      radius:           updatedForm.radius,

      // new options
      hiddenPages:      updatedForm.hiddenPages,
      defaultRoute:     updatedForm.defaultRoute,
      sidebarWidth:     updatedForm.sidebarWidth,
      sidebarWidthPx:   updatedForm.sidebarWidthPx,
      sidebarItemGap:   updatedForm.sidebarItemGap,
      sidebarItemGapPx: updatedForm.sidebarItemGapPx,
      sidebarPosition:  updatedForm.sidebarPosition,
      sidebarCollapsible: updatedForm.sidebarCollapsible,
      sidebarVariantPref: updatedForm.sidebarVariantPref,
      uiFontScale:      updatedForm.uiFontScale,
      headingFontToggle: updatedForm.headingFontToggle,
      contentMaxWidth:  updatedForm.contentMaxWidth,
      cardShadow:       updatedForm.cardShadow,
      cardBorder:       updatedForm.cardBorder,
      highContrast:     updatedForm.highContrast,
      brandName:        updatedForm.brandName || undefined,
      faviconUrl:       updatedForm.faviconUrl || undefined,
      welcomeMessage:   updatedForm.welcomeMessage,
      sectionOrder:     updatedForm.sectionOrder,
      focusRingStyle:   updatedForm.focusRingStyle,
      scrollbarStyle:   updatedForm.scrollbarStyle,
    });
  };

  const handleLogoUpload = async (file: File) => {
    setLogoError("");
    setLogoUploading(true);
    try {
      const body = new FormData();
      body.append("logo", file);
      body.append("name", form.name || "brand");

      const res = await fetch("/api/upload-logo", { method: "POST", body });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Upload failed");

      handleFormChange({ logoUrl: data.url });

      // Immediate auto-persist logo URL
      if (editingTheme) {
        const id = editingTheme.id;
        const trimmed = (form.name || editingTheme.label).trim();
        const uploadedBase = {
          ...editingTheme,
          id,
          label:            trimmed,
          initials:         trimmed.slice(0, 2).toUpperCase(),
          logoUrl:          data.url,
          primaryHex:       form.primaryHex,
          sidebarHex:       form.sidebarHex,
          accentHex:        form.accentHex,
          gradientEndHex:   form.gradientEndHex,
          successHex:       form.successHex,
          warningHex:       form.warningHex,
          errorHex:         form.errorHex,
          infoHex:          form.infoHex,
          backgroundHex:    form.backgroundHex,
          cardHex:          form.cardHex,
          borderHex:        form.borderHex,
          textPrimaryHex:   form.textPrimaryHex,
          textSecondaryHex: form.textSecondaryHex,
          fontFamily:       form.fontFamily,
          density:          form.density,
          sidebarVariant:   form.sidebarVariant,
          motion:           form.motion,
          mode:             form.mode,
          radius:           form.radius,
          hiddenPages:      form.hiddenPages,
          defaultRoute:     form.defaultRoute,
          sidebarWidth:     form.sidebarWidth,
          sidebarWidthPx:   form.sidebarWidthPx,
          sidebarItemGap:   form.sidebarItemGap,
          sidebarItemGapPx: form.sidebarItemGapPx,
          sidebarPosition:  form.sidebarPosition,
          sidebarCollapsible: form.sidebarCollapsible,
          sidebarVariantPref: form.sidebarVariantPref,
          uiFontScale:      form.uiFontScale,
          headingFontToggle: form.headingFontToggle,
          contentMaxWidth:  form.contentMaxWidth,
          cardShadow:       form.cardShadow,
          cardBorder:       form.cardBorder,
          highContrast:     form.highContrast,
          brandName:        form.brandName || undefined,
          faviconUrl:       form.faviconUrl || undefined,
          welcomeMessage:   form.welcomeMessage,
          sectionOrder:     form.sectionOrder,
          focusRingStyle:   form.focusRingStyle,
          scrollbarStyle:   form.scrollbarStyle,
        };
        addCustomTheme({ ...uploadedBase, vars: generateThemeVars(uploadedBase) });
      }
    } catch (err) {
      setLogoError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setLogoUploading(false);
      if (logoInputRef.current) logoInputRef.current.value = "";
    }
  };

  const handleEdit = (theme: Theme) => {
    setEditingTheme(theme);
    syncFormFromTheme(theme);
    setShowForm(true);
    setNameError("");
    updateThemePreview(theme);
  };

  const resetForm = () => {
    syncFormFromTheme(current);
    setShowForm(false);
    setEditingTheme(null);
    setNameError("");
    resetThemePreview();
  };

  const handleSave = () => {
    const trimmed = form.name.trim();
    if (!trimmed) { setNameError("Name is required"); return; }

    const nameConflict = allThemes.some(
      t => t.label.toLowerCase() === trimmed.toLowerCase() && t.id !== editingTheme?.id
    );
    if (nameConflict) {
      setNameError("A theme with this name already exists"); return;
    }
    setNameError("");

    const id = editingTheme
      ? editingTheme.id
      : `custom-${trimmed.toLowerCase().replace(/\s+/g, "-")}-${Date.now()}`;

    const newThemeBase = {
      id,
      label:      trimmed,
      initials:   trimmed.slice(0, 2).toUpperCase(),
      logoUrl:    form.logoUrl || undefined,
      primaryHex: form.primaryHex,
      sidebarHex: form.sidebarHex,
      accentHex:  form.accentHex,
      gradientEndHex: form.gradientEndHex,
      successHex: form.successHex,
      warningHex: form.warningHex,
      errorHex:   form.errorHex,
      infoHex:    form.infoHex,
      backgroundHex: form.backgroundHex,
      cardHex:    form.cardHex,
      borderHex:  form.borderHex,
      textPrimaryHex: form.textPrimaryHex,
      textSecondaryHex: form.textSecondaryHex,
      fontFamily: form.fontFamily,
      density:    form.density,
      sidebarVariant: form.sidebarVariant,
      motion:     form.motion,
      mode:       form.mode,
      radius:     form.radius,

      // Extended Layout
      hiddenPages:      form.hiddenPages,
      defaultRoute:     form.defaultRoute,
      sidebarWidth:     form.sidebarWidth,
      sidebarWidthPx:   form.sidebarWidthPx,
      sidebarItemGap:   form.sidebarItemGap,
      sidebarItemGapPx: form.sidebarItemGapPx,
      sidebarPosition:  form.sidebarPosition,
      sidebarCollapsible: form.sidebarCollapsible,
      sidebarVariantPref: form.sidebarVariantPref,
      uiFontScale:      form.uiFontScale,
      headingFontToggle: form.headingFontToggle,
      contentMaxWidth:  form.contentMaxWidth,
      cardShadow:       form.cardShadow,
      cardBorder:       form.cardBorder,
      highContrast:     form.highContrast,
      brandName:        form.brandName || undefined,
      faviconUrl:       form.faviconUrl || undefined,
      welcomeMessage:   form.welcomeMessage,
      sectionOrder:     form.sectionOrder,
      focusRingStyle:   form.focusRingStyle,
      scrollbarStyle:   form.scrollbarStyle,
    };
    const newTheme: Theme = { ...newThemeBase, vars: generateThemeVars(newThemeBase) };

    addCustomTheme(newTheme);
    setShowForm(false);
    setEditingTheme(null);
  };

  const handleResetToDefaults = () => {
    // Exact system default values configuration
    const defaultValues = {
      primaryHex:       "#7B4A24",
      sidebarHex:       "#2C1E14",
      accentHex:        "#A65A2C",
      gradientEndHex:   "#A65A2C",
      successHex:       "#16A34A",
      warningHex:       "#F59E0B",
      errorHex:         "#DC2626",
      infoHex:          "#0EA5E9",
      backgroundHex:    "#FAF7F5",
      cardHex:          "#FFFFFF",
      borderHex:        "#E7DED4",
      textPrimaryHex:   "#2E1F16",
      textSecondaryHex: "#8A7B6C",
      fontFamily:       "Inter" as Theme["fontFamily"],
      density:          "comfortable" as Theme["density"],
      sidebarVariant:   "dark" as Theme["sidebarVariant"],
      motion:           "normal" as Theme["motion"],
      mode:             "light" as Theme["mode"],
      radius:           "1.0rem",

      // Extended Layout
      hiddenPages:      [] as string[],
      defaultRoute:     "/",
      sidebarWidth:     "standard" as Required<Theme>["sidebarWidth"],
      sidebarWidthPx:   272,
      sidebarItemGap:   "standard" as Required<Theme>["sidebarItemGap"],
      sidebarItemGapPx: 4,
      sidebarPosition:  "left" as Required<Theme>["sidebarPosition"],
      sidebarCollapsible: "offcanvas" as Required<Theme>["sidebarCollapsible"],
      sidebarVariantPref: "sidebar" as Required<Theme>["sidebarVariantPref"],
      uiFontScale:      "default" as Required<Theme>["uiFontScale"],
      headingFontToggle: "serif" as Required<Theme>["headingFontToggle"],
      contentMaxWidth:  "standard" as Required<Theme>["contentMaxWidth"],
      cardShadow:       "subtle" as Required<Theme>["cardShadow"],
      cardBorder:       "subtle" as Required<Theme>["cardBorder"],
      highContrast:     false,
      brandName:        "",
      faviconUrl:       "",
      welcomeMessage:   "Consultant",
      sectionOrder:     ["top", "journeys", "jira", "tools"] as string[],
      focusRingStyle:   "ring" as Required<Theme>["focusRingStyle"],
      scrollbarStyle:   "thin" as Required<Theme>["scrollbarStyle"],
    };

    setForm(prev => ({
      ...prev,
      ...defaultValues,
      name: editingTheme ? prev.name : "Default Reset Theme"
    }));

    updateThemePreview({
      ...editingTheme,
      ...defaultValues
    });

    const id = editingTheme ? editingTheme.id : "default";
    const label = editingTheme ? editingTheme.label : "Lyzr Earth";
    const initials = editingTheme ? editingTheme.initials : "LZ";
    const logoUrl = editingTheme ? editingTheme.logoUrl : undefined;

    const resetBase = { id, label, initials, logoUrl, ...defaultValues };
    const resetTheme: Theme = { ...resetBase, vars: generateThemeVars(resetBase) };

    addCustomTheme(resetTheme);
    setTheme(id);
    setShowForm(false);
    setEditingTheme(null);
  };

  const togglePageVisibility = (url: string) => {
    const isHidden = form.hiddenPages.includes(url);
    const updated = isHidden
      ? form.hiddenPages.filter(p => p !== url)
      : [...form.hiddenPages, url];
    handleFormChange({ hiddenPages: updated });
  };

  const moveSection = (idx: number, dir: "up" | "down") => {
    const updated = [...form.sectionOrder];
    const target = idx + (dir === "up" ? -1 : 1);
    if (target < 0 || target >= updated.length) return;
    const temp = updated[idx];
    updated[idx] = updated[target];
    updated[target] = temp;
    handleFormChange({ sectionOrder: updated });
  };

  // High contrast palette calculations for Live Preview
  const previewBgColor = form.highContrast 
    ? (form.mode === "dark" ? "#0f0f10" : "#f8f9fa") 
    : form.backgroundHex;
  const previewFgColor = form.highContrast 
    ? (form.mode === "dark" ? "#fafafa" : "#0d0d0e") 
    : form.textPrimaryHex;
  const previewBorderColor = form.highContrast 
    ? (form.mode === "dark" ? "#a3a3a3" : "#737373") 
    : form.borderHex;
  const previewCardColor = form.highContrast 
    ? (form.mode === "dark" ? "#141416" : "#ffffff") 
    : form.cardHex;

  return (
    <>
    <div className="p-4 md:p-8 max-w-7xl mx-auto">
      {/* Header Banner */}
      <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <div className="p-2.5 rounded-2xl bg-primary/10 border border-primary/20">
              <Settings className="w-6 h-6 text-primary" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-foreground">Workspace Customizer</h1>
              <p className="text-xs text-muted-foreground mt-0.5">
                Standardize semantic colors, spacing densities, and branding components dynamically.
              </p>
            </div>
          </div>
        </div>

        {/* Global Reset */}
        {showForm && (
          <button
            onClick={resetForm}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border bg-white text-xs font-semibold text-muted-foreground hover:bg-black/[0.03] transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Reset Customizer
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* LEFT COLUMN: Controls & Form Workspace (7 Cols) */}
        <div className="lg:col-span-7 flex flex-col gap-6">

          {/* Preset Swatches Panel */}
          <div className="glass-card rounded-2xl p-5 border border-black/[0.05]">
            <div className="flex items-center justify-between mb-4">
              <div>
                <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Enterprise Brand Presets</p>
                <p className="text-[11px] text-muted-foreground">Apply production presets to instantly custom-brand this interface.</p>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {allThemes.map(theme => {
                const isActive = current.id === theme.id;
                const selectTheme = () => {
                  setTheme(theme.id);
                  setEditingTheme(null);
                  syncFormFromTheme(theme);
                };
                return (
                  <div
                    key={theme.id}
                    role="button"
                    tabIndex={0}
                    onClick={selectTheme}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        selectTheme();
                      }
                    }}
                    className={themeCard({ active: isActive })}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      {theme.logoUrl ? (
                        <span className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 overflow-hidden bg-white border border-border">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={theme.logoUrl} alt={`${theme.label} logo`} className="w-full h-full object-contain p-0.5" />
                        </span>
                      ) : (
                        <span
                          className="w-7 h-7 rounded-lg text-[10px] font-bold text-white flex items-center justify-center flex-shrink-0"
                          style={{ background: theme.sidebarHex }}
                        >
                          {theme.initials}
                        </span>
                      )}
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-foreground truncate">{theme.label}</p>
                        <div className="flex items-center gap-1 mt-0.5">
                          <span className="w-2 h-2 rounded-full" style={{ background: theme.primaryHex }} />
                          <span className="w-2 h-2 rounded-full" style={{ background: theme.sidebarHex }} />
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        title="Edit theme & layout configs"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleEdit(theme);
                        }}
                        className="opacity-0 group-hover:opacity-100 hover:text-primary p-1 transition-opacity"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      {theme.id !== "default" && (
                        <button
                          type="button"
                          title="Delete theme"
                          onClick={(e) => {
                            e.stopPropagation();
                            setDeleteConfirmId(theme.id);
                          }}
                          className="opacity-0 group-hover:opacity-100 hover:text-destructive p-1 transition-opacity"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}

              <button
                onClick={() => {
                  setEditingTheme(null);
                  setShowForm(true);
                  setForm(prev => ({ ...prev, name: "Custom Brand" }));
                }}
                className="flex items-center justify-center gap-1.5 p-2 rounded-xl border border-dashed border-border hover:border-primary hover:bg-primary/[0.02] text-xs font-semibold text-muted-foreground hover:text-primary transition-all"
              >
                <Plus className="w-4 h-4" />
                Build Custom
              </button>
            </div>
          </div>

          {/* Detailed Customizer Configurator Tabs */}
          {(showForm || editingTheme) && (
            <div className="glass-card rounded-2xl border border-black/[0.05] overflow-hidden">
              <div className="px-5 py-4 border-b border-black/[0.03] flex items-center justify-between bg-muted/10">
                <div className="flex items-center gap-2">
                  <Palette className="w-4 h-4 text-primary" />
                  <span className="text-xs font-bold text-foreground font-sans">
                    {editingTheme ? `Customize: ${editingTheme.label}` : "Corporate Customizer Studio"}
                  </span>
                </div>
                <button onClick={resetForm} className="p-1 rounded-full hover:bg-black/5 text-muted-foreground">
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Global Fields Container (Always Visible) */}
              <div className="p-5 pb-5 border-b border-black/[0.03] bg-muted/5 flex flex-col md:flex-row gap-4">
                <div className="flex-1">
                  <label className="block text-[10px] font-bold text-muted-foreground uppercase tracking-wide mb-1.5 font-sans">Preset Theme Label</label>
                  <input
                    type="text"
                    placeholder="e.g. Accenture Slate, AWS Slate..."
                    value={form.name}
                    onChange={e => { handleFormChange({ name: e.target.value }); setNameError(""); }}
                    className="w-full glass-input rounded-xl px-3 py-2 text-xs outline-none bg-white border border-border"
                  />
                  {nameError && <p className="text-[11px] text-destructive mt-1 font-semibold">{nameError}</p>}
                </div>
                <div className="md:w-64">
                  <label className="block text-[10px] font-bold text-muted-foreground uppercase tracking-wide mb-1.5 font-sans">Color Scheme Mode</label>
                  <div className="grid grid-cols-3 gap-2">
                    {(["light", "dark", "system"] as const).map(m => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => handleFormChange({ mode: m })}
                        className={optionPill({ active: form.mode === m, size: "sm" })}
                      >
                        {m === "system" ? "💻 System" : m === "light" ? "☀ Light" : "🌙 Dark"}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Dynamic Action Tabs (Expanded to 6 Tabs) */}
              <div className="flex flex-wrap border-b border-black/[0.03] bg-muted/5 select-none">
                <button onClick={() => setActiveTab("colors")} className={tabButton({ active: activeTab === "colors" })}>
                  <Sliders className="w-3.5 h-3.5" />Colors
                </button>
                <button onClick={() => setActiveTab("typography")} className={tabButton({ active: activeTab === "typography" })}>
                  <Type className="w-3.5 h-3.5" />Typography
                </button>
                <button onClick={() => setActiveTab("layout")} className={tabButton({ active: activeTab === "layout" })}>
                  <Layout className="w-3.5 h-3.5" />Layout
                </button>
                <button onClick={() => setActiveTab("navigation")} className={tabButton({ active: activeTab === "navigation" })}>
                  <NavIcon className="w-3.5 h-3.5" />Navigation
                </button>
                <button onClick={() => setActiveTab("accessibility")} className={tabButton({ active: activeTab === "accessibility" })}>
                  <Glasses className="w-3.5 h-3.5" />Accessibility
                </button>
                <button onClick={() => setActiveTab("brand")} className={tabButton({ active: activeTab === "brand" })}>
                  <Shield className="w-3.5 h-3.5" />Brand
                </button>
              </div>

              {/* Tab Workspace */}
              <div className="p-5">
                {activeTab === "colors" && (
                  <div className="flex flex-col gap-5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <ColorField label="Primary Color" description="Buttons, active tabs, main accents" hex={form.primaryHex} onChange={hex => handleFormChange({ primaryHex: hex })} />
                      <ColorField label="Accent Highlight" description="Alert dots, badges, stars" hex={form.accentHex} onChange={hex => handleFormChange({ accentHex: hex })} />
                      <ColorField label="Gradient End Color" description="Controls two-tone premium blends" hex={form.gradientEndHex} onChange={hex => handleFormChange({ gradientEndHex: hex })} />
                      <ColorField label="Sidebar Background" description="Navigation drawer color" hex={form.sidebarHex} onChange={hex => handleFormChange({ sidebarHex: hex })} />
                    </div>

                    <div className="border-t border-black/[0.04] pt-4">
                      <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider mb-3">Layout Overrides</p>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <ColorField label="Canvas Canvas bg" hex={form.backgroundHex} onChange={hex => handleFormChange({ backgroundHex: hex })} />
                        <ColorField label="Card Surfaces" hex={form.cardHex} onChange={hex => handleFormChange({ cardHex: hex })} />
                        <ColorField label="Form Borders" hex={form.borderHex} onChange={hex => handleFormChange({ borderHex: hex })} />
                      </div>
                    </div>

                    <div className="border-t border-black/[0.04] pt-4">
                      <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider mb-3">Status Alerts & Text</p>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                        <ColorField label="Success Status" compact hex={form.successHex} onChange={hex => handleFormChange({ successHex: hex })} />
                        <ColorField label="Warning Status" compact hex={form.warningHex} onChange={hex => handleFormChange({ warningHex: hex })} />
                        <ColorField label="Error Status" compact hex={form.errorHex} onChange={hex => handleFormChange({ errorHex: hex })} />
                        <ColorField label="Info Status" compact hex={form.infoHex} onChange={hex => handleFormChange({ infoHex: hex })} />
                      </div>
                    </div>
                  </div>
                )}

                {activeTab === "typography" && (
                  <div className="flex flex-col gap-5">
                    {/* Primary Family */}
                    <div>
                      <label className="block text-[10px] font-bold text-muted-foreground uppercase tracking-wide mb-1.5">App UI Font Family</label>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                        {FONT_OPTIONS.map(font => (
                          <button
                            key={font.value}
                            onClick={() => handleFormChange({ fontFamily: font.value })}
                            className={cn(optionPill({ active: form.fontFamily === font.value }), "text-left")}
                          >
                            {font.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Heading Serif vs Sans */}
                    <div>
                      <label className="block text-[10px] font-bold text-muted-foreground uppercase tracking-wide mb-1.5">Page Headings Typeface</label>
                      <div className="grid grid-cols-2 gap-2">
                        {HEADING_FONT_OPTIONS.map(opt => (
                          <button
                            key={opt.value}
                            onClick={() => handleFormChange({ headingFontToggle: opt.value })}
                            className={optionPill({ active: form.headingFontToggle === opt.value })}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Proportional UI Font Scale */}
                    <div>
                      <label className="block text-[10px] font-bold text-muted-foreground uppercase tracking-wide mb-1.5">Global UI Font Scale (rem)</label>
                      <p className="text-[10px] text-muted-foreground mb-2">WCAG compliant global zoom. Proportionally adjusts all components, buttons, and spaces.</p>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {FONT_SCALE_OPTIONS.map(scale => (
                          <button
                            key={scale.value}
                            onClick={() => handleFormChange({ uiFontScale: scale.value })}
                            className={optionPill({ active: form.uiFontScale === scale.value })}
                          >
                            {scale.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {activeTab === "layout" && (
                  <div className="flex flex-col gap-5">
                    {/* Content Max Width */}
                    <div>
                      <label className="block text-[10px] font-bold text-muted-foreground uppercase tracking-wide mb-1.5">Content Canvas Max Width</label>
                      <p className="text-[10px] text-muted-foreground mb-2">Restricts lines length on larger and ultrawide screens for optimal scanning.</p>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {MAX_WIDTH_OPTIONS.map(opt => (
                          <button
                            key={opt.value}
                            onClick={() => handleFormChange({ contentMaxWidth: opt.value })}
                            className={optionPill({ active: form.contentMaxWidth === opt.value })}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Card Shadow */}
                    <div>
                      <label className="block text-[10px] font-bold text-muted-foreground uppercase tracking-wide mb-1.5">Card Component Shadow Depth</label>
                      <p className="text-[10px] text-muted-foreground mb-2">Controls the elevation effect and visual depth of cards and panels across the workspace.</p>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {SHADOW_OPTIONS.map(opt => (
                          <button
                            key={opt.value}
                            onClick={() => handleFormChange({ cardShadow: opt.value })}
                            className={optionPill({ active: form.cardShadow === opt.value })}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Card Border */}
                    <div>
                      <label className="block text-[10px] font-bold text-muted-foreground uppercase tracking-wide mb-1.5">Card Border Style</label>
                      <p className="text-[10px] text-muted-foreground mb-2">Determines whether structural components have distinct outlines or blend into the background.</p>
                      <div className="grid grid-cols-3 gap-2">
                        {BORDER_OPTIONS.map(opt => (
                          <button
                            key={opt.value}
                            onClick={() => handleFormChange({ cardBorder: opt.value })}
                            className={optionPill({ active: form.cardBorder === opt.value })}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Padding density & Radius */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[10px] font-bold text-muted-foreground uppercase tracking-wide mb-1.5">Spacing density</label>
                        <p className="text-[10px] text-muted-foreground mb-2">Adjusts the whitespace padding inside UI elements.</p>
                        <div className="grid grid-cols-3 gap-1">
                          {DENSITY_OPTIONS.map(opt => (
                            <button
                              key={opt.value}
                              onClick={() => handleFormChange({ density: opt.value })}
                              className={optionPill({ active: form.density === opt.value, size: "sm" })}
                            >
                              {opt.label.split(" ")[0]}
                            </button>
                          ))}
                        </div>
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-muted-foreground uppercase tracking-wide mb-1.5">Corner Radius</label>
                        <p className="text-[10px] text-muted-foreground mb-2">Sets the roundness of buttons, cards, and dialogs.</p>
                        <div className="grid grid-cols-4 gap-1">
                          {RADIUS_OPTIONS.map(opt => (
                            <button
                              key={opt.value}
                              onClick={() => handleFormChange({ radius: opt.value })}
                              className={optionPill({ active: form.radius === opt.value, size: "sm" })}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {activeTab === "navigation" && (
                  <div className="flex flex-col gap-5">
                    {/* Page Visibility toggler */}
                    <div>
                      <label className="block text-[10px] font-bold text-muted-foreground uppercase tracking-wide mb-1.5 flex items-center gap-1.5">
                        <Eye className="w-3.5 h-3.5 text-primary" />
                        Page Visibility Toggles
                      </label>
                      <p className="text-[10px] text-muted-foreground mb-3">Check pages you want to keep visible in navigation. Hidden pages redirect immediately.</p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto p-3 rounded-xl border border-border bg-black/[0.01]">
                        {pageRoutes.map(route => {
                          const isVisible = !form.hiddenPages.includes(route.url);
                          return (
                            <div
                              key={route.url}
                              onClick={() => togglePageVisibility(route.url)}
                              className={cn(
                                "flex items-center justify-between p-2 rounded-xl border text-xs font-semibold cursor-pointer select-none transition-all",
                                isVisible ? "bg-primary/[0.02] border-primary/20 text-foreground" : "bg-muted/10 border-border/50 text-muted-foreground opacity-60"
                              )}
                            >
                              <span className="truncate">{route.title}</span>
                              {isVisible ? <Check className="w-3.5 h-3.5 text-primary" /> : <EyeOff className="w-3.5 h-3.5 text-muted-foreground" />}
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Default Route */}
                    <div>
                      <label className="block text-[10px] font-bold text-muted-foreground uppercase tracking-wide mb-1.5">Default Landing Page</label>
                      <select
                        value={form.defaultRoute}
                        onChange={e => handleFormChange({ defaultRoute: e.target.value })}
                        className="w-full glass-input rounded-xl px-3 py-2 text-xs outline-none bg-white border border-border font-semibold text-foreground"
                      >
                        <option value="/">Dashboard (Default)</option>
                        <option value="/agent-trace">Agent Traces</option>
                        <option value="/gitagent-trace">GitAgent Traces</option>
                        <option value="/console">Agent console</option>
                        <option value="/pipeline">Pipeline integrations</option>
                        <option value="/settings">Customizer settings</option>
                      </select>
                    </div>

                    {/* Sidebar Width and Position */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[10px] font-bold text-muted-foreground uppercase tracking-wide mb-1.5">Sidebar Width Preset & Custom Size</label>
                        <div className="grid grid-cols-3 gap-1 mb-2.5">
                          {SIDEBAR_WIDTH_OPTIONS.map(opt => (
                            <button
                              key={opt.value}
                              onClick={() => {
                                const pxVal = opt.value === "narrow" ? 220 : opt.value === "wide" ? 320 : 272;
                                handleFormChange({ sidebarWidth: opt.value, sidebarWidthPx: pxVal });
                              }}
                              className={cn(optionPill({ active: form.sidebarWidth === opt.value, size: "sm" }), "truncate")}
                            >
                              {opt.label.split(" ")[0]}
                            </button>
                          ))}
                        </div>

                        {/* Precision range slider pixel width */}
                        <div className="rounded-xl border border-border p-2 bg-black/[0.01] flex flex-col gap-1.5">
                          <div className="flex items-center justify-between">
                            <span className="text-[9px] font-bold text-muted-foreground uppercase tracking-wide">Dynamic Width</span>
                            <span className="text-[10px] font-mono font-bold text-primary">{form.sidebarWidthPx || 272}px</span>
                          </div>
                          <input
                            type="range"
                            min="200"
                            max="400"
                            value={form.sidebarWidthPx || 272}
                            onChange={e => {
                              const px = parseInt(e.target.value);
                              let preset: Required<Theme>["sidebarWidth"] = "standard";
                              if (px <= 240) preset = "narrow";
                              else if (px >= 300) preset = "wide";
                              handleFormChange({ sidebarWidthPx: px, sidebarWidth: preset });
                            }}
                            className="w-full h-1 bg-muted rounded-lg appearance-none cursor-pointer accent-primary"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-muted-foreground uppercase tracking-wide mb-1.5">Sidebar Gap Spacing</label>
                        <div className="grid grid-cols-3 gap-1 mb-2.5">
                          {SIDEBAR_GAP_OPTIONS.map(opt => (
                            <button
                              key={opt.value}
                              onClick={() => {
                                const pxVal = opt.value === "dense" ? 2 : opt.value === "relaxed" ? 8 : 4;
                                handleFormChange({ sidebarItemGap: opt.value, sidebarItemGapPx: pxVal });
                              }}
                              className={cn(optionPill({ active: form.sidebarItemGap === opt.value, size: "sm" }), "truncate")}
                            >
                              {opt.label.split(" ")[0]}
                            </button>
                          ))}
                        </div>

                        {/* Precision range slider — mirrors Sidebar Width pattern */}
                        <div className="rounded-xl border border-border p-2 bg-black/[0.01] flex flex-col gap-1.5">
                          <div className="flex items-center justify-between">
                            <span className="text-[9px] font-bold text-muted-foreground uppercase tracking-wide">Dynamic Gap</span>
                            <span className="text-[10px] font-mono font-bold text-primary">{form.sidebarItemGapPx ?? 4}px</span>
                          </div>
                          <input
                            type="range"
                            min="0"
                            max="16"
                            value={form.sidebarItemGapPx ?? 4}
                            onChange={e => {
                              const px = parseInt(e.target.value);
                              let preset: Required<Theme>["sidebarItemGap"] = "standard";
                              if (px <= 2) preset = "dense";
                              else if (px >= 7) preset = "relaxed";
                              handleFormChange({ sidebarItemGapPx: px, sidebarItemGap: preset });
                            }}
                            className="w-full h-1 bg-muted rounded-lg appearance-none cursor-pointer accent-primary"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Positioning, Collapse, Variants */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                      <div>
                        <label className="block text-[10px] font-bold text-muted-foreground uppercase tracking-wide mb-1">Sidebar position</label>
                        <select
                          value={form.sidebarPosition}
                          onChange={e => handleFormChange({ sidebarPosition: e.target.value as Theme["sidebarPosition"] })}
                          className="w-full glass-input rounded-xl px-2 py-1.5 text-xs outline-none bg-white border border-border"
                        >
                          {SIDEBAR_POSITION_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                        </select>
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-muted-foreground uppercase tracking-wide mb-1">Collapse behavior</label>
                        <select
                          value={form.sidebarCollapsible}
                          onChange={e => handleFormChange({ sidebarCollapsible: e.target.value as Theme["sidebarCollapsible"] })}
                          className="w-full glass-input rounded-xl px-2 py-1.5 text-xs outline-none bg-white border border-border"
                        >
                          {SIDEBAR_COLLAPSE_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                        </select>
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-muted-foreground uppercase tracking-wide mb-1">Sidebar layout</label>
                        <select
                          value={form.sidebarVariantPref}
                          onChange={e => handleFormChange({ sidebarVariantPref: e.target.value as Theme["sidebarVariantPref"] })}
                          className="w-full glass-input rounded-xl px-2 py-1.5 text-xs outline-none bg-white border border-border"
                        >
                          {SIDEBAR_VARIANT_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                        </select>
                      </div>
                    </div>

                    {/* Section reordering */}
                    <div className="border-t border-black/[0.04] pt-4">
                      <label className="block text-[10px] font-bold text-muted-foreground uppercase tracking-wide mb-2">Sidebar Section Order</label>
                      <div className="flex flex-col gap-1.5 max-w-sm">
                        {form.sectionOrder.map((section, index) => (
                          <div key={section} className="flex items-center justify-between px-3 py-1.5 border border-border bg-white rounded-xl text-xs font-semibold">
                            <span className="capitalize">{section === "top" ? "Main navigation" : section === "journeys" ? "Advisory Journeys" : section === "jira" ? "Jira module" : "Config tools"}</span>
                            <div className="flex items-center gap-1">
                              <button type="button" disabled={index === 0} onClick={() => moveSection(index, "up")} className="p-0.5 rounded border border-border bg-muted/20 text-[10px] font-bold hover:bg-muted disabled:opacity-30">▲</button>
                              <button type="button" disabled={index === form.sectionOrder.length - 1} onClick={() => moveSection(index, "down")} className="p-0.5 rounded border border-border bg-muted/20 text-[10px] font-bold hover:bg-muted disabled:opacity-30">▼</button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {activeTab === "accessibility" && (
                  <div className="flex flex-col gap-5">
                    {/* High Contrast AAA */}
                    <div className="flex items-center justify-between p-3.5 rounded-xl border border-primary/20 bg-primary/[0.01]">
                      <div className="flex-1 pr-4">
                        <label className="block text-[11px] font-bold text-primary uppercase tracking-wide mb-0.5">High Contrast mode (AAA)</label>
                        <p className="text-[10px] text-muted-foreground">Increases contrast ratios for all text backgrounds and border lines to hit compliance WCAG 2.1 AAA standards.</p>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input
                          type="checkbox"
                          checked={form.highContrast}
                          onChange={e => handleFormChange({ highContrast: e.target.checked })}
                          className="sr-only peer"
                        />
                        <div className="w-9 h-5 bg-muted rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-border after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-primary" />
                      </label>
                    </div>

                    {/* Focus Ring & Scrollbar */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[10px] font-bold text-muted-foreground uppercase tracking-wide mb-1">Focus Indicators Ring Style</label>
                        <div className="grid grid-cols-2 gap-1">
                          {FOCUS_RING_OPTIONS.map(opt => (
                            <button
                              key={opt.value}
                              onClick={() => handleFormChange({ focusRingStyle: opt.value })}
                              className={optionPill({ active: form.focusRingStyle === opt.value, size: "sm" })}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-muted-foreground uppercase tracking-wide mb-1">Scrollbar Visiblity skin</label>
                        <div className="grid grid-cols-2 gap-1">
                          {SCROLLBAR_OPTIONS.map(opt => (
                            <button
                              key={opt.value}
                              onClick={() => handleFormChange({ scrollbarStyle: opt.value })}
                              className={optionPill({ active: form.scrollbarStyle === opt.value, size: "sm" })}
                            >
                              {opt.label.split(" ")[0]}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Animation Motion System (already exists, imported) */}
                    <div>
                      <label className="block text-[10px] font-bold text-muted-foreground uppercase tracking-wide mb-1.5 font-sans">Transitions & Motion systems</label>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {MOTION_OPTIONS.map(motionOpt => (
                          <button
                            key={motionOpt.value}
                            onClick={() => handleFormChange({ motion: motionOpt.value })}
                            className={optionPill({ active: form.motion === motionOpt.value, size: "sm" })}
                          >
                            {motionOpt.label.split(" ")[0]}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {activeTab === "brand" && (
                  <div className="flex flex-col gap-4">
                    {/* Logo upload (existing) */}
                    <div>
                      <label className="block text-[10px] font-bold text-muted-foreground uppercase tracking-wide mb-1.5">Enterprise Brand Logo</label>
                      <div className="flex items-center gap-3">
                        <div className="w-14 h-14 rounded-xl border border-border bg-white flex items-center justify-center overflow-hidden flex-shrink-0">
                          {form.logoUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={form.logoUrl} alt="Company logo" className="w-full h-full object-contain p-1" />
                          ) : (
                            <ImageIcon className="w-5 h-5 text-muted-foreground/50" />
                          )}
                        </div>

                        <input
                          ref={logoInputRef}
                          type="file"
                          accept="image/png,image/jpeg,image/svg+xml,image/webp,image/gif"
                          className="hidden"
                          onChange={e => {
                            const file = e.target.files?.[0];
                            if (file) handleLogoUpload(file);
                          }}
                        />

                        <button
                          type="button"
                          onClick={() => logoInputRef.current?.click()}
                          disabled={logoUploading}
                          className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-border bg-white text-xs font-semibold text-foreground hover:bg-black/[0.03] transition-colors disabled:opacity-60"
                        >
                          {logoUploading ? (
                            <><Loader2 className="w-3.5 h-3.5 animate-spin" /> Uploading…</>
                          ) : (
                            <><Upload className="w-3.5 h-3.5" /> {form.logoUrl ? "Replace Logo" : "Upload Logo"}</>
                          )}
                        </button>

                        {form.logoUrl && (
                          <button
                            type="button"
                            onClick={() => handleFormChange({ logoUrl: "" })}
                            className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-border bg-white text-xs font-semibold text-muted-foreground hover:text-destructive hover:bg-black/[0.03] transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Remove
                          </button>
                        )}
                      </div>
                      {logoError && <p className="text-[10px] text-destructive mt-1 font-semibold">{logoError}</p>}
                    </div>

                    {/* App Title Override */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[10px] font-bold text-muted-foreground uppercase tracking-wide mb-1">Brand/Application Name</label>
                        <input
                          type="text"
                          placeholder="e.g. Lyzr AI, Meridian rewards..."
                          value={form.brandName}
                          onChange={e => handleFormChange({ brandName: e.target.value })}
                          className="w-full glass-input rounded-xl px-3 py-2 text-xs outline-none bg-white border border-border font-semibold text-foreground"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-muted-foreground uppercase tracking-wide mb-1">Favicon Asset Url</label>
                        <input
                          type="text"
                          placeholder="e.g. /favicon.ico or https://..."
                          value={form.faviconUrl}
                          onChange={e => handleFormChange({ faviconUrl: e.target.value })}
                          className="w-full glass-input rounded-xl px-3 py-2 text-xs outline-none bg-white border border-border font-semibold text-foreground"
                        />
                      </div>
                    </div>

                    {/* Welcome message text */}
                    <div>
                      <label className="block text-[10px] font-bold text-muted-foreground uppercase tracking-wide mb-1">Dashboard Welcome Greeting</label>
                      <input
                        type="text"
                        placeholder="e.g. Lead Consultant, Advisory Admin, Client Partner..."
                        value={form.welcomeMessage}
                        onChange={e => handleFormChange({ welcomeMessage: e.target.value })}
                        className="w-full glass-input rounded-xl px-3 py-2 text-xs outline-none bg-white border border-border font-semibold text-foreground"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-2 px-5 py-4 border-t border-black/[0.03] bg-muted/10">
                {/* Reset to Defaults (proactive UX request) */}
                <button
                  type="button"
                  onClick={handleResetToDefaults}
                  className={cn(actionButton({ variant: "destructive" }), "mr-auto")}
                >
                  Reset Workspace to Defaults
                </button>
                <button onClick={resetForm} className={actionButton({ variant: "secondary" })}>
                  Cancel
                </button>
                <button onClick={handleSave} className={actionButton({ variant: "primary" })}>
                  <Check className="w-3.5 h-3.5" />
                  {editingTheme ? "Save Changes" : "Apply & Save Theme"}
                </button>
              </div>
            </div>
          )}

        </div>

        {/* RIGHT COLUMN: Global Live Preview (5 Cols) */}
        <div className="lg:col-span-5 flex flex-col gap-4">
          <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-2 select-none">
            <LayoutGrid className="w-4 h-4 text-primary" />
            Global Live Preview
          </p>

          <div
            className="w-full border border-black/[0.08] shadow-lg flex flex-col h-[680px] overflow-hidden transition-all duration-300"
            style={{ 
              borderRadius: form.radius,
              background: previewBgColor,
              color: previewFgColor,
              borderColor: previewBorderColor
            }}
          >
            {/* Embedded Shell Header */}
            <div className="px-3.5 py-3 border-b border-black/[0.05] bg-white/80 dark:bg-black/20 backdrop-blur flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-red-500" />
                <span className="w-2.5 h-2.5 rounded-full bg-yellow-500" />
                <span className="w-2.5 h-2.5 rounded-full bg-green-500" />
                <span className="text-[9px] text-muted-foreground/60 font-mono ml-2">Console Shell v4.2.0</span>
              </div>

              {/* Mini theme label dot */}
              <div className="flex items-center gap-1 text-[9px] text-muted-foreground font-semibold px-2 py-0.5 bg-black/[0.03] rounded-lg">
                Active: {form.name || "Default"}
              </div>
            </div>

            {/* Embedded Shell Body (Swappable Position support Left/Right) */}
            <div className={cn("flex-1 flex overflow-hidden", form.sidebarPosition === "right" && "flex-row-reverse")}>
              
              {/* Embedded Shell Sidebar */}
              <div
                className={cn(
                  "flex flex-col p-3 border-black/[0.06] transition-all duration-300 relative",
                  form.sidebarPosition === "left" ? "border-r" : "border-l",
                  form.sidebarVariantPref === "floating" && "m-2 rounded-2xl shadow-md border",
                  form.sidebarVariantPref === "inset" && "m-1 rounded-xl"
                )}
                style={{
                  width: form.sidebarWidthPx ? `${Math.round(form.sidebarWidthPx * (155 / 272))}px` : (form.sidebarWidth === "narrow" ? "125px" : form.sidebarWidth === "wide" ? "185px" : "155px"),
                  background: form.sidebarVariant === "transparent" ? "rgba(255,255,255,0.02)" : form.sidebarHex,
                  color: form.sidebarVariant === "light" ? "#1e293b" : "#f1f5f9"
                }}
              >
                {/* Simulated Logo */}
                <div className="flex items-center gap-1.5 px-1 mb-3 border-b border-white/[0.06] pb-2 min-w-0">
                  {form.logoUrl ? (
                    <div className="w-6 h-6 rounded bg-white flex items-center justify-center overflow-hidden flex-shrink-0 border border-border/10">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={form.logoUrl} alt="Brand logo" className="w-full h-full object-contain p-0.5" />
                    </div>
                  ) : (
                    <div className="w-6 h-6 rounded flex items-center justify-center font-bold text-[10px] flex-shrink-0 text-white" style={{ background: form.primaryHex }}>
                      {form.name ? form.name.slice(0, 2).toUpperCase() : "LZ"}
                    </div>
                  )}
                  <span className="text-[11px] font-bold truncate">
                    {form.brandName || form.name || "Lyzr AI"}
                  </span>
                </div>

                {/* Sidebar Navigation items (Filtered based on hiddenPages) */}
                <div 
                  className="flex flex-col flex-1"
                  style={{ gap: `${form.sidebarItemGapPx ?? (form.sidebarItemGap === "dense" ? 2 : form.sidebarItemGap === "relaxed" ? 8 : 4)}px` }}
                >
                  {!form.hiddenPages.includes("/") && (
                    <div className="flex items-center gap-2 px-2 py-1.5 rounded-lg bg-primary/20 text-primary font-bold text-[10px] cursor-pointer">
                      <LayoutGrid className="w-3.5 h-3.5 text-primary flex-shrink-0" />
                      <span className="truncate">Dashboard</span>
                    </div>
                  )}
                  {!form.hiddenPages.includes("/agent-trace") && (
                    <div className="flex items-center gap-2 px-3 py-1.5 bg-muted/30 border border-border/50 rounded-lg text-sm text-muted-foreground">
                      <IconChartHistogram className="w-4 h-4 opacity-70" />
                      <span className="truncate">Agent Traces</span>
                    </div>
                  )}
                  {!form.hiddenPages.includes("/gitagent-trace") && (
                    <div className="flex items-center gap-2 px-3 py-1.5 bg-muted/30 border border-border/50 rounded-lg text-sm text-muted-foreground">
                      <IconChartHistogram className="w-4 h-4 opacity-70" />
                      <span className="truncate">GitAgent Traces</span>
                    </div>
                  )}
                  {!form.hiddenPages.includes("/console") && (
                    <div className="flex items-center gap-2 px-2 py-1.5 rounded-lg text-[10px] opacity-70 hover:opacity-100 cursor-pointer min-w-0">
                      <Send className="w-3.5 h-3.5 flex-shrink-0" />
                      <span className="truncate">Agent Console</span>
                    </div>
                  )}
                  {!form.hiddenPages.includes("/pipeline") && (
                    <div className="flex items-center gap-2 px-2 py-1.5 rounded-lg text-[10px] opacity-70 hover:opacity-100 cursor-pointer min-w-0">
                      <Send className="w-3.5 h-3.5 flex-shrink-0" />
                      <span className="truncate">Pipeline</span>
                    </div>
                  )}
                  <div className="flex items-center gap-2 px-2 py-1.5 rounded-lg text-[10px] opacity-70 hover:opacity-100 cursor-pointer mt-auto">
                    <Settings className="w-3.5 h-3.5 flex-shrink-0" />
                    <span className="truncate">Settings</span>
                  </div>
                </div>

                <div className="text-[8px] opacity-40 px-1 truncate select-none">Powered by AgenticOS</div>
              </div>

              {/* Embedded Shell Content Canvas */}
              <div
                className="flex-1 flex flex-col p-4 overflow-y-auto"
                style={{
                  background: previewBgColor,
                  color: previewFgColor,
                  fontFamily: form.fontFamily === "Segoe UI" ? "'Segoe UI', sans-serif" :
                              form.fontFamily === "Roboto" ? "'Roboto', sans-serif" :
                              form.fontFamily === "IBM Plex Sans" ? "'IBM Plex Sans', sans-serif" :
                              form.fontFamily === "System-UI" ? "system-ui, sans-serif" : "'Inter', sans-serif",
                  fontSize: form.uiFontScale === "compact" ? "12px" : form.uiFontScale === "large" ? "15px" : form.uiFontScale === "xl" ? "17px" : "13.5px",
                  gap: form.density === "compact" ? "8px" : form.density === "spacious" ? "18px" : "12px",
                }}
              >
                {/* Simulated Content Max Width bounding */}
                <div 
                  className="w-full mx-auto flex flex-col h-full"
                  style={{ 
                    maxWidth: form.contentMaxWidth === "narrow" ? "250px" : form.contentMaxWidth === "wide" ? "420px" : form.contentMaxWidth === "full" ? "100%" : "340px",
                    gap: "inherit"
                  }}
                >
                  {/* Page Title */}
                  <div className="flex items-center justify-between border-b border-black/[0.04] pb-2">
                    <div>
                      <h3 className="font-bold text-foreground leading-tight">Welcome, {form.welcomeMessage || "Consultant"}</h3>
                      <p className="text-[9px] text-muted-foreground mt-0.5">Workspace Studio Preview</p>
                    </div>
                    <button
                      className="text-white text-[9px] px-2.5 py-1 font-bold flex items-center gap-1 shadow-sm transition-opacity shrink-0"
                      style={{
                        background: `linear-gradient(135deg, ${form.primaryHex}, ${form.gradientEndHex})`,
                        borderRadius: `calc(${form.radius} * 0.6)`
                      }}
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Deploy Agent
                    </button>
                  </div>

                  {/* Simulated Metrics Card */}
                  <div
                    className="p-3.5 flex flex-col gap-1 border transition-all duration-300"
                    style={{ 
                      borderRadius: `calc(${form.radius} * 0.7)`,
                      background: previewCardColor,
                      boxShadow: form.cardShadow === "none" ? "none" :
                                 form.cardShadow === "elevated" ? "0 4px 12px rgba(0,0,0,0.06)" :
                                 form.cardShadow === "dramatic" ? "0 12px 28px rgba(0,0,0,0.12)" : "0 1px 4px rgba(0,0,0,0.02)",
                      borderColor: form.cardBorder === "none" ? "transparent" : form.cardBorder === "visible" ? previewBorderColor : "rgba(0,0,0,0.05)"
                    }}
                  >
                    <p className="text-[9px] font-bold text-muted-foreground uppercase tracking-wide">Brand Performance Index</p>
                    <div className="flex items-baseline gap-2">
                      <span className="text-xl font-black text-foreground">98.4%</span>
                      <span className="text-[9px] text-success font-bold">+1.2% AAA compliant</span>
                    </div>

                    {/* SVG Dynamic Theme Chart */}
                    <svg className="w-full h-8 mt-1" viewBox="0 0 100 20" fill="none">
                      <path
                        d="M0 15 Q 25 5, 50 12 T 100 2"
                        stroke={form.primaryHex}
                        strokeWidth="2.5"
                        strokeLinecap="round"
                      />
                      <path
                        d="M0 15 Q 25 5, 50 12 T 100 2 L 100 20 L 0 20 Z"
                        fill={`url(#grad-p)`}
                        opacity="0.15"
                      />
                      <defs>
                        <linearGradient id="grad-p" x1="0%" y1="0%" x2="0%" y2="100%">
                          <stop offset="0%" stopColor={form.primaryHex} />
                          <stop offset="100%" stopColor={form.gradientEndHex} />
                        </linearGradient>
                      </defs>
                    </svg>
                  </div>

                  {/* Components Showcase */}
                  <div className="grid grid-cols-2 gap-2">
                    {/* Card 1: Buttons */}
                    <div
                      className="p-3 border bg-white/50 dark:bg-black/10"
                      style={{ 
                        borderRadius: `calc(${form.radius} * 0.6)`,
                        borderColor: form.cardBorder === "none" ? "transparent" : form.cardBorder === "visible" ? previewBorderColor : "rgba(0,0,0,0.05)"
                      }}
                    >
                      <p className="text-[9px] font-bold text-muted-foreground uppercase tracking-wide mb-1.5">Action Components</p>
                      <div className="flex flex-col gap-1.5">
                        <button
                          className="w-full text-white text-[9px] font-bold py-1 px-2"
                          style={{ background: form.primaryHex, borderRadius: `calc(${form.radius} * 0.4)` }}
                        >
                          Primary Action
                        </button>
                        <div className="flex gap-1.5 mt-0.5">
                          <span className="px-1.5 py-0.5 rounded text-[8px] font-bold text-white" style={{ background: form.successHex }}>Active</span>
                          <span className="px-1.5 py-0.5 rounded text-[8px] font-bold text-white" style={{ background: form.errorHex }}>Alert</span>
                        </div>
                      </div>
                    </div>

                    {/* Card 2: Inputs */}
                    <div
                      className="p-3 border bg-white/50 dark:bg-black/10"
                      style={{ 
                        borderRadius: `calc(${form.radius} * 0.6)`,
                        borderColor: form.cardBorder === "none" ? "transparent" : form.cardBorder === "visible" ? previewBorderColor : "rgba(0,0,0,0.05)"
                      }}
                    >
                      <p className="text-[9px] font-bold text-muted-foreground uppercase tracking-wide mb-1.5">Form Inputs</p>
                      <div className="flex flex-col gap-1.5">
                        <input
                          type="text"
                          readOnly
                          value="Accessibility AAA input"
                          style={{ 
                            borderRadius: `calc(${form.radius} * 0.4)`, 
                            borderColor: form.highContrast ? previewBorderColor : form.primaryHex,
                            background: previewBgColor,
                            color: previewFgColor 
                          }}
                          className="w-full px-2 py-0.5 text-[9px] border focus:outline-none"
                        />
                        <div className="flex items-center gap-1.5">
                          <span className="w-3.5 h-3.5 rounded border border-border flex items-center justify-center text-white" style={{ background: form.primaryHex, borderRadius: `calc(${form.radius} * 0.2)` }}>
                            <CheckSquare className="w-2.5 h-2.5 text-white" />
                          </span>
                          <span className="text-[8px] text-muted-foreground truncate">Live checkbox</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    {/* ── Delete Confirmation Modal ── */}
    {deleteConfirmId && (
      <div className="fixed inset-0 z-50 flex items-center justify-center">
        {/* Backdrop */}
        <div
          className="absolute inset-0 bg-black/40 backdrop-blur-sm"
          onClick={() => setDeleteConfirmId(null)}
        />
        {/* Dialog */}
        <div className="relative z-10 bg-white rounded-2xl shadow-2xl border border-black/[0.08] p-6 max-w-sm w-full mx-4 flex flex-col gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-destructive/10 flex items-center justify-center flex-shrink-0">
              <Trash2 className="w-5 h-5 text-destructive" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-foreground">Delete Theme</h2>
              <p className="text-[11px] text-muted-foreground mt-0.5">
                &ldquo;{allThemes.find(t => t.id === deleteConfirmId)?.label ?? "This theme"}&rdquo; will be removed.
              </p>
            </div>
          </div>
          <div className="rounded-xl bg-destructive/5 border border-destructive/20 px-4 py-3">
            <p className="text-xs font-semibold text-destructive leading-snug">
              ⚠️ After deleting you won&apos;t be able to get back this.
            </p>
          </div>
          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              onClick={() => setDeleteConfirmId(null)}
              className="px-4 py-2 rounded-xl border border-border bg-white text-xs font-semibold text-muted-foreground hover:bg-black/[0.03] transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={() => {
                deleteCustomTheme(deleteConfirmId);
                setDeleteConfirmId(null);
              }}
              className="px-4 py-2 rounded-xl bg-destructive text-white text-xs font-bold hover:opacity-90 transition-opacity flex items-center gap-1.5"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Yes, Delete
            </button>
          </div>
        </div>
      </div>
    )}
    </>
  );
}

// Internal Color Picker Sub-component
function ColorField({
  label,
  description,
  hex,
  compact = false,
  onChange
}: {
  label: string;
  description?: string;
  hex: string;
  compact?: boolean;
  onChange: (hex: string) => void;
}) {
  return (
    <div className={cn("flex flex-col", compact ? "gap-1" : "gap-1.5")}>
      <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide">
        {label}
      </label>
      <div className="flex items-center gap-2">
        <label className="relative cursor-pointer">
          <input
            type="color"
            value={hex}
            onChange={e => onChange(e.target.value)}
            className="sr-only"
          />
          <span
            className="w-8 h-8 rounded-xl border-2 border-white shadow-md block ring-1 ring-black/10 transition-transform hover:scale-105 active:scale-95"
            style={{ background: hex }}
          />
        </label>
        <input
          type="text"
          value={hex}
          onChange={e => {
            const v = e.target.value;
            if (/^#[0-9a-fA-F]{0,6}$/.test(v)) onChange(v);
          }}
          className="glass-input rounded-xl px-2.5 py-1.5 text-xs font-mono text-foreground outline-none w-24 shrink-0 border border-border"
        />
      </div>
      {description && !compact && (
        <p className="text-[9px] text-muted-foreground/80 mt-0.5 leading-normal">{description}</p>
      )}
    </div>
  );
}
