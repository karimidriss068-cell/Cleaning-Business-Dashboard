import { describe, expect, it } from "vitest";
import { auroraFor, directionIds, directions, glassLevels, glassSpec, type DirectionId, type ThemeName } from "./brand";

import { HEADROOM, TEXT, UI, AAA, channels, contrast, hue, hueGap, over, pairs } from "@/lib/theme/contrast";

const combos: [DirectionId, ThemeName][] = directionIds.flatMap((d) => (["dark", "light"] as ThemeName[]).map((t) => [d, t] as [DirectionId, ThemeName]));

describe.each(combos)("%s / %s contrast", (direction, theme) => {
  const p = directions[direction].palettes[theme];
  
  it.each(pairs)("%s", (_label, fg, bg, min) => {
    const ratio = contrast(p[fg], p[bg]);
    expect(ratio, `${p[fg]} on ${p[bg]} = ${ratio.toFixed(2)}`).toBeGreaterThanOrEqual(min + HEADROOM);
  });

  it("keeps text readable on every glass level over the worst-case backdrop", () => {
    // Behind glass can sit the canvas, the aurora blobs at their peak and where they overlap, or
    // another raised surface. Phones and reduced effects only make it more
    // solid (alpha floor), so the normal alpha is the worst case.
    const aurora = auroraFor(direction, theme);
    const overlap12 = over(p.accent, over(p.accent2, p.canvas, aurora.a2), aurora.a1);
    const overlap123 = over(p.accent, overlap12, aurora.a3);
    const backdrops = [p.canvas, over(p.accent, p.canvas, aurora.a1), over(p.accent2, p.canvas, aurora.a2), over(p.accent, p.canvas, aurora.a3), overlap12, overlap123, p.surfaceRaised, p.highlight];
    const k = glassSpec.brightness[theme];
    const scale = (hex: string) => "#" + channels(hex).map((v) => Math.min(255, Math.round(v * k)).toString(16).padStart(2, "0")).join("");
    for (const level of glassLevels) {
      for (const behind of backdrops) {
        const backdrop = scale(behind); // the glass dims or lifts what is behind it
        // The sheen lightens the panel: it is the worst case in dark (light text)
        // and absent is the worst case in light (dark text), so test both.
        for (const sheen of [0, glassSpec.sheen[theme]]) {
          const panel = over("#FFFFFF", over(p.surface, backdrop, glassSpec.alpha[theme][level]), sheen);
          for (const [name, fg] of [["text", p.text], ["textMuted", p.textMuted], ["accentText", p.accentText]] as const) {
            expect(contrast(fg, panel), `${level} glass, ${name} ${fg} on ${panel} (behind: ${behind}, sheen ${sheen})`).toBeGreaterThanOrEqual(TEXT + HEADROOM);
          }
        }
      }
    }
  });

  it("keeps text outside panels readable on the aurora at each blob's peak", () => {
    // Headings, eyebrows and descriptions sit on the page itself, so they sit
    // directly on the aurora. The blobs are far apart, so one at a time.
    const aurora = auroraFor(direction, theme);
    const peaks = [p.canvas, over(p.accent, p.canvas, aurora.a1), over(p.accent2, p.canvas, aurora.a2), over(p.accent, p.canvas, aurora.a3)];
    for (const backdrop of peaks) {
      for (const [name, fg] of [["text", p.text], ["textMuted", p.textMuted], ["accentText", p.accentText]] as const) {
        expect(contrast(fg, backdrop), `${name} ${fg} on ${backdrop}`).toBeGreaterThanOrEqual(TEXT + HEADROOM);
      }
    }
  });

  it("keeps text readable on flat tiles (no backdrop filter) over the raw backdrops", () => {
    const aurora = auroraFor(direction, theme);
    const o12 = over(p.accent, over(p.accent2, p.canvas, aurora.a2), aurora.a1);
    const raw = [p.canvas, o12, over(p.accent, o12, aurora.a3), p.surfaceRaised, p.highlight];
    for (const behind of raw) for (const sheen of [0, glassSpec.sheen[theme]]) {
      const panel = over("#FFFFFF", over(p.surface, behind, glassSpec.flatAlpha[theme]), sheen);
      for (const fg of [p.text, p.textMuted, p.accentText]) expect(contrast(fg, panel), `flat ${fg} on ${panel}`).toBeGreaterThanOrEqual(TEXT + HEADROOM);
    }
  });

  it("keeps the focus ring visible on the sidebar (its own colour where the sidebar is dark red)", () => {
    const ring = p.sidebarFocus ?? p.focus;
    expect(contrast(ring, p.sidebar), `${ring} on ${p.sidebar}`).toBeGreaterThanOrEqual(UI + HEADROOM);
    expect(contrast(ring, p.sidebarActiveBg), `${ring} on ${p.sidebarActiveBg}`).toBeGreaterThanOrEqual(UI + HEADROOM);
  });

  it("keeps crew text at AAA on the solid panel crew screens use", () => {
    expect(contrast(p.text, p.surface)).toBeGreaterThanOrEqual(AAA);
    expect(contrast(p.crewTextMuted, p.surface)).toBeGreaterThanOrEqual(AAA);
  });

  it("keeps status colors clearly separate from the accents (30 degrees of hue or more)", () => {
    for (const status of [p.successText, p.warningText, p.dangerText]) {
      expect(hueGap(p.accent, status), `accent ${p.accent} vs ${status}`).toBeGreaterThanOrEqual(30);
      expect(hueGap(p.accent2, status), `accent2 ${p.accent2} vs ${status}`).toBeGreaterThanOrEqual(30);
    }
  });
});

