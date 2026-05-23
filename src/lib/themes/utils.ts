export function hexToHslParts(hex: string): { h: number; s: number; l: number } {
  const raw = hex.replace("#", "");
  const r = parseInt(raw.slice(0, 2), 16) / 255;
  const g = parseInt(raw.slice(2, 4), 16) / 255;
  const b = parseInt(raw.slice(4, 6), 16) / 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;

  let h = 0;
  let s = 0;

  if (max !== min) {
    const d = max - min;
    s = d / (1 - Math.abs(2 * l - 1));
    switch (max) {
      case r: h = ((g - b) / d + (g < b ? 6 : 0)) / 6; break;
      case g: h = ((b - r) / d + 2) / 6; break;
      case b: h = ((r - g) / d + 4) / 6; break;
    }
  }

  return {
    h: Math.round(h * 360),
    s: Math.round(s * 100),
    l: Math.round(l * 100),
  };
}

export function hslStr(h: number, s: number, l: number): string {
  return `${h} ${Math.max(0, Math.min(100, Math.round(s)))}% ${Math.max(0, Math.min(100, Math.round(l)))}%`;
}

export function generateThemeVars(
  primaryHex: string,
  sidebarHex: string,
  radius: string
): Record<string, string> {
  const p = hexToHslParts(primaryHex);
  const sb = hexToHslParts(sidebarHex);

  // Derived muted values — low saturation tint of primary hue
  const mutedS = Math.min(p.s * 0.1, 12);
  const fgS = Math.min(p.s * 0.15, 18);

  // Sidebar accent is slightly lighter than the sidebar bg
  const sbAccentL = Math.min(sb.l + 8, 30);
  const sbAccentS = Math.max(sb.s - 5, 5);

  // Sidebar primary text color — lighter shade of brand primary
  const sidebarPrimaryL = Math.min(p.l + 18, 78);

  // Primary text on light bg — darker shade if primary is too light
  const primaryForeground = p.l > 60 ? hslStr(p.h, p.s, 8) : "0 0% 100%";

  return {
    "--background":                   hslStr(p.h, mutedS, 98),
    "--foreground":                   hslStr(p.h, fgS, 8),
    "--card":                         "0 0% 100%",
    "--card-foreground":              hslStr(p.h, fgS, 8),
    "--popover":                      "0 0% 100%",
    "--popover-foreground":           hslStr(p.h, fgS, 8),
    "--primary":                      hslStr(p.h, p.s, p.l),
    "--primary-foreground":           primaryForeground,
    "--secondary":                    hslStr(p.h, Math.round(p.s * 0.55), Math.min(p.l + 22, 72)),
    "--secondary-foreground":         "0 0% 100%",
    "--muted":                        hslStr(p.h, mutedS, 93),
    "--muted-foreground":             hslStr(p.h, Math.min(p.s * 0.2, 20), 45),
    "--accent":                       hslStr(p.h, p.s, Math.max(p.l - 14, 8)),
    "--accent-foreground":            "0 0% 100%",
    "--destructive":                  "0 84% 55%",
    "--destructive-foreground":       "0 0% 100%",
    "--success":                      "152 60% 40%",
    "--success-foreground":           "0 0% 100%",
    "--warning":                      "38 92% 50%",
    "--warning-foreground":           "0 0% 10%",
    "--border":                       hslStr(p.h, mutedS, 88),
    "--input":                        hslStr(p.h, mutedS, 88),
    "--ring":                         hslStr(p.h, p.s, p.l),
    "--radius":                       radius,
    "--chart-1":                      hslStr(p.h, p.s, p.l),
    "--chart-2":                      hslStr(p.h, Math.round(p.s * 0.6), Math.min(p.l + 16, 75)),
    "--chart-3":                      hslStr(p.h, p.s, Math.max(p.l - 14, 12)),
    "--chart-4":                      hslStr(p.h, Math.round(p.s * 0.4), Math.min(p.l + 26, 82)),
    "--chart-5":                      hslStr(p.h, Math.round(p.s * 0.8), Math.max(p.l - 7, 16)),
    "--sidebar":                      hslStr(sb.h, sb.s, sb.l),
    "--sidebar-foreground":           "0 0% 92%",
    "--sidebar-primary":              hslStr(p.h, p.s, sidebarPrimaryL),
    "--sidebar-primary-foreground":   "0 0% 100%",
    "--sidebar-accent":               hslStr(sb.h, sbAccentS, sbAccentL),
    "--sidebar-accent-foreground":    "0 0% 100%",
    "--sidebar-border":               hslStr(sb.h, sbAccentS, Math.min(sb.l + 5, 22)),
    "--sidebar-ring":                 hslStr(p.h, p.s, p.l),
  };
}
