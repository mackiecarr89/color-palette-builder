import type { ColorEntry } from '@/types/palette';

export const DEFAULT_FAVORITE_COLORS: string[] = [
  '#FF18191E',
  '#FFFFFFFF',
  '#FFE56B6F',
  '#FFE8904F',
  '#FFE8C84F',
  '#FF3DD68C',
  '#FF3AD4D9',
  '#FF4B8CFF',
  '#FF9D5CE5',
];

export const DEFAULT_STATES: string[] = [
  'All',
  'Normal',
  'Hover',
  'Active',
  'Selected',
  'Focus',
  'Disabled',
];

export const DEFAULT_GROUPS: string[] = [
  'All',
  'Terminal',
  'ANSI',
  'Cursor',
  'Selection',
  'Surface',
  'Text',
  'Accent',
];

/**
 * Exact 14 default entries matching the reference Color Palette Builder workspace.
 */
export const DEFAULT_ENTRIES: ColorEntry[] = [
  { id: 'entry-1', order: 1, name: 'Tab Color', state: 'All', group: 'All', colorCode: '#FF1E2336', note: '' },
  { id: 'entry-2', order: 2, name: 'Selection Color', state: 'All', group: 'All', colorCode: '#FF323955', note: '' },
  { id: 'entry-3', order: 3, name: 'Selected Text Color', state: 'All', group: 'All', colorCode: '#FFC7D2FF', note: '' },
  { id: 'entry-4', order: 4, name: 'Link Color', state: 'All', group: 'All', colorCode: '#FF6AD7EB', note: '' },
  { id: 'entry-5', order: 5, name: 'Foreground Color', state: 'All', group: 'All', colorCode: '#FFBBC2E0', note: '' },
  { id: 'entry-6', order: 6, name: 'Cursor Text Color', state: 'All', group: 'All', colorCode: '#FF28B9D2', note: '' },
  { id: 'entry-7', order: 7, name: 'Cursor Guide Color', state: 'All', group: 'All', colorCode: '#C796B3FE', note: '' },
  { id: 'entry-8', order: 8, name: 'Cursor Color', state: 'All', group: 'All', colorCode: '#FFC0CAF5', note: '' },
  { id: 'entry-9', order: 9, name: 'Bold Color', state: 'All', group: 'All', colorCode: '#FFFF9E64', note: '' },
  { id: 'entry-10', order: 10, name: 'Badge Color', state: 'All', group: 'All', colorCode: '#803558A6', note: '' },
  { id: 'entry-11', order: 11, name: 'Background Color', state: 'All', group: 'All', colorCode: '#FF1B1F30', note: '' },
  { id: 'entry-12', order: 12, name: 'Ansi 10 Color', state: 'All', group: 'All', colorCode: '#FF41B59B', note: '' },
  { id: 'entry-13', order: 13, name: 'Ansi 1 Color', state: 'All', group: 'All', colorCode: '#FFF7768E', note: '' },
  { id: 'entry-14', order: 14, name: 'Ansi 0 Color', state: 'All', group: 'All', colorCode: '#FF414868', note: '' },
];

export interface PalettePreset {
  id: string;
  definitionName: string;
  fileName: string;
  entries: Omit<ColorEntry, 'id' | 'order'>[];
}

