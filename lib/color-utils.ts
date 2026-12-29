import type { ColorEntry, HSLA, HSVA, RGBA } from '@/types/palette';

export function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val));
}

function toHexByte(n: number): string {
  return clamp(Math.round(n), 0, 255).toString(16).padStart(2, '0').toUpperCase();
}

export function rgbaToRgbHex({ r, g, b }: RGBA): string {
  return `#${toHexByte(r)}${toHexByte(g)}${toHexByte(b)}`;
}

export function rgbaToArgbHex({ r, g, b, a }: RGBA): string {
  return `#${toHexByte(a)}${toHexByte(r)}${toHexByte(g)}${toHexByte(b)}`;
}

export function rgbaToCssRgba({ r, g, b, a }: RGBA): string {
  const alpha = +(clamp(a, 0, 255) / 255).toFixed(3);
  return `rgba(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)}, ${alpha})`;
}

export function rgbaToSpaceRgb255({ r, g, b, a }: RGBA): string {
  return `rgb(${Math.round(r)} ${Math.round(g)} ${Math.round(b)} / ${Math.round(a)})`;
}

export function rgbaToCssModern({ r, g, b, a }: RGBA): string {
  const pct = Math.round((clamp(a, 0, 255) / 255) * 100);
  return `rgb(${Math.round(r)} ${Math.round(g)} ${Math.round(b)} / ${pct}%)`;
}

