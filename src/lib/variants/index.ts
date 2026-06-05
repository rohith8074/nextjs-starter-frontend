import { cva } from "class-variance-authority";

/**
 * Option pill — selector buttons used across Settings tabs
 * (font pickers, density toggles, shadow selectors, etc.)
 */
export const optionPill = cva(
  "px-3 py-2 rounded-xl border text-xs font-semibold text-center transition-all cursor-pointer",
  {
    variants: {
      active: {
        true:  "bg-primary/5 border-primary text-primary",
        false: "border-border text-muted-foreground hover:bg-black/[0.01]",
      },
      size: {
        sm: "px-1.5 py-1.5 text-[10px]",
        md: "px-3 py-2 text-xs",
        lg: "px-4 py-2.5 text-sm",
      },
    },
    defaultVariants: {
      active: false,
      size: "md",
    },
  }
);

/**
 * Tab button — the horizontal tab strip in the customizer
 */
export const tabButton = cva(
  "px-4 py-3 flex items-center gap-1 border-b-2 border-transparent text-[10px] font-bold uppercase tracking-wider transition-all text-muted-foreground",
  {
    variants: {
      active: {
        true:  "text-primary border-primary bg-white",
        false: "hover:text-foreground",
      },
    },
    defaultVariants: { active: false },
  }
);

/**
 * Action button — save / cancel / destructive CTA buttons
 */
export const actionButton = cva(
  "px-4 py-2 rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5",
  {
    variants: {
      variant: {
        primary:     "bg-primary text-primary-foreground hover:opacity-95",
        secondary:   "border border-border bg-white text-muted-foreground hover:bg-black/[0.03]",
        destructive: "border border-destructive/20 bg-destructive/5 text-destructive hover:bg-destructive/10",
      },
    },
    defaultVariants: { variant: "secondary" },
  }
);

/**
 * Theme swatch card — the preset grid items
 */
export const themeCard = cva(
  "flex items-center justify-between p-2 rounded-xl border text-left transition-all relative group cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-primary",
  {
    variants: {
      active: {
        true:  "border-primary bg-primary/5 shadow-sm",
        false: "border-border hover:border-primary/20 hover:bg-black/[0.01]",
      },
    },
    defaultVariants: { active: false },
  }
);