export const PALETTE_PRESETS: PalettePreset[] = [
  {
    id: 'default-cpb',
    definitionName: 'Color Palette Default',
    fileName: 'New Palette.cpb',
    entries: DEFAULT_ENTRIES.map(({ name, state, group, colorCode, note }) => ({
      name,
      state,
      group,
      colorCode,
      note,
    })),
  },
  {
    id: 'nord-frost',
    definitionName: 'Nord Frost Terminal',
    fileName: 'Nord Frost.cpb',
    entries: [
      { name: 'Background Color', state: 'Normal', group: 'Surface', colorCode: '#FF2E3440', note: 'Polar Night 0' },
      { name: 'Surface Elevated', state: 'Normal', group: 'Surface', colorCode: '#FF3B4252', note: 'Polar Night 1' },
      { name: 'Selection Color', state: 'Selected', group: 'Selection', colorCode: '#FF434C5E', note: 'Polar Night 2' },
      { name: 'Muted Comment', state: 'Disabled', group: 'Text', colorCode: '#FF4C566A', note: 'Polar Night 3' },
      { name: 'Foreground Color', state: 'Normal', group: 'Text', colorCode: '#FFD8DEE9', note: 'Snow Storm 0' },
      { name: 'Selected Text Color', state: 'Selected', group: 'Text', colorCode: '#FFECEFF4', note: 'Snow Storm 2' },
      { name: 'Frost Teal', state: 'Active', group: 'Accent', colorCode: '#FF8FBCBB', note: 'Nord 7' },
      { name: 'Frost Cyan', state: 'Hover', group: 'Accent', colorCode: '#FF88C0D0', note: 'Nord 8' },
      { name: 'Frost Blue', state: 'Focus', group: 'Accent', colorCode: '#FF81A1C1', note: 'Nord 9' },
      { name: 'Aurora Red', state: 'Normal', group: 'ANSI', colorCode: '#FFBF616A', note: 'Error / Ansi 1' },
      { name: 'Aurora Orange', state: 'Normal', group: 'ANSI', colorCode: '#FFD08770', note: 'Warning' },
      { name: 'Aurora Yellow', state: 'Normal', group: 'ANSI', colorCode: '#FFEBCB8B', note: 'Highlight' },
      { name: 'Aurora Green', state: 'Normal', group: 'ANSI', colorCode: '#FFA3BE8C', note: 'Success / Ansi 2' },
      { name: 'Aurora Violet', state: 'Normal', group: 'ANSI', colorCode: '#FFB48EAD', note: 'Keyword / Ansi 5' },
    ],
  },
  {
    id: 'carbon-ui',
    definitionName: 'Carbon Dark UI Tokens',
    fileName: 'Carbon UI.cpb',
    entries: [
      { name: 'Canvas Base', state: 'Normal', group: 'Surface', colorCode: '#FF0E0F12', note: 'App background' },
      { name: 'Panel Surface', state: 'Normal', group: 'Surface', colorCode: '#FF17181D', note: 'Sidebar & chrome' },
      { name: 'Control Fill', state: 'Normal', group: 'Surface', colorCode: '#FF22242C', note: 'Input background' },
      { name: 'Control Hover', state: 'Hover', group: 'Surface', colorCode: '#FF2C2F39', note: 'Interactive hover' },
      { name: 'Border Subtle', state: 'Normal', group: 'Surface', colorCode: '#FF343844', note: '1px hairlines' },
      { name: 'Primary Text', state: 'Normal', group: 'Text', colorCode: '#FFF2F4F8', note: 'High contrast copy' },
      { name: 'Secondary Text', state: 'Normal', group: 'Text', colorCode: '#FFA2A9B8', note: 'Labels & captions' },
      { name: 'Accent Teal', state: 'Active', group: 'Accent', colorCode: '#FF1F9A9E', note: 'Primary action' },
      { name: 'Accent Teal Hover', state: 'Hover', group: 'Accent', colorCode: '#FF29B3B8', note: 'Action hover' },
      { name: 'Focus Ring', state: 'Focus', group: 'Accent', colorCode: '#9934D0D6', note: '60% opacity ring' },
      { name: 'Status Success', state: 'Normal', group: 'Accent', colorCode: '#FF22C55E', note: 'Pass / valid' },
      { name: 'Status Warning', state: 'Normal', group: 'Accent', colorCode: '#FFF59E0B', note: 'Caution' },
      { name: 'Status Danger', state: 'Normal', group: 'Accent', colorCode: '#FFEF4444', note: 'Destructive' },
    ],
  },
];
