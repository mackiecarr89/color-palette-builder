import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  argbHexToRgba,
  exportPaletteToFormat,
  parseColorString,
  parseImportedPalette,
  rgbaToArgbHex,
  rgbaToSpaceRgb255,
} from '../lib/color-utils.ts';
import type { ColorEntry } from '../types/palette.ts';

const expected = { r: 0, g: 229, b: 255, a: 128 };

test('CSS and SCSS alpha values use CSS channel order and units', () => {
  const cases = [
    ['#00e5ff80', '#8000E5FF'],
    ['#0ef8', '#8800EEFF'],
    ['#0ef', '#FF00EEFF'],
    ['#00e5ff', '#FF00E5FF'],
    ['rgb(0 229 255 / 1)', '#FF00E5FF'],
    ['rgba(0, 229, 255, 1)', '#FF00E5FF'],
    ['rgba(0, 229, 255, 0.5)', '#8000E5FF'],
    ['rgb(0 229 255 / 50%)', '#8000E5FF'],
    ['rgb(0% 100% 50% / 0.5)', '#8000FF80'],
    ['rgb(0, 229, 255)', '#FF00E5FF'],
    ['rgb(0 229 255 / 0)', '#0000E5FF'],
    ['rgb(0 229 255 / 2)', '#FF00E5FF'],
    ['rgb(-10 300 0 / -0.5)', '#0000FF00'],
  ];
  for (const [value, argb] of cases) {
    for (const text of [`:root { --focus-ring: ${value}; }`, `$focus-ring: ${value};`]) {
      const imported = parseImportedPalette(text);
      assert.equal(imported?.entries.length, 1, text);
      assert.equal(imported?.entries[0]?.name, 'Focus Ring', text);
      assert.equal(imported?.entries[0]?.colorCode, argb, text);
    }
  }
  assert.deepEqual(argbHexToRgba(parseImportedPalette('--focus-ring: #00e5ff80;')!.entries[0].colorCode), expected);
});

test('CSS comments and optional final semicolons do not change colours', () => {
  const imported = parseImportedPalette(`:root {
    /* --ignore: #aabbccdd; */
    --focus-ring: #00e5ff80 /* translucent */;
    --opaque: rgb(0 229 255 / 1)
  }`);
  assert.deepEqual(imported?.entries.map(({ name, colorCode }) => [name, colorCode]), [
    ['Focus Ring', '#8000E5FF'], ['Opaque', '#FF00E5FF'],
  ]);
  assert.equal(parseImportedPalette('$focus-ring: #00e5ff80')?.entries[0].colorCode, '#8000E5FF');
});

test('unsupported or malformed CSS must not fall back to native hex parsing', () => {
  for (const value of [
    'linear-gradient(#00e5ff80, #ff0000)',
    'rgb(0, 229 255 / 1)',
    'rgba(0 229 255, 1)',
    'rgb(0 229 255 / .)',
    '#00e5ff80 extra',
    '00e5ff80',
  ]) {
    assert.equal(parseImportedPalette(`--bad: ${value};`), null, value);
  }
  const mixed = parseImportedPalette('--bad: linear-gradient(#00e5ff80, #ff0000); --good: #00e5ff80;');
  assert.deepEqual(mixed?.entries.map(({ colorCode }) => colorCode), ['#8000E5FF']);
});

test('native ARGB and the picker byte-alpha format retain their existing meaning', () => {
  for (const code of ['#803558A6', '#C796B3FE', '#0000E5FF', '#0100E5FF']) {
    const rgba = parseColorString(code)!;
    assert.equal(rgbaToArgbHex(rgba), code);
    assert.deepEqual(parseColorString(rgbaToSpaceRgb255(rgba)), rgba);
    assert.equal(parseImportedPalette(code)?.entries[0].colorCode, code);
  }
  assert.deepEqual(parseColorString('rgb(0 229 255 / 1)'), { ...expected, a: 1 });
});

test('CSS and SCSS export/import preserve every byte-alpha value', () => {
  const meta = { fileName: 'fixture', definitionName: 'Fixture', customStates: [], customGroups: [], favoriteColors: [] };
  const entries: ColorEntry[] = Array.from({ length: 256 }, (_, a) => ({
    id: String(a), order: a, name: `Color ${a}`, state: 'All', group: 'All',
    colorCode: rgbaToArgbHex({ ...expected, a }), note: '',
  }));
  for (const format of ['css', 'scss', 'cpb', 'json'] as const) {
    const imported = parseImportedPalette(exportPaletteToFormat(entries, format, meta));
    assert.deepEqual(imported?.entries.map(({ colorCode }) => colorCode), entries.map(({ colorCode }) => colorCode), format);
  }
});
