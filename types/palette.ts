export interface RGBA {
  r: number; // 0-255
  g: number; // 0-255
  b: number; // 0-255
  a: number; // 0-255
}

export interface HSVA {
  h: number; // 0-360
  s: number; // 0-100
  v: number; // 0-100
  a: number; // 0-255
}

export interface HSLA {
  h: number; // 0-360
  s: number; // 0-100
  l: number; // 0-100
  a: number; // 0-255
}

export interface ColorEntry {
  id: string;
  order: number;
  name: string;
  state: string;
  group: string;
  colorCode: string; // #AARRGGBB uppercase
  note: string;
}

export interface PaletteDocument {
  version: string;
  fileName: string;
  definitionName: string;
  entries: ColorEntry[];
  customStates: string[];
  customGroups: string[];
  favoriteColors: string[]; // #AARRGGBB
}

export type PickerMode = 'sliders' | 'wheel' | 'box';
export type ViewMode = 'table' | 'compact' | 'grid';
export type SortField = 'order' | 'name' | 'state' | 'group' | 'colorCode' | 'note' | 'hue' | 'luminance';
export type SortDirection = 'asc' | 'desc';

export type ActiveModal =
  | null
  | 'import-export'
  | 'harmony'
  | 'contrast'
  | 'bulk-edit'
  | 'manage-filters'
  | 'save-as'
  | 'shortcuts'
  | 'picker-help'
  | 'about';
