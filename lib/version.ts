export interface ReleaseNote {
  version: string;
  date: string;
  summary: string;
  changes: string[];
}

export const APP_VERSION = '1.0.0';
export const APP_NAME = 'Color Palette Builder';
export const RELEASE_DATE = '2026-12-21';

export const CHANGELOG_ENTRIES: ReleaseNote[] = [
  {
    version: '1.0.0',
    date: '2026-12-21',
    summary: 'Initial release of Color Palette Builder desktop web utility.',
    changes: [
      'Full-viewport dark desktop workspace matching native Color Palette Builder layout with zero page-level scrolling.',
      'Interactive HSV color wheel canvas, 2D saturation-value box, and RGB/HSV/HSL channel slider modes with Value and Alpha sliders.',
      'Favorite swatch pinning bar, live vertical color preview bar, and 4 synchronized editable/copyable color code readouts (#RRGGBB, #AARRGGBB, CSS rgb/alpha, and multi-format code output).',
      'High-density palette table preloaded with the 14 default entries, bidirectional color transfer buttons (Pick to Wheel / Apply from Wheel), inline editing, sorting, and live search/state/group filtering.',
      'Full File, Edit, Tools, and Help menus plus icon toolbar: undo/redo history, duplicate/delete, bulk editing, WCAG contrast checker, color harmony generator, swatch grid preview, custom state/group filter manager, and .cpb/JSON/CSS/Tailwind/SCSS/iTerm2 import & export.',
    ],
  },
];