describe("palette shape", () => {
  it("defines every token as a 6-digit hex color in every direction and theme", () => {
    for (const [direction, theme] of combos) {
      for (const [token, value] of Object.entries(directions[direction].palettes[theme])) {
        expect(value, `${direction}.${theme}.${token}`).toMatch(/^#[0-9A-F]{6}$/);
      }
    }
  });

  it("uses no gold, brass, champagne or yellow outside the warning status", () => {
    for (const [direction, theme] of combos) {
      const p = directions[direction].palettes[theme];
      for (const [token, value] of Object.entries(p)) {
        if (token.startsWith("warning") || token === "chart5") continue;
        // Crimson & Cream's gold focus ring on its dark ground and oxblood sidebar (gold is allowed there, see below).
        if (direction === "crimson" && (token === "focus" || token === "sidebarFocus") && (theme === "dark" || token === "sidebarFocus")) continue;
        const h = hue(value);
        const [r, g, b] = channels(value);
        const saturated = Math.max(r, g, b) - Math.min(r, g, b) > 24;
        // Pale cream paper (lightness above 78%) and near-black browns are surfaces and ink, not gold.
        const lightness = (Math.max(r, g, b) + Math.min(r, g, b)) / 510;
        const paperOrInk = lightness > 0.78 || lightness < 0.12;
        expect(saturated && !paperOrInk && h >= 35 && h <= 65, `${direction}.${theme}.${token} ${value} reads gold/yellow`).toBe(false);
      }
    }
  });
});

describe("Crimson & Cream extras: oxblood, lacquer and gold", () => {
  const crimson = directions.crimson;
  for (const theme of ["light", "dark"] as ThemeName[]) {
    const x = crimson.extras?.[theme];
    const p = crimson.palettes[theme];
    it(`${theme}: cream text reads on oxblood and lacquer`, () => {
      expect(x).toBeDefined();
      if (!x) return;
      for (const ground of [x.oxblood, x.lacquer]) {
        expect(contrast(x.onOxblood, ground), `onOxblood on ${ground}`).toBeGreaterThanOrEqual(TEXT + HEADROOM);
        expect(contrast(x.onOxbloodMuted, ground), `onOxbloodMuted on ${ground}`).toBeGreaterThanOrEqual(TEXT + HEADROOM);
        expect(contrast(x.gold, ground), `gold on ${ground}`).toBeGreaterThanOrEqual(TEXT + HEADROOM);
      }
    });
    it(`${theme}: gold is only for dark grounds, never text on a cream surface`, () => {
      if (!x) return;
      // On the light canvas, surface and raised surface gold is below the UI minimum, so it can't pass as text or an icon there.
      if (theme === "light") for (const bg of [p.canvas, p.surface, p.surfaceRaised]) expect(contrast(x.gold, bg), `gold on ${bg}`).toBeLessThan(UI);
    });
    it(`${theme}: the sidebar is the oxblood ground and every extra is a 6-digit hex`, () => {
      if (!x) return;
      expect(p.sidebar).toBe(x.oxblood);
      expect(p.sidebarActiveBg).toBe(x.lacquer);
      for (const v of Object.values(x)) expect(v).toMatch(/^#[0-9A-F]{6}$/);
    });
  }
  it("is the default direction, listed first, with its own names for light and dark", () => {
    expect(directionIds[0]).toBe("crimson");
    expect(crimson.themeNames).toEqual({ light: "Crimson & Cream", dark: "Lacquer" });
  });
});
