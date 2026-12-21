'use client';

import React, { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Palette,
  Plus,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { ActiveModal, ColorEntry } from '@/types/palette';
import {
  argbHexToRgba,
  clamp,
  exportPaletteToFormat,
  generateHarmony,
  getContrastRatio,
  getReadableIconColor,
  hsvaToRgba,
  parseImportedPalette,
  rgbaToArgbHex,
  rgbaToCssRgba,
  rgbaToHsva,
  type ExportFormat,
  type HarmonyType,
} from '@/lib/color-utils';
import { APP_NAME, APP_VERSION, CHANGELOG_ENTRIES, RELEASE_DATE } from '@/lib/version';

interface EditorModalsProps {
  activeModal: ActiveModal;
  onClose: () => void;
  fileName: string;
  definitionName: string;
  entries: ColorEntry[];
  selectedIds: Set<string>;
  activePickerArgb: string;
  customStates: string[];
  customGroups: string[];
  favoriteColors: string[];
  onRenameSave: (newFileName: string, newDefName: string, download: boolean) => void;
  onImportEntries: (
    imported: Omit<ColorEntry, 'id' | 'order'>[],
    mode: 'replace' | 'append',
    meta?: { fileName?: string; definitionName?: string }
  ) => void;
  onAddHarmonyColors: (items: { label: string; colorCode: string }[]) => void;
  onBulkUpdate: (opts: {
    state?: string;
    group?: string;
    hueDelta: number;
    satDelta: number;
    valDelta: number;
    alphaDelta: number;
  }) => void;
  onUpdateCustomLists: (states: string[], groups: string[]) => void;
  onPickHexToWheel: (argbHex: string) => void;
  onNotify: (msg: string) => void;
}

export default function EditorModals({
  activeModal,
  onClose,
  fileName,
  definitionName,
  entries,
  selectedIds,
  activePickerArgb,
  customStates,
  customGroups,
  favoriteColors,
  onRenameSave,
  onImportEntries,
  onAddHarmonyColors,
  onBulkUpdate,
  onUpdateCustomLists,
  onPickHexToWheel,
  onNotify,
}: EditorModalsProps) {
  // Import/Export state
  const [ieTab, setIeTab] = useState<'export' | 'import'>('export');
  const [exportFormat, setExportFormat] = useState<ExportFormat>('css');
  const [importText, setImportText] = useState('');
  const [importMode, setImportMode] = useState<'replace' | 'append'>('append');
  const [copiedExport, setCopiedExport] = useState(false);

  // Harmony state
  const [harmonyType, setHarmonyType] = useState<HarmonyType>('analogous');

  // Contrast state
  const [fgId, setFgId] = useState<string>(entries[4]?.id ?? entries[0]?.id ?? '');
  const [bgId, setBgId] = useState<string>(entries[10]?.id ?? entries[0]?.id ?? '');

  // Bulk edit state
  const [bulkState, setBulkState] = useState<string>('__KEEP__');
  const [bulkGroup, setBulkGroup] = useState<string>('__KEEP__');
  const [hueDelta, setHueDelta] = useState(0);
  const [satDelta, setSatDelta] = useState(0);
  const [valDelta, setValDelta] = useState(0);
  const [alphaDelta, setAlphaDelta] = useState(0);

  // Manage filters state
  const [newStateInput, setNewStateInput] = useState('');
  const [newGroupInput, setNewGroupInput] = useState('');

  // Save As state
  const [draftFile, setDraftFile] = useState(fileName);
  const [draftDef, setDraftDef] = useState(definitionName);

  const exportOutput = useMemo(() => {
    if (activeModal !== 'import-export') return '';
    return exportPaletteToFormat(entries, exportFormat, {
      fileName,
      definitionName,
      customStates,
      customGroups,
      favoriteColors,
    });
  }, [activeModal, entries, exportFormat, fileName, definitionName, customStates, customGroups, favoriteColors]);

  const harmonySwatches = useMemo(
    () => generateHarmony(activePickerArgb, harmonyType),
    [activePickerArgb, harmonyType]
  );

  if (!activeModal) return null;

  const fgEntry = entries.find((e) => e.id === fgId) ?? entries[0];
  const bgEntry = entries.find((e) => e.id === bgId) ?? entries[entries.length - 1] ?? entries[0];
  const contrastRatio =
    fgEntry && bgEntry
      ? getContrastRatio(argbHexToRgba(fgEntry.colorCode), argbHexToRgba(bgEntry.colorCode))
      : 1;

  const handleDownloadExport = () => {
    const extMap: Record<ExportFormat, string> = {
      cpb: 'cpb',
      css: 'css',
      tailwind: 'ts',
      scss: 'scss',
      json: 'json',
      itermcolors: 'itermcolors',
    };
    const baseName = fileName.replace(/\.[^.]+$/, '') || 'palette';
    const blob = new Blob([exportOutput], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${baseName}.${extMap[exportFormat]}`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify(`Downloaded ${baseName}.${extMap[exportFormat]}`);
  };

  const handleCopyExport = async () => {
    try {
      await navigator.clipboard.writeText(exportOutput);
      setCopiedExport(true);
      onNotify(`Copied ${exportFormat.toUpperCase()} to clipboard`);
      window.setTimeout(() => setCopiedExport(false), 1200);
    } catch {
      onNotify('Copy failed');
    }
  };

  const handleRunImport = () => {
    const parsed = parseImportedPalette(importText);
    if (!parsed || parsed.entries.length === 0) {
      onNotify('Could not recognize any colors in pasted input');
      return;
    }
    onImportEntries(parsed.entries, importMode, {
      fileName: parsed.fileName,
      definitionName: parsed.definitionName,
    });
    setImportText('');
    onClose();
  };

  const targetBulkCount = selectedIds.size > 0 ? selectedIds.size : entries.length;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-[600px] max-h-[85vh] rounded-[6px] bg-[#141418] border border-[#2F2F38] shadow-2xl flex flex-col overflow-hidden text-[#E8E8EF]">
        {/* Modal Header */}
        <div className="px-4 py-2.5 bg-[#0D0D11] border-b border-[#25252E] flex items-center justify-between">
          <div className="flex items-center gap-2 text-[13.5px] font-semibold text-white">
            <Palette className="w-4 h-4 text-[#2BC4C8]" />
            <span>
              {activeModal === 'import-export' && 'Import & Export Palette'}
              {activeModal === 'harmony' && 'Color Harmony Generator'}
              {activeModal === 'contrast' && 'WCAG Contrast Checker'}
              {activeModal === 'bulk-edit' && `Bulk Edit (${targetBulkCount} ${selectedIds.size > 0 ? 'Selected' : 'All'} Entries)`}
              {activeModal === 'manage-filters' && 'Manage Element States & Groups'}
              {activeModal === 'save-as' && 'Save As / Palette Settings'}
              {activeModal === 'shortcuts' && 'Keyboard Shortcuts'}
              {activeModal === 'picker-help' && 'Color Picker Guide'}
              {activeModal === 'about' && `About ${APP_NAME}`}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="w-6 h-6 rounded-[4px] hover:bg-[#25252E] text-[#A2A2B0] hover:text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-4 overflow-y-auto space-y-4 text-[13px]">
          {/* 1. IMPORT / EXPORT */}
          {activeModal === 'import-export' && (
            <>
              <div className="flex items-center gap-1 p-1 rounded-[5px] bg-[#0D0D11] border border-[#25252E] w-fit">
                <button
                  type="button"
                  onClick={() => setIeTab('export')}
                  className={`px-3 py-1 rounded-[4px] text-[12px] font-medium cursor-pointer transition-colors ${
                    ieTab === 'export' ? 'bg-[#1B8487] text-white' : 'text-[#A8A8B6] hover:text-white'
                  }`}
                >
                  Export
                </button>
                <button
                  type="button"
                  onClick={() => setIeTab('import')}
                  className={`px-3 py-1 rounded-[4px] text-[12px] font-medium cursor-pointer transition-colors ${
                    ieTab === 'import' ? 'bg-[#1B8487] text-white' : 'text-[#A8A8B6] hover:text-white'
                  }`}
                >
                  Import
                </button>
              </div>

              {ieTab === 'export' ? (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(
                      [
                        { id: 'cpb', label: '.cpb Project' },
                        { id: 'css', label: 'CSS Variables' },
                        { id: 'tailwind', label: 'Tailwind' },
                        { id: 'scss', label: 'SCSS' },
                        { id: 'json', label: 'JSON' },
                        { id: 'itermcolors', label: 'iTerm2 XML' },
                      ] as const
                    ).map((fmt) => (
                      <button
                        key={fmt.id}
                        type="button"
                        onClick={() => setExportFormat(fmt.id)}
                        className={`px-2.5 py-1 rounded-[4px] text-[12px] border transition-colors cursor-pointer ${
                          exportFormat === fmt.id
                            ? 'bg-[#184B4D] border-[#26A6AA] text-white'
                            : 'bg-[#1A1A20] border-[#2D2D36] text-[#C6C6D2] hover:border-[#42424F]'
                        }`}
                      >
                        {fmt.label}
                      </button>
                    ))}
                  </div>
                  <textarea
                    readOnly
                    value={exportOutput}
                    rows={12}
                    className="w-full p-3 rounded-[4px] bg-[#0B0B0E] border border-[#292932] font-mono text-[12px] text-[#DCE0EC] focus:outline-none"
                  />
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={handleCopyExport}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[4px] bg-[#1E1E26] hover:bg-[#2A2A35] border border-[#32323E] text-[12.5px] cursor-pointer"
                    >
                      {copiedExport ? <Check className="w-3.5 h-3.5 text-[#3DD68C]" /> : <Copy className="w-3.5 h-3.5" />}
                      Copy Output
                    </button>
                    <button
                      type="button"
                      onClick={handleDownloadExport}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[4px] bg-[#1B8487] hover:bg-[#239DA1] text-white text-[12.5px] font-medium cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Download File
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <p className="text-[12.5px] text-[#A4A4B4]">
                    Paste `.cpb` JSON, CSS variables (`--name: #hex;`), SCSS variables, JSON color maps, or plain hex codes.
                  </p>
                  <textarea
                    value={importText}
                    onChange={(e) => setImportText(e.target.value)}
                    placeholder={`--primary: #4B8CFF;\n--surface: #1B1F30;\n--accent: #FF9E64;`}
                    rows={9}
                    className="w-full p-3 rounded-[4px] bg-[#0B0B0E] border border-[#292932] focus:border-[#219699] font-mono text-[12px] text-[#E6E6EE] focus:outline-none"
                  />
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3 text-[12.5px]">
                      <label className="flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="radio"
                          checked={importMode === 'append'}
                          onChange={() => setImportMode('append')}
                          className="accent-[#1B8487]"
                        />
                        Append to palette
                      </label>
                      <label className="flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="radio"
                          checked={importMode === 'replace'}
                          onChange={() => setImportMode('replace')}
                          className="accent-[#1B8487]"
                        />
                        Replace current entries
                      </label>
                    </div>
                    <button
                      type="button"
                      onClick={handleRunImport}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[4px] bg-[#1B8487] hover:bg-[#239DA1] text-white text-[12.5px] font-medium cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      Import Colors
                    </button>
                  </div>
                </div>
              )}
            </>
          )}

          {/* 2. COLOR HARMONY GENERATOR */}
          {activeModal === 'harmony' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <div
                    className="w-6 h-6 rounded-[4px] border border-[#383844]"
                    style={{ backgroundColor: rgbaToCssRgba(argbHexToRgba(activePickerArgb)) }}
                  />
                  <span className="text-[12.5px] text-[#B8B8C6]">
                    Base Picker Color:{' '}
                    <span className="font-mono text-white">{activePickerArgb}</span>
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { id: 'complementary', label: 'Complementary' },
                    { id: 'analogous', label: 'Analogous' },
                    { id: 'triadic', label: 'Triadic' },
                    { id: 'split-complementary', label: 'Split Comp.' },
                    { id: 'tetradic', label: 'Tetradic' },
                    { id: 'monochromatic', label: 'Monochromatic' },
                  ] as const
                ).map((h) => (
                  <button
                    key={h.id}
                    type="button"
                    onClick={() => setHarmonyType(h.id)}
                    className={`px-2.5 py-1 rounded-[4px] text-[12px] border cursor-pointer transition-colors ${
                      harmonyType === h.id
                        ? 'bg-[#184B4D] border-[#26A6AA] text-white'
                        : 'bg-[#1A1A20] border-[#2D2D36] text-[#C6C6D2] hover:border-[#42424F]'
                    }`}
                  >
                    {h.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                {harmonySwatches.map((sw, idx) => {
                  const css = rgbaToCssRgba(argbHexToRgba(sw.colorCode));
                  const fg = getReadableIconColor(sw.colorCode);
                  return (
                    <button
                      key={`${sw.label}-${idx}`}
                      type="button"
                      onClick={() => onPickHexToWheel(sw.colorCode)}
                      title="Click to load into Color Picker"
                      className="rounded-[5px] overflow-hidden border border-[#2E2E38] hover:border-white/60 transition-colors cursor-pointer text-left"
                    >
                      <div
                        className="h-16 w-full flex items-end p-1.5 text-[10px] font-mono"
                        style={{ backgroundColor: css, color: fg }}
                      >
                        {sw.colorCode}
                      </div>
                      <div className="px-2 py-1.5 bg-[#101014] text-[11px] text-[#D8D8E4] truncate">
                        {sw.label}
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-3 py-1.5 rounded-[4px] bg-[#1E1E26] hover:bg-[#2A2A35] border border-[#32323E] text-[12.5px] cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onAddHarmonyColors(harmonySwatches);
                    onClose();
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[4px] bg-[#1B8487] hover:bg-[#239DA1] text-white text-[12.5px] font-medium cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add All {harmonySwatches.length} to Palette
                </button>
              </div>
            </div>
          )}

          {/* 3. WCAG CONTRAST CHECKER */}
          {activeModal === 'contrast' && (
            <div className="space-y-4">
              {entries.length === 0 ? (
                <p className="text-[#9E9EAE]">Add at least one color entry to check contrast ratios.</p>
              ) : (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <label className="space-y-1">
                      <span className="text-[12px] text-[#A8A8B6]">Foreground Entry</span>
                      <select
                        value={fgEntry?.id ?? ''}
                        onChange={(e) => setFgId(e.target.value)}
                        className="w-full h-8 px-2 rounded-[4px] bg-[#1A1A20] border border-[#2F2F38] text-[12.5px] text-white"
                      >
                        {entries.map((e) => (
                          <option key={e.id} value={e.id} className="bg-[#18181D]">
                            {e.name} ({e.colorCode})
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="space-y-1">
                      <span className="text-[12px] text-[#A8A8B6]">Background Entry</span>
                      <select
                        value={bgEntry?.id ?? ''}
                        onChange={(e) => setBgId(e.target.value)}
                        className="w-full h-8 px-2 rounded-[4px] bg-[#1A1A20] border border-[#2F2F38] text-[12.5px] text-white"
                      >
                        {entries.map((e) => (
                          <option key={e.id} value={e.id} className="bg-[#18181D]">
                            {e.name} ({e.colorCode})
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>

                  {fgEntry && bgEntry && (
                    <>
                      <div
                        className="p-4 rounded-[5px] border border-[#2D2D36] space-y-1"
                        style={{
                          backgroundColor: rgbaToCssRgba(argbHexToRgba(bgEntry.colorCode)),
                          color: rgbaToCssRgba(argbHexToRgba(fgEntry.colorCode)),
                        }}
                      >
                        <div className="text-[16px] font-semibold">
                          Sample Headline — {fgEntry.name} on {bgEntry.name}
                        </div>
                        <div className="text-[13px]">
                          The quick brown fox jumps over the lazy dog. 0123456789 #FF4B8CFF
                        </div>
                      </div>

                      <div className="grid grid-cols-4 gap-2 text-center">
                        <div className="p-2.5 rounded-[4px] bg-[#0F0F13] border border-[#272730]">
                          <div className="text-[11px] text-[#9898A8]">Ratio</div>
                          <div className="text-[17px] font-mono font-semibold tabular-nums text-white mt-0.5">
                            {contrastRatio.toFixed(2)}:1
                          </div>
                        </div>
                        <div className="p-2.5 rounded-[4px] bg-[#0F0F13] border border-[#272730]">
                          <div className="text-[11px] text-[#9898A8]">AA Normal</div>
                          <div
                            className={`text-[13px] font-semibold mt-1 ${
                              contrastRatio >= 4.5 ? 'text-[#3DD68C]' : 'text-[#F7768E]'
                            }`}
                          >
                            {contrastRatio >= 4.5 ? 'PASS (≥4.5)' : 'FAIL'}
                          </div>
                        </div>
                        <div className="p-2.5 rounded-[4px] bg-[#0F0F13] border border-[#272730]">
                          <div className="text-[11px] text-[#9898A8]">AA Large</div>
                          <div
                            className={`text-[13px] font-semibold mt-1 ${
                              contrastRatio >= 3 ? 'text-[#3DD68C]' : 'text-[#F7768E]'
                            }`}
                          >
                            {contrastRatio >= 3 ? 'PASS (≥3.0)' : 'FAIL'}
                          </div>
                        </div>
                        <div className="p-2.5 rounded-[4px] bg-[#0F0F13] border border-[#272730]">
                          <div className="text-[11px] text-[#9898A8]">AAA Normal</div>
                          <div
                            className={`text-[13px] font-semibold mt-1 ${
                              contrastRatio >= 7 ? 'text-[#3DD68C]' : 'text-[#F7768E]'
                            }`}
                          >
                            {contrastRatio >= 7 ? 'PASS (≥7.0)' : 'FAIL'}
                          </div>
                        </div>
                      </div>
                    </>
                  )}
                </>
              )}
            </div>
          )}

          {/* 4. BULK EDIT */}
          {activeModal === 'bulk-edit' && (
            <div className="space-y-4">
              <p className="text-[12.5px] text-[#A4A4B4]">
                Applies to {selectedIds.size > 0 ? `${selectedIds.size} checked entries` : `all ${entries.length} palette entries`}.
              </p>

              <div className="grid grid-cols-2 gap-3">
                <label className="space-y-1">
                  <span className="text-[12px] text-[#A8A8B6]">Set Element State</span>
                  <select
                    value={bulkState}
                    onChange={(e) => setBulkState(e.target.value)}
                    className="w-full h-8 px-2 rounded-[4px] bg-[#1A1A20] border border-[#2F2F38] text-[12.5px] text-white"
                  >
                    <option value="__KEEP__">— Leave Unchanged —</option>
                    {customStates.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="text-[12px] text-[#A8A8B6]">Set Element Group</span>
                  <select
                    value={bulkGroup}
                    onChange={(e) => setBulkGroup(e.target.value)}
                    className="w-full h-8 px-2 rounded-[4px] bg-[#1A1A20] border border-[#2F2F38] text-[12.5px] text-white"
                  >
                    <option value="__KEEP__">— Leave Unchanged —</option>
                    {customGroups.map((g) => (
                      <option key={g} value={g}>{g}</option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="p-3 rounded-[5px] bg-[#0F0F13] border border-[#26262F] space-y-2.5">
                <div className="text-[12px] font-medium text-[#D8D8E4]">Relative Color Shift</div>
                {(
                  [
                    { label: 'Hue Shift', val: hueDelta, min: -180, max: 180, unit: '°', set: setHueDelta },
                    { label: 'Saturation', val: satDelta, min: -50, max: 50, unit: '%', set: setSatDelta },
                    { label: 'Brightness', val: valDelta, min: -50, max: 50, unit: '%', set: setValDelta },
                    { label: 'Alpha', val: alphaDelta, min: -128, max: 128, unit: '', set: setAlphaDelta },
                  ] as const
                ).map((s) => (
                  <div key={s.label} className="flex items-center gap-3 text-[12px]">
                    <span className="w-20 text-[#A8A8B6]">{s.label}</span>
                    <input
                      type="range"
                      min={s.min}
                      max={s.max}
                      value={s.val}
                      onChange={(e) => s.set(Number(e.target.value))}
                      className="flex-1 accent-[#1B8487] cursor-pointer"
                    />
                    <span className="w-12 text-right font-mono tabular-nums text-[#E8E8F0]">
                      {s.val > 0 ? `+${s.val}` : s.val}
                      {s.unit}
                    </span>
                  </div>
                ))}
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-3 py-1.5 rounded-[4px] bg-[#1E1E26] hover:bg-[#2A2A35] border border-[#32323E] text-[12.5px] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onBulkUpdate({
                      state: bulkState === '__KEEP__' ? undefined : bulkState,
                      group: bulkGroup === '__KEEP__' ? undefined : bulkGroup,
                      hueDelta,
                      satDelta,
                      valDelta,
                      alphaDelta,
                    });
                    setHueDelta(0);
                    setSatDelta(0);
                    setValDelta(0);
                    setAlphaDelta(0);
                    onClose();
                  }}
                  className="px-3 py-1.5 rounded-[4px] bg-[#1B8487] hover:bg-[#239DA1] text-white text-[12.5px] font-medium cursor-pointer"
                >
                  Apply to {targetBulkCount} Entries
                </button>
              </div>
            </div>
          )}

          {/* 5. MANAGE FILTERS */}
          {activeModal === 'manage-filters' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Element States */}
              <div className="space-y-2">
                <div className="text-[12.5px] font-medium text-white">Element States</div>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={newStateInput}
                    onChange={(e) => setNewStateInput(e.target.value)}
                    placeholder="Add state..."
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && newStateInput.trim()) {
                        const clean = newStateInput.trim();
                        if (!customStates.includes(clean)) {
                          onUpdateCustomLists([...customStates, clean], customGroups);
                        }
                        setNewStateInput('');
                      }
                    }}
                    className="flex-1 h-7 px-2 rounded-[4px] bg-[#0D0D11] border border-[#2D2D36] text-[12px] text-white focus:outline-none focus:border-[#219699]"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const clean = newStateInput.trim();
                      if (clean && !customStates.includes(clean)) {
                        onUpdateCustomLists([...customStates, clean], customGroups);
                      }
                      setNewStateInput('');
                    }}
                    className="px-2 h-7 rounded-[4px] bg-[#1B8487] hover:bg-[#239DA1] text-white text-[12px] cursor-pointer"
                  >
                    Add
                  </button>
                </div>
                <div className="space-y-1 max-h-48 overflow-y-auto">
                  {customStates.map((st) => (
                    <div
                      key={st}
                      className="flex items-center justify-between px-2 py-1 rounded-[3px] bg-[#101014] border border-[#24242D] text-[12px]"
                    >
                      <span>{st}</span>
                      {st !== 'All' && (
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateCustomLists(
                              customStates.filter((x) => x !== st),
                              customGroups
                            )
                          }
                          className="text-[#888898] hover:text-[#F7768E] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Element Groups */}
              <div className="space-y-2">
                <div className="text-[12.5px] font-medium text-white">Element Groups</div>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={newGroupInput}
                    onChange={(e) => setNewGroupInput(e.target.value)}
                    placeholder="Add group..."
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && newGroupInput.trim()) {
                        const clean = newGroupInput.trim();
                        if (!customGroups.includes(clean)) {
                          onUpdateCustomLists(customStates, [...customGroups, clean]);
                        }
                        setNewGroupInput('');
                      }
                    }}
                    className="flex-1 h-7 px-2 rounded-[4px] bg-[#0D0D11] border border-[#2D2D36] text-[12px] text-white focus:outline-none focus:border-[#219699]"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const clean = newGroupInput.trim();
                      if (clean && !customGroups.includes(clean)) {
                        onUpdateCustomLists(customStates, [...customGroups, clean]);
                      }
                      setNewGroupInput('');
                    }}
                    className="px-2 h-7 rounded-[4px] bg-[#1B8487] hover:bg-[#239DA1] text-white text-[12px] cursor-pointer"
                  >
                    Add
                  </button>
                </div>
                <div className="space-y-1 max-h-48 overflow-y-auto">
                  {customGroups.map((gr) => (
                    <div
                      key={gr}
                      className="flex items-center justify-between px-2 py-1 rounded-[3px] bg-[#101014] border border-[#24242D] text-[12px]"
                    >
                      <span>{gr}</span>
                      {gr !== 'All' && (
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateCustomLists(
                              customStates,
                              customGroups.filter((x) => x !== gr)
                            )
                          }
                          className="text-[#888898] hover:text-[#F7768E] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* 6. SAVE AS / RENAME */}
          {activeModal === 'save-as' && (
            <div className="space-y-3">
              <label className="block space-y-1">
                <span className="text-[12px] text-[#A8A8B6]">Palette Filename</span>
                <input
                  type="text"
                  value={draftFile}
                  onChange={(e) => setDraftFile(e.target.value)}
                  className="w-full h-8 px-2.5 rounded-[4px] bg-[#0D0D11] border border-[#2F2F38] focus:border-[#219699] focus:outline-none text-[13px] text-white"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-[12px] text-[#A8A8B6]">Definition Profile Name</span>
                <input
                  type="text"
                  value={draftDef}
                  onChange={(e) => setDraftDef(e.target.value)}
                  className="w-full h-8 px-2.5 rounded-[4px] bg-[#0D0D11] border border-[#2F2F38] focus:border-[#219699] focus:outline-none text-[13px] text-white"
                />
              </label>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    onRenameSave(draftFile.trim() || 'New Palette.cpb', draftDef.trim() || 'Color Palette Default', false);
                    onClose();
                  }}
                  className="px-3 py-1.5 rounded-[4px] bg-[#1E1E26] hover:bg-[#2A2A35] border border-[#32323E] text-[12.5px] cursor-pointer"
                >
                  Rename Only
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onRenameSave(draftFile.trim() || 'New Palette.cpb', draftDef.trim() || 'Color Palette Default', true);
                    onClose();
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[4px] bg-[#1B8487] hover:bg-[#239DA1] text-white text-[12.5px] font-medium cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  Save &amp; Download .cpb
                </button>
              </div>
            </div>
          )}

          {/* 7. KEYBOARD SHORTCUTS */}
          {activeModal === 'shortcuts' && (
            <div className="divide-y divide-[#23232C]">
              {[
                ['Ctrl + S', 'Save and download current .cpb palette'],
                ['Ctrl + N', 'Create a new blank palette'],
                ['Ctrl + Z', 'Undo last palette edit'],
                ['Ctrl + Y / Ctrl + Shift + Z', 'Redo palette edit'],
                ['Ctrl + D', 'Duplicate selected entries'],
                ['Alt + A', 'Add a new entry using the active picker color'],
                ['Delete', 'Remove checked entries (when not editing text)'],
                ['Escape', 'Close open menus or dialogs'],
              ].map(([keys, desc]) => (
                <div key={keys} className="py-2 flex items-center justify-between gap-4">
                  <span className="text-[#C8C8D4]">{desc}</span>
                  <span className="font-mono text-[11.5px] text-[#2BC4C8] whitespace-nowrap">{keys}</span>
                </div>
              ))}
            </div>
          )}

          {/* 8. COLOR PICKER HELP */}
          {activeModal === 'picker-help' && (
            <div className="space-y-3 text-[#C8C8D4] leading-relaxed">
              <p>
                Use the left Color Picker sidebar to compose colors in <strong className="text-white">Color Wheel</strong>,{' '}
                <strong className="text-white">2D Box</strong>, or <strong className="text-white">Channel Sliders</strong> mode.
              </p>
              <ul className="list-disc pl-5 space-y-1.5 text-[12.5px]">
                <li>
                  <strong className="text-white">Pick from Row (←|)</strong> loads any palette entry directly into the Color Wheel.
                </li>
                <li>
                  <strong className="text-white">Apply to Row (→|)</strong> writes the active Color Wheel color directly into that row.
                </li>
                <li>
                  <strong className="text-white">Color Format:</strong> Entries use 8-digit ARGB hex (<code className="font-mono text-[#2BC4C8]">#AARRGGBB</code>), where the first two digits control alpha opacity (<code className="font-mono">FF</code> = 100%, <code className="font-mono">80</code> ≈ 50%).
                </li>
                <li>
                  <strong className="text-white">Favorites Star:</strong> Pin frequently used swatches to the quick-access strip above the wheel.
                </li>
              </ul>
            </div>
          )}

          {/* 9. ABOUT & RELEASE NOTES */}
          {activeModal === 'about' && (
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-4 pb-3 border-b border-[#25252E]">
                <div>
                  <h2 className="text-[16px] font-semibold text-white">{APP_NAME}</h2>
                  <p className="text-[12.5px] text-[#9E9EAE] mt-0.5">
                    Version {APP_VERSION} · Released {RELEASE_DATE}
                  </p>
                </div>
                <span className="font-mono text-[12px] text-[#2BC4C8] tabular-nums">
                  v{APP_VERSION}
                </span>
              </div>

              <div className="space-y-3">
                <div className="text-[12px] font-medium text-[#D8D8E4]">Release Notes (CHANGELOG.md)</div>
                {CHANGELOG_ENTRIES.map((rel) => (
                  <div
                    key={rel.version}
                    className="p-3 rounded-[5px] bg-[#0F0F13] border border-[#24242D] space-y-2"
                  >
                    <div className="flex items-center justify-between text-[12.5px]">
                      <span className="font-semibold text-white font-mono">v{rel.version}</span>
                      <span className="text-[11.5px] text-[#8E8E9E] tabular-nums">{rel.date}</span>
                    </div>
                    <p className="text-[12px] text-[#B8B8C6]">{rel.summary}</p>
                    <ul className="list-disc pl-4 space-y-1 text-[12px] text-[#C8C8D6]">
                      {rel.changes.map((c, idx) => (
                        <li key={idx}>{c}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function applyBulkColorTransform(
  entry: ColorEntry,
  opts: {
    state?: string;
    group?: string;
    hueDelta: number;
    satDelta: number;
    valDelta: number;
    alphaDelta: number;
  }
): ColorEntry {
  const rgba = argbHexToRgba(entry.colorCode);
  const hsva = rgbaToHsva(rgba);
  const nextRgba = hsvaToRgba({
    h: (hsva.h + opts.hueDelta + 360) % 360,
    s: clamp(hsva.s + opts.satDelta, 0, 100),
    v: clamp(hsva.v + opts.valDelta, 0, 100),
    a: clamp(hsva.a + opts.alphaDelta, 0, 255),
  });
  return {
    ...entry,
    state: opts.state ?? entry.state,
    group: opts.group ?? entry.group,
    colorCode: rgbaToArgbHex(nextRgba),
  };
}