export function parseColorString(input: string): RGBA | null {
  const raw = input.trim();
  if (!raw) return null;

  // Hex formats: #RGB, #RRGGBB, #AARRGGBB (with or without leading #)
  const hexClean = raw.startsWith('#') ? raw.slice(1) : raw;
  if (/^[0-9a-fA-F]{3}$/.test(hexClean)) {
    const r = parseInt(hexClean[0] + hexClean[0], 16);
    const g = parseInt(hexClean[1] + hexClean[1], 16);
    const b = parseInt(hexClean[2] + hexClean[2], 16);
    return { r, g, b, a: 255 };
  }
  if (/^[0-9a-fA-F]{6}$/.test(hexClean)) {
    const r = parseInt(hexClean.slice(0, 2), 16);
    const g = parseInt(hexClean.slice(2, 4), 16);
    const b = parseInt(hexClean.slice(4, 6), 16);
    return { r, g, b, a: 255 };
  }
  if (/^[0-9a-fA-F]{8}$/.test(hexClean)) {
    // ARGB (#AARRGGBB) — matches Color Palette Builder format (#FF1E2336, #803558A6, #C796B3FE)
    const a = parseInt(hexClean.slice(0, 2), 16);
    const r = parseInt(hexClean.slice(2, 4), 16);
    const g = parseInt(hexClean.slice(4, 6), 16);
    const b = parseInt(hexClean.slice(6, 8), 16);
    return { r, g, b, a };
  }

  // rgb(75 140 255 / 255) or rgb(75 140 255 / 50%) or rgba(75, 140, 255, 0.5)
  const rgbMatch = raw.match(
    /^rgba?\(\s*([\d.]+)\s*[,\s]\s*([\d.]+)\s*[,\s]\s*([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)$/i
  );
  if (rgbMatch) {
    const r = clamp(Math.round(parseFloat(rgbMatch[1])), 0, 255);
    const g = clamp(Math.round(parseFloat(rgbMatch[2])), 0, 255);
    const b = clamp(Math.round(parseFloat(rgbMatch[3])), 0, 255);
    let a = 255;
    if (rgbMatch[4] !== undefined) {
      const aStr = rgbMatch[4];
      if (aStr.endsWith('%')) {
        a = clamp(Math.round((parseFloat(aStr) / 100) * 255), 0, 255);
      } else {
        const num = parseFloat(aStr);
        a = num <= 1 && aStr.includes('.') ? clamp(Math.round(num * 255), 0, 255) : clamp(Math.round(num), 0, 255);
      }
    }
    return { r, g, b, a };
  }

  return null;
}

/**
 * Parse the literal sRGB hex/rgb subset supported by CSS/SCSS imports.
 * Unlike the editor's native ARGB strings and byte-alpha picker output,
 * CSS uses #RRGGBBAA and a normalized (0–1 or percentage) alpha channel.
 */
function parseCssColorString(input: string): RGBA | null {
  const raw = input.trim();
  const hex = raw.match(/^#([\da-f]{3}|[\da-f]{4}|[\da-f]{6}|[\da-f]{8})$/i);
  if (hex) {
    const value = hex[1];
    const expanded = value.length <= 4
      ? [...value].map((digit) => digit + digit).join('')
      : value;
    return {
      r: parseInt(expanded.slice(0, 2), 16),
      g: parseInt(expanded.slice(2, 4), 16),
      b: parseInt(expanded.slice(4, 6), 16),
      a: expanded.length === 8 ? parseInt(expanded.slice(6, 8), 16) : 255,
    };
  }

  const rgb = raw.match(/^rgba?\(([\s\S]*)\)$/i);
  if (!rgb) return null;

  // CSS has two RGB syntaxes: comma-separated legacy channels (optional
  // comma alpha), and space-separated modern channels (optional slash alpha).
  // Do not accept a mixture of the two, or partial numeric tokens.
  const body = rgb[1].trim();
  const legacy = body.includes(',');
  const parts = legacy ? body.split(',').map((part) => part.trim()) : body.split('/');
  if (legacy ? parts.length !== 3 && parts.length !== 4 : parts.length > 2) return null;
  const channels = legacy ? parts.slice(0, 3) : parts[0].trim().split(/\s+/);
  const alpha = legacy ? parts[3] : parts[1]?.trim();
  if (channels.length !== 3) return null;
  if (legacy && channels.some((channel) => channel.endsWith('%') !== channels[0].endsWith('%'))) {
    return null;
  }

  const parseNumber = (token: string): number | null => {
    if (!/^[+-]?(?:\d+|\d*\.\d+)(?:e[+-]?\d+)?%?$/i.test(token)) return null;
    const number = parseFloat(token);
    return Number.isFinite(number) ? number : null;
  };
  const rgbByte = (token: string): number | null => {
    const number = parseNumber(token);
    if (number === null) return null;
    return Math.round(clamp(token.endsWith('%') ? (number / 100) * 255 : number, 0, 255));
  };
  const [r, g, b] = channels.map(rgbByte);
  if (r === null || g === null || b === null) return null;

  let a = 255;
  if (alpha !== undefined) {
    const number = parseNumber(alpha);
    if (number === null) return null;
    // CSS's integer 1 is fully opaque, not one byte of opacity.
    a = Math.round(clamp(alpha.endsWith('%') ? number / 100 : number, 0, 1) * 255);
  }
  return { r, g, b, a };
}

export function argbHexToRgba(hex: string): RGBA {
  return parseColorString(hex) ?? { r: 75, g: 140, b: 255, a: 255 };
}

export function rgbaToHsva({ r, g, b, a }: RGBA): HSVA {
  const rn = clamp(r, 0, 255) / 255;
  const gn = clamp(g, 0, 255) / 255;
  const bn = clamp(b, 0, 255) / 255;

  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const d = max - min;

  let h = 0;
  if (d !== 0) {
    switch (max) {
      case rn:
        h = ((gn - bn) / d) % 6;
        break;
      case gn:
        h = (bn - rn) / d + 2;
        break;
      case bn:
        h = (rn - gn) / d + 4;
        break;
    }
    h *= 60;
    if (h < 0) h += 360;
  }

  const s = max === 0 ? 0 : (d / max) * 100;
  const v = max * 100;

  return { h, s, v, a: clamp(Math.round(a), 0, 255) };
}

export function hsvaToRgba({ h, s, v, a }: HSVA): RGBA {
  const hn = ((h % 360) + 360) % 360;
  const sn = clamp(s, 0, 100) / 100;
  const vn = clamp(v, 0, 100) / 100;

  const c = vn * sn;
  const x = c * (1 - Math.abs(((hn / 60) % 2) - 1));
  const m = vn - c;

  let rp = 0;
  let gp = 0;
  let bp = 0;

  if (hn < 60) {
    rp = c;
    gp = x;
  } else if (hn < 120) {
    rp = x;
    gp = c;
  } else if (hn < 180) {
    gp = c;
    bp = x;
  } else if (hn < 240) {
    gp = x;
    bp = c;
  } else if (hn < 300) {
    rp = x;
    bp = c;
  } else {
    rp = c;
    bp = x;
  }

  return {
    r: clamp(Math.round((rp + m) * 255), 0, 255),
    g: clamp(Math.round((gp + m) * 255), 0, 255),
    b: clamp(Math.round((bp + m) * 255), 0, 255),
    a: clamp(Math.round(a), 0, 255),
  };
}

export function rgbaToHsla({ r, g, b, a }: RGBA): HSLA {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const d = max - min;
  const l = (max + min) / 2;

  let h = 0;
  let s = 0;
  if (d !== 0) {
    s = d / (1 - Math.abs(2 * l - 1));
    switch (max) {
      case rn:
        h = ((gn - bn) / d) % 6;
        break;
      case gn:
        h = (bn - rn) / d + 2;
        break;
      case bn:
        h = (rn - gn) / d + 4;
        break;
    }
    h *= 60;
    if (h < 0) h += 360;
  }

  return {
    h: Math.round(h),
    s: Math.round(s * 100),
    l: Math.round(l * 100),
    a: Math.round(a),
  };
}

export function hslaToRgba({ h, s, l, a }: HSLA): RGBA {
  const hn = ((h % 360) + 360) % 360;
  const sn = clamp(s, 0, 100) / 100;
  const ln = clamp(l, 0, 100) / 100;

  const c = (1 - Math.abs(2 * ln - 1)) * sn;
  const x = c * (1 - Math.abs(((hn / 60) % 2) - 1));
  const m = ln - c / 2;

  let rp = 0;
  let gp = 0;
  let bp = 0;
  if (hn < 60) {
    rp = c;
    gp = x;
  } else if (hn < 120) {
    rp = x;
    gp = c;
  } else if (hn < 180) {
    gp = c;
    bp = x;
  } else if (hn < 240) {
    gp = x;
    bp = c;
  } else if (hn < 300) {
    rp = x;
    bp = c;
  } else {
    rp = c;
    bp = x;
  }

  return {
    r: clamp(Math.round((rp + m) * 255), 0, 255),
    g: clamp(Math.round((gp + m) * 255), 0, 255),
    b: clamp(Math.round((bp + m) * 255), 0, 255),
    a: clamp(Math.round(a), 0, 255),
  };
}

export function relativeLuminance({ r, g, b }: RGBA): number {
  const toLinear = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

export function compositeOver(fg: RGBA, bg: RGBA): RGBA {
  const alpha = clamp(fg.a, 0, 255) / 255;
  return {
    r: Math.round(fg.r * alpha + bg.r * (1 - alpha)),
    g: Math.round(fg.g * alpha + bg.g * (1 - alpha)),
    b: Math.round(fg.b * alpha + bg.b * (1 - alpha)),
    a: 255,
  };
}

export function getContrastRatio(fg: RGBA, bg: RGBA): number {
  const flatBg = compositeOver(bg, { r: 12, g: 12, b: 16, a: 255 });
  const flatFg = compositeOver(fg, flatBg);
  const l1 = relativeLuminance(flatFg);
  const l2 = relativeLuminance(flatBg);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

export function getReadableIconColor(colorCode: string): '#FFFFFF' | '#111116' {
  const rgba = argbHexToRgba(colorCode);
  const flat = compositeOver(rgba, { r: 22, g: 22, b: 26, a: 255 });
  return relativeLuminance(flat) > 0.36 ? '#111116' : '#FFFFFF';
}

export type HarmonyType =
  | 'complementary'
  | 'analogous'
  | 'triadic'
  | 'split-complementary'
  | 'tetradic'
  | 'monochromatic';

export function generateHarmony(
  baseHex: string,
  type: HarmonyType
): { label: string; colorCode: string }[] {
  const baseRgba = argbHexToRgba(baseHex);
  const base = rgbaToHsva(baseRgba);

  const shiftHue = (deg: number, sMod = 0, vMod = 0) =>
    rgbaToArgbHex(
      hsvaToRgba({
        h: (base.h + deg + 360) % 360,
        s: clamp(base.s + sMod, 0, 100),
        v: clamp(base.v + vMod, 0, 100),
        a: base.a,
      })
    );

  switch (type) {
    case 'complementary':
      return [
        { label: 'Base', colorCode: shiftHue(0) },
        { label: 'Complement', colorCode: shiftHue(180) },
        { label: 'Base Tint', colorCode: shiftHue(0, -24, 15) },
        { label: 'Complement Shade', colorCode: shiftHue(180, 10, -22) },
      ];
    case 'analogous':
      return [
        { label: 'Analogous -30°', colorCode: shiftHue(-30) },
        { label: 'Analogous -15°', colorCode: shiftHue(-15) },
        { label: 'Base', colorCode: shiftHue(0) },
        { label: 'Analogous +15°', colorCode: shiftHue(15) },
        { label: 'Analogous +30°', colorCode: shiftHue(30) },
      ];
    case 'triadic':
      return [
        { label: 'Base', colorCode: shiftHue(0) },
        { label: 'Triad +120°', colorCode: shiftHue(120) },
        { label: 'Triad +240°', colorCode: shiftHue(240) },
      ];
    case 'split-complementary':
      return [
        { label: 'Base', colorCode: shiftHue(0) },
        { label: 'Split +150°', colorCode: shiftHue(150) },
        { label: 'Split +210°', colorCode: shiftHue(210) },
      ];
    case 'tetradic':
      return [
        { label: 'Base', colorCode: shiftHue(0) },
        { label: 'Tetrad +90°', colorCode: shiftHue(90) },
        { label: 'Tetrad +180°', colorCode: shiftHue(180) },
        { label: 'Tetrad +270°', colorCode: shiftHue(270) },
      ];
    case 'monochromatic':
      return [
        { label: 'Shade -40', colorCode: shiftHue(0, 8, -40) },
        { label: 'Shade -20', colorCode: shiftHue(0, 4, -20) },
        { label: 'Base', colorCode: shiftHue(0) },
        { label: 'Tint +20', colorCode: shiftHue(0, -20, 15) },
        { label: 'Tint +40', colorCode: shiftHue(0, -40, 28) },
      ];
  }
}

export function slugifyEntryName(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'color';
}

export type ExportFormat = 'cpb' | 'css' | 'tailwind' | 'scss' | 'json' | 'itermcolors';

export function exportPaletteToFormat(
  entries: ColorEntry[],
  format: ExportFormat,
  meta: { fileName: string; definitionName: string; customStates: string[]; customGroups: string[]; favoriteColors: string[] }
): string {
  if (format === 'cpb') {
    return JSON.stringify(
      {
        version: '1.0.0',
        fileName: meta.fileName,
        definitionName: meta.definitionName,
        customStates: meta.customStates,
        customGroups: meta.customGroups,
        favoriteColors: meta.favoriteColors,
        entries,
      },
      null,
      2
    );
  }

  if (format === 'css') {
    const lines = entries.map((e) => {
      const rgba = argbHexToRgba(e.colorCode);
      const val = rgba.a === 255 ? rgbaToRgbHex(rgba) : rgbaToCssRgba(rgba);
      const note = e.note ? ` /* ${e.note} */` : '';
      return `  --${slugifyEntryName(e.name)}: ${val};${note}`;
    });
    return `:root {\n${lines.join('\n')}\n}`;
  }

  if (format === 'scss') {
    return entries
      .map((e) => {
        const rgba = argbHexToRgba(e.colorCode);
        const val = rgba.a === 255 ? rgbaToRgbHex(rgba) : rgbaToCssRgba(rgba);
        return `$${slugifyEntryName(e.name)}: ${val};`;
      })
      .join('\n');
  }

  if (format === 'tailwind') {
    const obj: Record<string, string> = {};
    for (const e of entries) {
      const rgba = argbHexToRgba(e.colorCode);
      obj[slugifyEntryName(e.name)] = rgba.a === 255 ? rgbaToRgbHex(rgba) : rgbaToCssRgba(rgba);
    }
    return `// tailwind.config.ts theme.extend.colors\nexport const paletteColors = ${JSON.stringify(obj, null, 2)};`;
  }

  if (format === 'json') {
    const obj: Record<string, { argb: string; hex: string; rgba: string; state: string; group: string; note: string }> = {};
    for (const e of entries) {
      const rgba = argbHexToRgba(e.colorCode);
      obj[e.name] = {
        argb: e.colorCode,
        hex: rgbaToRgbHex(rgba),
        rgba: rgbaToCssRgba(rgba),
        state: e.state,
        group: e.group,
        note: e.note,
      };
    }
    return JSON.stringify(obj, null, 2);
  }

  // iTerm2 .itermcolors XML plist
  const dicts = entries
    .map((e) => {
      const { r, g, b, a } = argbHexToRgba(e.colorCode);
      return `  <key>${e.name}</key>
  <dict>
    <key>Alpha Component</key>
    <real>${(a / 255).toFixed(6)}</real>
    <key>Blue Component</key>
    <real>${(b / 255).toFixed(6)}</real>
    <key>Color Space</key>
    <string>sRGB</string>
    <key>Green Component</key>
    <real>${(g / 255).toFixed(6)}</real>
    <key>Red Component</key>
    <real>${(r / 255).toFixed(6)}</real>
  </dict>`;
    })
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
${dicts}
</dict>
</plist>`;
}

export function parseImportedPalette(text: string): {
  entries: Omit<ColorEntry, 'id' | 'order'>[];
  fileName?: string;
  definitionName?: string;
  customStates?: string[];
  customGroups?: string[];
  favoriteColors?: string[];
} | null {
  const trimmed = text.trim();
  if (!trimmed) return null;

  // 1. Try JSON / .cpb
  if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
    try {
      const parsed = JSON.parse(trimmed);
      if (parsed && Array.isArray(parsed.entries)) {
        const entries = parsed.entries
          .filter((e: unknown) => typeof e === 'object' && e !== null)
          .map((e: Record<string, unknown>, i: number) => {
            const rawCode = String(e.colorCode ?? e.argb ?? e.hex ?? '#FF4B8CFF');
            const rgba = argbHexToRgba(rawCode);
            return {
              name: String(e.name ?? `Color ${i + 1}`),
              state: String(e.state ?? 'All'),
              group: String(e.group ?? 'All'),
              colorCode: rgbaToArgbHex(rgba),
              note: String(e.note ?? ''),
            };
          });
        return {
          entries,
          fileName: typeof parsed.fileName === 'string' ? parsed.fileName : undefined,
          definitionName: typeof parsed.definitionName === 'string' ? parsed.definitionName : undefined,
          customStates: Array.isArray(parsed.customStates) ? parsed.customStates.map(String) : undefined,
          customGroups: Array.isArray(parsed.customGroups) ? parsed.customGroups.map(String) : undefined,
          favoriteColors: Array.isArray(parsed.favoriteColors) ? parsed.favoriteColors.map(String) : undefined,
        };
      }
      if (Array.isArray(parsed)) {
        const entries = parsed.map((item, i) => {
          if (typeof item === 'string') {
            return {
              name: `Color ${i + 1}`,
              state: 'All',
              group: 'All',
              colorCode: rgbaToArgbHex(argbHexToRgba(item)),
              note: '',
            };
          }
          const rec = item as Record<string, unknown>;
          return {
            name: String(rec.name ?? `Color ${i + 1}`),
            state: String(rec.state ?? 'All'),
            group: String(rec.group ?? 'All'),
            colorCode: rgbaToArgbHex(argbHexToRgba(String(rec.colorCode ?? rec.hex ?? '#FF4B8CFF'))),
            note: String(rec.note ?? ''),
          };
        });
        return { entries };
      }
      if (typeof parsed === 'object' && parsed !== null) {
        const entries: Omit<ColorEntry, 'id' | 'order'>[] = [];
        for (const [key, val] of Object.entries(parsed)) {
          if (typeof val === 'string') {
            const rgba = parseColorString(val);
            if (rgba) {
              entries.push({ name: key, state: 'All', group: 'All', colorCode: rgbaToArgbHex(rgba), note: '' });
            }
          } else if (typeof val === 'object' && val !== null) {
            const rec = val as Record<string, unknown>;
            const raw = String(rec.argb ?? rec.colorCode ?? rec.hex ?? rec.rgba ?? '');
            const rgba = parseColorString(raw);
            if (rgba) {
              entries.push({
                name: key,
                state: String(rec.state ?? 'All'),
                group: String(rec.group ?? 'All'),
                colorCode: rgbaToArgbHex(rgba),
                note: String(rec.note ?? ''),
              });
            }
          }
        }
        if (entries.length > 0) return { entries };
      }
    } catch {
      // fall through to regex parsers
    }
  }

  // 2. Try CSS / SCSS variables. Strip comments before reading declarations
  // and accept the optional final semicolon. Keep CSS parsing separate from
  // .cpb, JSON and plain ARGB lists so existing native colours do not change.
  const cssEntries: Omit<ColorEntry, 'id' | 'order'>[] = [];
  const cssSource = trimmed.replace(/\/\*[\s\S]*?\*\//g, ' ');
  const cssRegex = /(?:--|\$)([a-zA-Z0-9_-]+)\s*:\s*([^;{}]*)(?:;|(?=}|$))/g;
  let match: RegExpExecArray | null;
  while ((match = cssRegex.exec(cssSource)) !== null) {
    const rgba = parseCssColorString(match[2].trim());
    if (rgba) {
      const prettyName = match[1]
        .replace(/[-_]+/g, ' ')
        .replace(/\b\w/g, (c) => c.toUpperCase());
      cssEntries.push({
        name: prettyName,
        state: 'All',
        group: 'All',
        colorCode: rgbaToArgbHex(rgba),
        note: '',
      });
    }
  }
  if (cssEntries.length > 0) return { entries: cssEntries };
  // A recognized stylesheet with unsupported values is not a native hex
  // list. Falling through could silently reorder CSS alpha or import a
  // gradient's stops as unrelated swatches.
  if (/(?:--|\$)[a-zA-Z0-9_-]+\s*:/.test(trimmed)) return null;

  // 3. Try plain list of hex codes
  const hexMatches = trimmed.match(/#[0-9a-fA-F]{6,8}\b/g);
  if (hexMatches && hexMatches.length > 0) {
    return {
      entries: hexMatches.map((h, i) => ({
        name: `Imported Color ${i + 1}`,
        state: 'All',
        group: 'All',
        colorCode: rgbaToArgbHex(argbHexToRgba(h)),
        note: '',
      })),
    };
  }

  return null;
}
