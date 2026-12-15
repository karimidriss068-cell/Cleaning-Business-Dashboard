// Contrast maths and the list of colour pairs every direction and theme must clear (DESIGN.md section 2).
// One copy: brand.test.ts fails the build on a regression and /design/tokens shows the same ratios.
import type { Palette } from "@/config/brand";

// WCAG 2.2 relative luminance and contrast ratio.
export function channels(hex: string): number[] {
  return (hex.replace("#", "").match(/../g) ?? []).map((x) => parseInt(x, 16));
}
export function luminance(hex: string): number {
  const [r, g, b] = channels(hex).map((v) => {
    const c = v / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}
/** `top` at `alpha` over `bottom`, as an opaque hex (how a glass panel reads). */
export function over(top: string, bottom: string, alpha: number): string {
  const t = channels(top);
  const b = channels(bottom);
  return "#" + t.map((v, i) => Math.round(v * alpha + b[i] * (1 - alpha)).toString(16).padStart(2, "0")).join("");
}
export function hue(hex: string): number {
  const [r, g, b] = channels(hex).map((v) => v / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  if (max === min) return 0;
  const d = max - min;
  const h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return (h * 60 + 360) % 360;
}
export const hueGap = (a: string, b: string) => {
  const d = Math.abs(hue(a) - hue(b));
  return Math.min(d, 360 - d);
};

// Every pair must clear its WCAG minimum by this much (DESIGN.md section 2).
export const HEADROOM = 0.2;
export const TEXT = 4.5;
export const UI = 3;
export const AAA = 7;

export type Required_ = Exclude<keyof Palette, "sidebarFocus">;
export type Pair = [label: string, fg: Required_, bg: Required_, min: number];

export const pairs: Pair[] = [
  ["body text on canvas", "text", "canvas", TEXT],
  ["body text on surface", "text", "surface", TEXT],
  ["body text on raised surface", "text", "surfaceRaised", TEXT],
  ["body text on highlight panel", "text", "highlight", TEXT],
  ["muted text on canvas", "textMuted", "canvas", TEXT],
  ["muted text on surface", "textMuted", "surface", TEXT],
  ["muted text on raised surface", "textMuted", "surfaceRaised", TEXT],
  ["muted text on highlight panel", "textMuted", "highlight", TEXT],
  ["accent text on canvas", "accentText", "canvas", TEXT],
  ["accent text on surface", "accentText", "surface", TEXT],
  ["accent text on raised surface", "accentText", "surfaceRaised", TEXT],
  ["info pill text on info tint", "accentText", "infoSoft", TEXT],
  ["body text on info tint", "text", "infoSoft", TEXT],
  ["muted text on info tint", "textMuted", "infoSoft", TEXT],
  ["muted text on success tint", "textMuted", "successSoft", TEXT],
  ["muted text on warning tint", "textMuted", "warningSoft", TEXT],
  ["muted text on danger tint", "textMuted", "dangerSoft", TEXT],
  ["primary button label", "primaryLabel", "primary", TEXT],
  ["brand accent as icon on surface", "accent", "surface", UI],
  ["second accent on surface", "accent2", "surface", UI],
  ["second accent on raised surface", "accent2", "surfaceRaised", UI],
  ["input border on surface", "borderInput", "surface", UI],
  ["input border on canvas", "borderInput", "canvas", UI],
  ["focus ring on canvas", "focus", "canvas", UI],
  ["focus ring on surface", "focus", "surface", UI],
  ["success text on surface", "successText", "surface", TEXT],
  ["success text on success tint", "successText", "successSoft", TEXT],
  ["success fill label", "successLabel", "successFill", TEXT],
  ["warning text on surface", "warningText", "surface", TEXT],
  ["warning text on warning tint", "warningText", "warningSoft", TEXT],
  ["warning fill label", "warningLabel", "warningFill", TEXT],
  ["danger text on surface", "dangerText", "surface", TEXT],
  ["danger text on danger tint", "dangerText", "dangerSoft", TEXT],
  ["danger fill label", "dangerLabel", "dangerFill", TEXT],
  ["sidebar text", "sidebarText", "sidebar", TEXT],
  ["sidebar muted text", "sidebarTextMuted", "sidebar", TEXT],
  ["sidebar active text on active background", "sidebarActiveText", "sidebarActiveBg", TEXT],
  ["chart series 1 on surface", "chart1", "surface", UI],
  ["chart series 2 on surface", "chart2", "surface", UI],
  ["chart series 3 on surface", "chart3", "surface", UI],
  ["chart series 4 on surface", "chart4", "surface", UI],
  ["chart series 5 on surface", "chart5", "surface", UI],
  ["crew body text on surface (AAA)", "text", "surface", AAA],
  ["crew muted text on surface (AAA)", "crewTextMuted", "surface", AAA],
  ["crew muted text on canvas (AAA)", "crewTextMuted", "canvas", AAA],
  ["crew muted text on raised surface (AAA)", "crewTextMuted", "surfaceRaised", AAA],
];

