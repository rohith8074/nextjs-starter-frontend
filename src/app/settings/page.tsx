"use client";

import { useState } from "react";
import { Settings, Check, X, Palette, Paintbrush, Plus, Pencil } from "lucide-react";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";
import { useTheme } from "@/lib/themes/ThemeProvider";
import { generateThemeVars, hexToHslParts } from "@/lib/themes/utils";
import type { Theme } from "@/lib/themes/registry";

const RADIUS_OPTIONS = [
  { label: "Sharp",  value: "0.25rem" },
  { label: "Medium", value: "0.5rem"  },
  { label: "Round",  value: "1rem"    },
];

const BUILT_IN_IDS = new Set(["default", "accenture", "microsoft", "deloitte", "tcs"]);

/* ─── Theme Builder ──────────────────────────────────────── */

function ThemeSection() {
  const { current, allThemes, setTheme, addCustomTheme, deleteCustomTheme } = useTheme();

  const [showForm, setShowForm] = useState(false);
  const [editingTheme, setEditingTheme] = useState<Theme | null>(null);
  const [form, setForm] = useState({
    name:       "",
    primaryHex: "#6366f1",
    sidebarHex: "#1e1b4b",
    radius:     "0.5rem",
  });
  const [nameError, setNameError] = useState("");

  function handleEdit(theme: Theme) {
    const isCustom = !BUILT_IN_IDS.has(theme.id);
    setForm({
      name:       isCustom ? theme.label : `${theme.label} (copy)`,
      primaryHex: theme.primaryHex,
      sidebarHex: theme.sidebarHex,
      radius:     theme.vars["--radius"] ?? "0.5rem",
    });
    setEditingTheme(isCustom ? theme : null);
    setShowForm(true);
    setNameError("");
  }

  function resetForm() {
    setForm({ name: "", primaryHex: "#6366f1", sidebarHex: "#1e1b4b", radius: "0.5rem" });
    setShowForm(false);
    setEditingTheme(null);
    setNameError("");
  }

  function handleSave() {
    const trimmed = form.name.trim();
    if (!trimmed) { setNameError("Name is required"); return; }

    // Allow the same name when editing a custom theme in-place
    const nameConflict = allThemes.some(
      t => t.label.toLowerCase() === trimmed.toLowerCase() && t.id !== editingTheme?.id
    );
    if (nameConflict) {
      setNameError("A theme with this name already exists"); return;
    }
    setNameError("");

    hexToHslParts(form.primaryHex);

    // Reuse the original ID when editing a custom theme so it replaces instead of duplicates
    const id = editingTheme
      ? editingTheme.id
      : `custom-${trimmed.toLowerCase().replace(/\s+/g, "-")}-${Date.now()}`;

    const newTheme: Theme = {
      id,
      label:      trimmed,
      initials:   trimmed.slice(0, 2).toUpperCase(),
      primaryHex: form.primaryHex,
      sidebarHex: form.sidebarHex,
      vars:       generateThemeVars(form.primaryHex, form.sidebarHex, form.radius),
    };

    addCustomTheme(newTheme);
    resetForm();
  }

  return (
    <div className="glass-card rounded-xl overflow-hidden">
      {/* Header */}
      <div className="flex items-center gap-2 px-5 py-3 border-b border-black/[0.05]">
        <Paintbrush className="w-4 h-4 text-primary" />
        <h2 className="text-sm font-semibold text-foreground">Appearance</h2>
        <span className="text-xs text-muted-foreground ml-1">
          — changes apply across all pages instantly
        </span>
      </div>

      {/* Theme grid */}
      <div className="p-5">
        <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-3">
          Select Theme
        </p>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2.5">
          {allThemes.map(theme => {
            const isActive = current.id === theme.id;
            const isCustom = !BUILT_IN_IDS.has(theme.id);

            return (
              <div key={theme.id} className="relative group">
                {/* Edit button — top-left on hover */}
                <button
                  onClick={(e) => { e.stopPropagation(); handleEdit(theme); }}
                  title="Edit theme"
                  className="absolute -top-1.5 -left-1.5 w-5 h-5 rounded-full bg-primary text-primary-foreground
                             flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow-sm z-10"
                >
                  <Pencil className="w-2.5 h-2.5" />
                </button>

                <button
                  onClick={() => setTheme(theme.id)}
                  className={cn(
                    "w-full flex flex-col items-center gap-2 p-3 rounded-xl border-2 transition-all duration-150 text-center",
                    isActive
                      ? "border-primary bg-primary/[0.08] shadow-sm"
                      : "border-border hover:border-primary/30 hover:bg-black/[0.02]"
                  )}
                >
                  {/* Mini app preview */}
                  <div className="w-full h-10 rounded-lg overflow-hidden flex border border-black/[0.06]">
                    <div className="w-1/3 h-full" style={{ background: theme.sidebarHex }} />
                    <div
                      className="flex-1 h-full flex flex-col justify-center gap-1 px-1.5"
                      style={{
                        background: theme.vars["--background"]
                          ? `hsl(${theme.vars["--background"]})`
                          : "#f8f8f8",
                      }}
                    >
                      <div className="h-1.5 rounded-full w-full" style={{ background: theme.primaryHex }} />
                      <div className="h-1 rounded-full w-3/4 bg-black/10" />
                      <div className="h-1 rounded-full w-1/2 bg-black/10" />
                    </div>
                  </div>

                  {/* Label + swatches */}
                  <div className="flex flex-col items-center gap-0.5">
                    <span
                      className="text-[11px] font-semibold"
                      style={{ color: isActive ? theme.primaryHex : undefined }}
                    >
                      {theme.label}
                    </span>
                    <div className="flex items-center gap-1">
                      <span className="w-2.5 h-2.5 rounded-full border border-black/10"
                            style={{ background: theme.primaryHex }} />
                      <span className="w-2.5 h-2.5 rounded-full border border-black/10"
                            style={{ background: theme.sidebarHex }} />
                    </div>
                  </div>

                  {isActive && (
                    <span className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-primary flex items-center justify-center">
                      <Check className="w-2.5 h-2.5 text-primary-foreground" />
                    </span>
                  )}
                </button>

                {/* Delete custom theme */}
                {isCustom && !isActive && (
                  <button
                    onClick={() => deleteCustomTheme(theme.id)}
                    title="Delete theme"
                    className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-destructive text-white
                               flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow-sm"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
            );
          })}

          {/* Add new theme button */}
          <button
            onClick={() => { resetForm(); setShowForm(v => !v); }}
            className={cn(
              "flex flex-col items-center justify-center gap-2 p-3 rounded-xl border-2 border-dashed transition-all duration-150 min-h-[96px]",
              showForm && !editingTheme
                ? "border-primary bg-primary/[0.06] text-primary"
                : "border-border text-muted-foreground hover:border-primary/40 hover:text-primary hover:bg-primary/[0.04]"
            )}
          >
            <Plus className="w-5 h-5" />
            <span className="text-[11px] font-medium">Add Theme</span>
          </button>
        </div>
      </div>

      {/* Create theme form */}
      <AnimatePresence>
        {showForm && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="px-5 pb-5 border-t border-black/[0.05]">
              <div className="mt-4 flex items-center gap-2 mb-4">
                <Palette className="w-4 h-4 text-primary" />
                <h3 className="text-sm font-semibold text-foreground">
                  {editingTheme ? `Edit Theme — ${editingTheme.label}` : "Create New Theme"}
                </h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4">
                {/* ── Left: inputs ── */}
                <div className="flex flex-col gap-4">
                  {/* Name */}
                  <div>
                    <label className="block text-xs font-medium text-muted-foreground mb-1.5">
                      Theme Name
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Infosys, Google, Custom Blue"
                      value={form.name}
                      onChange={e => { setForm(f => ({ ...f, name: e.target.value })); setNameError(""); }}
                      className={cn(
                        "w-full glass-input rounded-lg px-3 py-2 text-sm text-foreground outline-none",
                        "placeholder:text-muted-foreground/50",
                        nameError && "border-destructive"
                      )}
                    />
                    {nameError && <p className="text-[11px] text-destructive mt-1">{nameError}</p>}
                  </div>

                  {/* Primary color */}
                  <div>
                    <label className="block text-xs font-medium text-muted-foreground mb-1.5">
                      Primary Color{" "}
                      <span className="text-muted-foreground/50">(buttons, links, active states)</span>
                    </label>
                    <div className="flex items-center gap-2">
                      <label className="relative cursor-pointer">
                        <input
                          type="color"
                          value={form.primaryHex}
                          onChange={e => setForm(f => ({ ...f, primaryHex: e.target.value }))}
                          className="sr-only"
                        />
                        <span
                          className="w-9 h-9 rounded-lg border-2 border-white shadow-md block ring-1 ring-black/10"
                          style={{ background: form.primaryHex }}
                        />
                      </label>
                      <input
                        type="text"
                        value={form.primaryHex}
                        onChange={e => {
                          const v = e.target.value;
                          if (/^#[0-9a-fA-F]{0,6}$/.test(v)) setForm(f => ({ ...f, primaryHex: v }));
                        }}
                        className="glass-input rounded-lg px-3 py-2 text-sm font-mono text-foreground outline-none w-28"
                      />
                    </div>
                  </div>

                  {/* Sidebar color */}
                  <div>
                    <label className="block text-xs font-medium text-muted-foreground mb-1.5">
                      Sidebar Color{" "}
                      <span className="text-muted-foreground/50">(navigation background)</span>
                    </label>
                    <div className="flex items-center gap-2">
                      <label className="relative cursor-pointer">
                        <input
                          type="color"
                          value={form.sidebarHex}
                          onChange={e => setForm(f => ({ ...f, sidebarHex: e.target.value }))}
                          className="sr-only"
                        />
                        <span
                          className="w-9 h-9 rounded-lg border-2 border-white shadow-md block ring-1 ring-black/10"
                          style={{ background: form.sidebarHex }}
                        />
                      </label>
                      <input
                        type="text"
                        value={form.sidebarHex}
                        onChange={e => {
                          const v = e.target.value;
                          if (/^#[0-9a-fA-F]{0,6}$/.test(v)) setForm(f => ({ ...f, sidebarHex: v }));
                        }}
                        className="glass-input rounded-lg px-3 py-2 text-sm font-mono text-foreground outline-none w-28"
                      />
                    </div>
                  </div>

                  {/* Radius */}
                  <div>
                    <label className="block text-xs font-medium text-muted-foreground mb-1.5">
                      Corner Radius
                    </label>
                    <div className="flex items-center gap-2">
                      {RADIUS_OPTIONS.map(opt => (
                        <button
                          key={opt.value}
                          onClick={() => setForm(f => ({ ...f, radius: opt.value }))}
                          className={cn(
                            "px-3 py-1.5 text-xs font-medium border transition-all",
                            form.radius === opt.value
                              ? "bg-primary text-primary-foreground border-primary"
                              : "border-border text-muted-foreground hover:border-primary/40",
                            opt.value === "0.25rem" ? "rounded"    :
                            opt.value === "0.5rem"  ? "rounded-md" : "rounded-full"
                          )}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* ── Right: live preview ── */}
                <div className="flex flex-col gap-3">
                  <p className="text-xs font-medium text-muted-foreground">Live Preview</p>

                  <div
                    className="rounded-xl overflow-hidden border border-black/[0.06] shadow-sm"
                    style={{ borderRadius: form.radius }}
                  >
                    <div className="flex h-28">
                      {/* Mini sidebar */}
                      <div className="w-14 flex flex-col gap-1.5 p-2" style={{ background: form.sidebarHex }}>
                        <div className="w-6 h-6 rounded flex items-center justify-center text-[8px] font-bold text-white/80 bg-white/10">
                          {form.name ? form.name.slice(0, 2).toUpperCase() : "??"}
                        </div>
                        {[1, 2, 3].map(i => (
                          <div
                            key={i}
                            className="flex items-center gap-1 px-1 py-0.5 rounded"
                            style={{ background: i === 1 ? form.primaryHex + "30" : "transparent" }}
                          >
                            <div className="w-2 h-2 rounded-sm bg-white/40 flex-shrink-0" />
                            <div className="h-1 rounded flex-1 bg-white/20" />
                          </div>
                        ))}
                      </div>

                      {/* Mini content */}
                      <div className="flex-1 flex flex-col gap-1.5 p-2.5 bg-white">
                        <div className="flex items-center justify-between">
                          <div className="h-1.5 w-12 rounded" style={{ background: form.primaryHex }} />
                          <div
                            className="h-4 w-10 rounded text-[7px] font-bold flex items-center justify-center text-white"
                            style={{ background: form.primaryHex, borderRadius: `calc(${form.radius} * 0.6)` }}
                          >
                            Save
                          </div>
                        </div>
                        <div className="flex gap-2 mt-1">
                          {[40, 55, 35].map((w, i) => (
                            <div
                              key={i}
                              className="rounded-md p-1.5 border border-black/[0.06] flex-1"
                              style={{ borderRadius: `calc(${form.radius} * 0.6)` }}
                            >
                              <div className="h-1.5 w-full rounded mb-1"
                                   style={{ background: form.primaryHex + "60" }} />
                              <div className="h-1 rounded bg-black/10" style={{ width: `${w}%` }} />
                            </div>
                          ))}
                        </div>
                        <div className="flex gap-1 mt-0.5">
                          <div className="h-1 flex-1 rounded bg-black/8" />
                          <div className="h-1 w-2/3 rounded bg-black/5" />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Color summary */}
                  <div className="flex items-center gap-3 text-[11px] text-muted-foreground">
                    <div className="flex items-center gap-1.5">
                      <span className="w-3 h-3 rounded-full border border-black/10"
                            style={{ background: form.primaryHex }} />
                      Primary
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="w-3 h-3 rounded-full border border-black/10"
                            style={{ background: form.sidebarHex }} />
                      Sidebar
                    </div>
                    <div className="flex items-center gap-1.5 ml-auto">
                      Radius: <strong className="text-foreground">{form.radius}</strong>
                    </div>
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center justify-end gap-2 mt-5 pt-4 border-t border-black/[0.05]">
                <button
                  onClick={resetForm}
                  className="px-4 py-2 text-xs font-medium text-muted-foreground border border-border rounded-lg hover:bg-black/[0.04] transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSave}
                  className="px-4 py-2 text-xs font-semibold bg-primary text-primary-foreground rounded-lg hover:opacity-90 transition-opacity flex items-center gap-1.5"
                >
                  <Check className="w-3.5 h-3.5" />
                  {editingTheme ? "Update Theme" : "Save & Apply Theme"}
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ─── Settings Page ──────────────────────────────────────── */

export default function SettingsPage() {
  return (
    <div className="p-4 md:p-8 max-w-4xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-1">
          <Settings className="w-6 h-6 text-primary" />
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Settings</h1>
        </div>
        <p className="text-sm text-muted-foreground">
          Customize the appearance of your workspace
        </p>
      </div>

      <ThemeSection />
    </div>
  );
}
