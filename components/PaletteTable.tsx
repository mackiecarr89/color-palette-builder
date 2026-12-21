'use client';

import React, { useState } from 'react';
import {
  ArrowLeftToLine,
  ArrowRightToLine,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Plus,
  X,
} from 'lucide-react';
import type { ColorEntry, SortDirection, SortField, ViewMode } from '@/types/palette';
import {
  argbHexToRgba,
  getReadableIconColor,
  parseColorString,
  rgbaToArgbHex,
  rgbaToCssRgba,
} from '@/lib/color-utils';

interface PaletteTableProps {
  entries: ColorEntry[];
  totalCount: number;
  selectedIds: Set<string>;
  activePickerArgb: string;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  stateFilter: string;
  onStateFilterChange: (val: string) => void;
  groupFilter: string;
  onGroupFilterChange: (val: string) => void;
  availableStates: string[];
  availableGroups: string[];
  sortField: SortField;
  sortDir: SortDirection;
  onToggleSort: (field: SortField) => void;
  viewMode: ViewMode;
  onToggleSelect: (id: string) => void;
  onToggleSelectAll: () => void;
  onPickToWheel: (entry: ColorEntry) => void;
  onApplyFromWheel: (id: string) => void;
  onUpdateEntry: (id: string, patch: Partial<ColorEntry>, commitHistory?: boolean) => void;
  onAddEntry: () => void;
  onResetFilters: () => void;
  onCopyFeedback: (label: string) => void;
}

interface ColorCodeCellProps {
  value: string;
  compact: boolean;
  onCommit: (validArgb: string) => void;
}

function ColorCodeCell({ value, compact, onCommit }: ColorCodeCellProps) {
  const [draft, setDraft] = useState(value);
  const [focused, setFocused] = useState(false);

  const displayVal = focused ? draft : value;
  const isValid = parseColorString(displayVal) !== null;

  const commit = () => {
    const parsed = parseColorString(draft);
    if (parsed) {
      const normalized = rgbaToArgbHex(parsed);
      setDraft(normalized);
      if (normalized !== value) {
        onCommit(normalized);
      }
    } else {
      setDraft(value);
    }
    setFocused(false);
  };

  return (
    <input
      type="text"
      aria-label="Color Code"
      value={displayVal}
      onFocus={() => {
        setDraft(value);
        setFocused(true);
      }}
      onChange={(e) => setDraft(e.target.value.toUpperCase())}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          commit();
          e.currentTarget.blur();
        } else if (e.key === 'Escape') {
          setDraft(value);
          setFocused(false);
          e.currentTarget.blur();
        }
      }}
      className={`w-[104px] shrink-0 px-2 rounded-[4px] bg-[#16161A] border text-[12.5px] font-mono tabular-nums text-[#F0F0F5] focus:outline-none transition-colors ${
        compact ? 'h-[24px]' : 'h-[29px]'
      } ${
        focused && !isValid
          ? 'border-[#E5484D] focus:border-[#E5484D]'
          : 'border-[#2C2C33] hover:border-[#3E3E48] focus:border-[#219699]'
      }`}
    />
  );
}

export default function PaletteTable({
  entries,
  totalCount,
  selectedIds,
  activePickerArgb,
  searchQuery,
  onSearchChange,
  stateFilter,
  onStateFilterChange,
  groupFilter,
  onGroupFilterChange,
  availableStates,
  availableGroups,
  sortField,
  sortDir,
  onToggleSort,
  viewMode,
  onToggleSelect,
  onToggleSelectAll,
  onPickToWheel,
  onApplyFromWheel,
  onUpdateEntry,
  onAddEntry,
  onResetFilters,
  onCopyFeedback,
}: PaletteTableProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const allVisibleSelected =
    entries.length > 0 && entries.every((e) => selectedIds.has(e.id));
  const someVisibleSelected =
    entries.some((e) => selectedIds.has(e.id)) && !allVisibleSelected;

  const isFiltered =
    searchQuery.trim() !== '' || stateFilter !== 'All' || groupFilter !== 'All';

  const handleCopySwatch = async (entry: ColorEntry) => {
    try {
      await navigator.clipboard.writeText(entry.colorCode);
      setCopiedId(entry.id);
      onCopyFeedback(`${entry.name}: ${entry.colorCode}`);
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === entry.id ? null : prev));
      }, 1100);
    } catch {
      onCopyFeedback('Clipboard unavailable');
    }
  };

  const renderSortIcon = (field: SortField) => {
    if (sortField !== field) {
      return <ChevronDown className="w-3.5 h-3.5 text-[#8E8E9B] shrink-0" />;
    }
    return sortDir === 'asc' ? (
      <ChevronDown className="w-3.5 h-3.5 text-[#2BC4C8] shrink-0" />
    ) : (
      <ChevronUp className="w-3.5 h-3.5 text-[#2BC4C8] shrink-0" />
    );
  };

  const compact = viewMode === 'compact';

  // Helper to resolve terminal preview tokens for Grid mode
  const findColor = (pattern: RegExp, fallback: string) => {
    const found = entries.find((e) => pattern.test(e.name));
    return found ? rgbaToCssRgba(argbHexToRgba(found.colorCode)) : fallback;
  };

  return (
    <section className="flex-1 min-w-0 flex flex-col bg-[#030304] h-full overflow-hidden">
      {/* Search & Filter Strip */}
      <div className="shrink-0 px-3 py-2 flex items-center gap-2.5 flex-wrap bg-[#000000] border-b border-[#195E61]">
        <label className="flex items-center gap-2 text-[13px] text-[#E6E6EC] shrink-0">
          <span>Search:</span>
          <div className="relative">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder=""
              aria-label="Search palette entries"
              className="w-[172px] h-[28px] pl-2.5 pr-6 rounded-[4px] bg-[#141418] border border-[#2D2D34] focus:border-[#219699] focus:outline-none text-[13px] text-[#F2F2F7]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                title="Clear search"
                className="absolute right-1.5 top-1/2 -translate-y-1/2 text-[#8C8C99] hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </label>

        <div className="flex items-center gap-2 text-[13px] text-[#E6E6EC] shrink-0">
          <span>Filter:</span>
          <div className="relative">
            <select
              aria-label="Filter by Element State"
              value={stateFilter}
              onChange={(e) => onStateFilterChange(e.target.value)}
              className="appearance-none w-[128px] h-[28px] pl-2.5 pr-7 rounded-[4px] bg-[#16161A] border border-[#2D2D34] hover:border-[#3E3E48] focus:border-[#219699] focus:outline-none text-[13px] text-[#EFEFF4] cursor-pointer"
            >
              {availableStates.map((st) => (
                <option key={st} value={st} className="bg-[#18181D] text-[#EFEFF4]">
                  {st}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none w-3.5 h-3.5 text-[#9A9AA8] absolute right-2 top-1/2 -translate-y-1/2" />
          </div>

          <div className="relative">
            <select
              aria-label="Filter by Element Group"
              value={groupFilter}
              onChange={(e) => onGroupFilterChange(e.target.value)}
              className="appearance-none w-[128px] h-[28px] pl-2.5 pr-7 rounded-[4px] bg-[#16161A] border border-[#2D2D34] hover:border-[#3E3E48] focus:border-[#219699] focus:outline-none text-[13px] text-[#EFEFF4] cursor-pointer"
            >
              {availableGroups.map((gr) => (
                <option key={gr} value={gr} className="bg-[#18181D] text-[#EFEFF4]">
                  {gr}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none w-3.5 h-3.5 text-[#9A9AA8] absolute right-2 top-1/2 -translate-y-1/2" />
          </div>
        </div>

        <span className="text-[13px] text-[#E2E2E8] tabular-nums ml-1 whitespace-nowrap">
          {isFiltered ? `${entries.length} / ${totalCount} Entries` : `${totalCount} Entries`}
        </span>

        {selectedIds.size > 0 && (
          <span className="text-[12px] text-[#2BC4C8] tabular-nums ml-auto whitespace-nowrap">
            {selectedIds.size} selected
          </span>
        )}
      </div>

      {/* Table View (Default or Compact) */}
      {viewMode !== 'grid' ? (
        <div className="flex-1 min-h-0 flex flex-col overflow-x-auto overflow-y-hidden">
          <div className="min-w-[880px] flex-1 min-h-0 flex flex-col">
            {/* Column Headers */}
            <div className="shrink-0 px-4 py-2 flex items-center gap-2 bg-[#040406] border-b border-[#1E2326]">
              {/* Select All Checkbox */}
              <div className="w-[22px] shrink-0 flex items-center justify-center">
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={allVisibleSelected ? true : someVisibleSelected ? 'mixed' : false}
                  aria-label="Select all visible entries"
                  onClick={onToggleSelectAll}
                  className={`w-[16px] h-[16px] rounded-[3px] border flex items-center justify-center transition-colors cursor-pointer ${
                    allVisibleSelected || someVisibleSelected
                      ? 'bg-[#1D878A] border-[#26A6AA] text-white'
                      : 'bg-[#0B0B0E] border-[#666672] hover:border-[#9A9AA8]'
                  }`}
                >
                  {allVisibleSelected && <Check className="w-3 h-3 stroke-[2.75]" />}
                  {someVisibleSelected && <div className="w-2 h-[2px] bg-white rounded-full" />}
                </button>
              </div>

              {/* Add Order Header (spans transfer arrows + swatch) */}
              <button
                type="button"
                onClick={() => onToggleSort('order')}
                className={`w-[110px] shrink-0 h-[27px] px-2.5 rounded-[4px] bg-[#111115] hover:bg-[#1B1B22] border text-[12px] flex items-center justify-between gap-1 transition-colors cursor-pointer whitespace-nowrap ${
                  sortField === 'order' ? 'border-[#256D70] text-white' : 'border-[#23232A] text-[#DCDCE4]'
                }`}
              >
                <span>Add Order</span>
                {renderSortIcon('order')}
              </button>

              {/* ElementName Header */}
              <button
                type="button"
                onClick={() => onToggleSort('name')}
                className={`w-[186px] shrink-0 h-[27px] px-2.5 rounded-[4px] bg-[#111115] hover:bg-[#1B1B22] border text-[12px] flex items-center justify-between gap-1 transition-colors cursor-pointer whitespace-nowrap ${
                  sortField === 'name' ? 'border-[#256D70] text-white' : 'border-[#23232A] text-[#DCDCE4]'
                }`}
              >
                <span>ElementName</span>
                {renderSortIcon('name')}
              </button>

              {/* Element State Header */}
              <button
                type="button"
                onClick={() => onToggleSort('state')}
                className={`w-[130px] shrink-0 h-[27px] px-2.5 rounded-[4px] bg-[#111115] hover:bg-[#1B1B22] border text-[12px] flex items-center justify-between gap-1 transition-colors cursor-pointer whitespace-nowrap ${
                  sortField === 'state' ? 'border-[#256D70] text-white' : 'border-[#23232A] text-[#DCDCE4]'
                }`}
              >
                <span>Element State</span>
                {renderSortIcon('state')}
              </button>

              {/* Element Group Header */}
              <button
                type="button"
                onClick={() => onToggleSort('group')}
                className={`w-[130px] shrink-0 h-[27px] px-2.5 rounded-[4px] bg-[#111115] hover:bg-[#1B1B22] border text-[12px] flex items-center justify-between gap-1 transition-colors cursor-pointer whitespace-nowrap ${
                  sortField === 'group' ? 'border-[#256D70] text-white' : 'border-[#23232A] text-[#DCDCE4]'
                }`}
              >
                <span>Element Group</span>
                {renderSortIcon('group')}
              </button>

              {/* ColorCode Header */}
              <button
                type="button"
                onClick={() => onToggleSort('colorCode')}
                className={`w-[104px] shrink-0 h-[27px] px-2.5 rounded-[4px] bg-[#111115] hover:bg-[#1B1B22] border text-[12px] flex items-center justify-between gap-1 transition-colors cursor-pointer whitespace-nowrap ${
                  sortField === 'colorCode' ? 'border-[#256D70] text-white' : 'border-[#23232A] text-[#DCDCE4]'
                }`}
              >
                <span>ColorCode</span>
                {renderSortIcon('colorCode')}
              </button>

              {/* Entry Note Header */}
              <button
                type="button"
                onClick={() => onToggleSort('note')}
                className={`w-[132px] shrink-0 h-[27px] px-2.5 rounded-[4px] bg-[#111115] hover:bg-[#1B1B22] border text-[12px] flex items-center justify-between gap-1 transition-colors cursor-pointer whitespace-nowrap ${
                  sortField === 'note' ? 'border-[#256D70] text-white' : 'border-[#23232A] text-[#DCDCE4]'
                }`}
              >
                <span>Entry Note</span>
                {renderSortIcon('note')}
              </button>
            </div>

            {/* Scrollable Rows */}
            <div className="flex-1 min-h-0 overflow-y-auto px-4 py-2">
              {entries.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center py-12 gap-3">
                  <p className="text-[13px] text-[#9A9AA8]">
                    {totalCount === 0
                      ? 'This palette has no color entries yet.'
                      : 'No palette entries match your current search or filter.'}
                  </p>
                  {totalCount === 0 ? (
                    <button
                      type="button"
                      onClick={onAddEntry}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[4px] bg-[#1C8285] hover:bg-[#239A9E] text-white text-[12px] font-medium transition-colors cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Add First Entry
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={onResetFilters}
                      className="px-3 py-1.5 rounded-[4px] bg-[#1A1A20] hover:bg-[#26262F] border border-[#32323B] text-[#E6E6EE] text-[12px] transition-colors cursor-pointer"
                    >
                      Reset Filters
                    </button>
                  )}
                </div>
              ) : (
                <div className={compact ? 'space-y-[4px]' : 'space-y-[10px]'}>
                  {entries.map((entry) => {
                    const isSelected = selectedIds.has(entry.id);
                    const isMatchesPicker =
                      entry.colorCode.toUpperCase() === activePickerArgb.toUpperCase();
                    const rgba = argbHexToRgba(entry.colorCode);
                    const cssColor = rgbaToCssRgba(rgba);
                    const iconColor = getReadableIconColor(entry.colorCode);

                    return (
                      <div
                        key={entry.id}
                        className={`flex items-center gap-2 rounded-[4px] transition-colors ${
                          isSelected ? 'bg-[#112426]/65' : 'hover:bg-[#0D0D11]'
                        }`}
                      >
                        {/* Row Checkbox */}
                        <div className="w-[22px] shrink-0 flex items-center justify-center">
                          <button
                            type="button"
                            role="checkbox"
                            aria-checked={isSelected}
                            aria-label={`Select ${entry.name}`}
                            onClick={() => onToggleSelect(entry.id)}
                            className={`w-[16px] h-[16px] rounded-[3px] border flex items-center justify-center transition-colors cursor-pointer ${
                              isSelected
                                ? 'bg-[#1D878A] border-[#26A6AA] text-white'
                                : 'bg-[#08080A] border-[#646470] hover:border-[#9E9EAB]'
                            }`}
                          >
                            {isSelected && <Check className="w-3 h-3 stroke-[2.75]" />}
                          </button>
                        </div>

                        {/* Transfer Arrows + Color Swatch Group (total 110px matching Add Order col) */}
                        <div className="w-[110px] shrink-0 flex items-center gap-2">
                          <div
                            className={`flex items-center rounded-[4px] bg-[#101014] border border-[#2B2B33] overflow-hidden shrink-0 ${
                              compact ? 'h-[24px]' : 'h-[29px]'
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => onPickToWheel(entry)}
                              title={`Load ${entry.name} (${entry.colorCode}) into Color Picker`}
                              className="w-[28px] h-full flex items-center justify-center text-[#CFCFD8] hover:text-white hover:bg-[#1F2F31] border-r border-[#2B2B33] transition-colors cursor-pointer"
                            >
                              <ArrowLeftToLine className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onApplyFromWheel(entry.id)}
                              title={`Apply active picker color (${activePickerArgb}) to ${entry.name}`}
                              className="w-[28px] h-full flex items-center justify-center text-[#CFCFD8] hover:text-white hover:bg-[#1F2F31] transition-colors cursor-pointer"
                            >
                              <ArrowRightToLine className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          {/* Swatch with Centered Copy Icon */}
                          <button
                            type="button"
                            onClick={() => handleCopySwatch(entry)}
                            onDoubleClick={() => onPickToWheel(entry)}
                            title={`Click to copy ${entry.colorCode} · Double-click to load in picker`}
                            className={`w-[36px] shrink-0 rounded-[4px] cpb-checkerboard-sm overflow-hidden border relative cursor-pointer transition-transform active:scale-95 ${
                              compact ? 'h-[24px]' : 'h-[29px]'
                            } ${
                              isMatchesPicker
                                ? 'border-white ring-1 ring-[#26B6BA]'
                                : 'border-[#31313A] hover:border-[#626270]'
                            }`}
                          >
                            <div
                              className="w-full h-full flex items-center justify-center"
                              style={{ backgroundColor: cssColor }}
                            >
                              {copiedId === entry.id ? (
                                <Check className="w-3.5 h-3.5" style={{ color: iconColor }} />
                              ) : (
                                <Copy className="w-3.5 h-3.5 opacity-85" style={{ color: iconColor }} />
                              )}
                            </div>
                          </button>
                        </div>

                        {/* ElementName Input */}
                        <input
                          type="text"
                          aria-label="Element Name"
                          value={entry.name}
                          onChange={(e) => onUpdateEntry(entry.id, { name: e.target.value }, false)}
                          onBlur={(e) => onUpdateEntry(entry.id, { name: e.target.value }, true)}
                          className={`w-[186px] shrink-0 px-2.5 rounded-[4px] bg-[#16161A] border border-[#2C2C33] hover:border-[#3E3E48] focus:border-[#219699] focus:outline-none text-[13px] text-[#F2F2F7] ${
                            compact ? 'h-[24px]' : 'h-[29px]'
                          }`}
                        />

                        {/* Element State Select */}
                        <div className="relative w-[130px] shrink-0">
                          <select
                            aria-label={`Element State for ${entry.name}`}
                            value={entry.state}
                            onChange={(e) => onUpdateEntry(entry.id, { state: e.target.value }, true)}
                            className={`appearance-none w-full pl-2.5 pr-7 rounded-[4px] bg-[#16161A] border border-[#2C2C33] hover:border-[#3E3E48] focus:border-[#219699] focus:outline-none text-[13px] text-[#EBEBF2] cursor-pointer ${
                              compact ? 'h-[24px]' : 'h-[29px]'
                            }`}
                          >
                            {availableStates.map((st) => (
                              <option key={st} value={st} className="bg-[#18181D] text-[#EFEFF4]">
                                {st}
                              </option>
                            ))}
                          </select>
                          <ChevronDown className="pointer-events-none w-3.5 h-3.5 text-[#9898A6] absolute right-2 top-1/2 -translate-y-1/2" />
                        </div>

                        {/* Element Group Select */}
                        <div className="relative w-[130px] shrink-0">
                          <select
                            aria-label={`Element Group for ${entry.name}`}
                            value={entry.group}
                            onChange={(e) => onUpdateEntry(entry.id, { group: e.target.value }, true)}
                            className={`appearance-none w-full pl-2.5 pr-7 rounded-[4px] bg-[#16161A] border border-[#2C2C33] hover:border-[#3E3E48] focus:border-[#219699] focus:outline-none text-[13px] text-[#EBEBF2] cursor-pointer ${
                              compact ? 'h-[24px]' : 'h-[29px]'
                            }`}
                          >
                            {availableGroups.map((gr) => (
                              <option key={gr} value={gr} className="bg-[#18181D] text-[#EFEFF4]">
                                {gr}
                              </option>
                            ))}
                          </select>
                          <ChevronDown className="pointer-events-none w-3.5 h-3.5 text-[#9898A6] absolute right-2 top-1/2 -translate-y-1/2" />
                        </div>

                        {/* ColorCode Editable Input */}
                        <ColorCodeCell
                          value={entry.colorCode}
                          compact={compact}
                          onCommit={(validArgb) =>
                            onUpdateEntry(entry.id, { colorCode: validArgb }, true)
                          }
                        />

                        {/* Entry Note Input */}
                        <input
                          type="text"
                          aria-label={`Entry Note for ${entry.name}`}
                          value={entry.note}
                          onChange={(e) => onUpdateEntry(entry.id, { note: e.target.value }, false)}
                          onBlur={(e) => onUpdateEntry(entry.id, { note: e.target.value }, true)}
                          className={`flex-1 min-w-[160px] px-2.5 rounded-[4px] bg-[#16161A] border border-[#2C2C33] hover:border-[#3E3E48] focus:border-[#219699] focus:outline-none text-[13px] text-[#DFDFE8] ${
                            compact ? 'h-[24px]' : 'h-[29px]'
                          }`}
                        />
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        /* Grid & Live Palette Preview View */
        <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-4">
          {/* Compact Live Terminal/UI Swatch Preview using current palette colors */}
          <div
            className="rounded-[6px] border border-[#2A2A32] overflow-hidden"
            style={{ backgroundColor: findColor(/background/i, '#1B1F30') }}
          >
            <div
              className="px-3 py-1.5 flex items-center justify-between text-[12px] border-b border-white/10"
              style={{
                backgroundColor: findColor(/tab/i, '#1E2336'),
                color: findColor(/foreground/i, '#BBC2E0'),
              }}
            >
              <span className="font-medium">Live Palette Preview</span>
              <span
                className="px-2 py-0.5 rounded-[3px] text-[11px] font-mono"
                style={{
                  backgroundColor: findColor(/badge/i, 'rgba(53,88,166,0.5)'),
                  color: findColor(/selected text/i, '#C7D2FF'),
                }}
              >
                {entries.length} tokens active
              </span>
            </div>
            <div
              className="p-3 font-mono text-[12px] leading-relaxed space-y-1"
              style={{ color: findColor(/foreground/i, '#BBC2E0') }}
            >
              <div>
                <span style={{ color: findColor(/ansi 10|green/i, '#41B59B') }}>palette@studio</span>
                <span className="opacity-60">:</span>
                <span style={{ color: findColor(/link/i, '#6AD7EB') }}>~/themes/current</span>
                <span className="opacity-60">$ </span>
                <span style={{ color: findColor(/bold/i, '#FF9E64') }} className="font-semibold">
                  preview --tokens
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-3 pt-0.5">
                <span
                  className="px-1.5 py-0.5 rounded-[2px]"
                  style={{
                    backgroundColor: findColor(/selection color/i, '#323955'),
                    color: findColor(/selected text/i, '#C7D2FF'),
                  }}
                >
                  Selected Text Sample
                </span>
                <span style={{ color: findColor(/link/i, '#6AD7EB') }} className="underline">
                  https://palette.local/spec
                </span>
                <span style={{ color: findColor(/ansi 1\b|red/i, '#F7768E') }}>Error Token</span>
                <span
                  className="inline-block px-1"
                  style={{
                    backgroundColor: findColor(/cursor color/i, '#C0CAF5'),
                    color: findColor(/cursor text/i, '#28B9D2'),
                  }}
                >
                  █
                </span>
              </div>
            </div>
          </div>

          {/* Swatch Cards Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-2.5">
            {entries.map((entry) => {
              const rgba = argbHexToRgba(entry.colorCode);
              const cssColor = rgbaToCssRgba(rgba);
              const iconColor = getReadableIconColor(entry.colorCode);
              const isSelected = selectedIds.has(entry.id);
              return (
                <div
                  key={entry.id}
                  className={`rounded-[5px] bg-[#131317] border overflow-hidden flex flex-col transition-colors ${
                    isSelected ? 'border-[#219699]' : 'border-[#272730] hover:border-[#3C3C48]'
                  }`}
                >
                  <div className="h-16 w-full cpb-checkerboard relative">
                    <div
                      className="w-full h-full p-2 flex items-start justify-between"
                      style={{ backgroundColor: cssColor }}
                    >
                      <button
                        type="button"
                        onClick={() => onToggleSelect(entry.id)}
                        aria-label={`Select ${entry.name}`}
                        className="w-4 h-4 rounded-[3px] border flex items-center justify-center cursor-pointer"
                        style={{
                          borderColor: iconColor,
                          backgroundColor: isSelected ? '#1D878A' : 'rgba(0,0,0,0.22)',
                          color: '#FFFFFF',
                        }}
                      >
                        {isSelected && <Check className="w-3 h-3" />}
                      </button>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onPickToWheel(entry)}
                          title="Load into Picker"
                          className="w-6 h-6 rounded-[3px] bg-black/30 hover:bg-black/55 flex items-center justify-center cursor-pointer"
                          style={{ color: '#FFFFFF' }}
                        >
                          <ArrowLeftToLine className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onApplyFromWheel(entry.id)}
                          title="Apply from Picker"
                          className="w-6 h-6 rounded-[3px] bg-black/30 hover:bg-black/55 flex items-center justify-center cursor-pointer"
                          style={{ color: '#FFFFFF' }}
                        >
                          <ArrowRightToLine className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleCopySwatch(entry)}
                          title="Copy ARGB Hex"
                          className="w-6 h-6 rounded-[3px] bg-black/30 hover:bg-black/55 flex items-center justify-center cursor-pointer"
                          style={{ color: '#FFFFFF' }}
                        >
                          {copiedId === entry.id ? (
                            <Check className="w-3.5 h-3.5" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                  <div className="px-2.5 py-2 space-y-0.5">
                    <div className="text-[12px] font-medium text-[#EFEFF5] truncate" title={entry.name}>
                      {entry.name}
                    </div>
                    <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-[#9B9BA8]">
                      <span>{entry.colorCode}</span>
                      <span className="truncate max-w-[70px] font-sans text-[#7D7D8C]">
                        {entry.group !== 'All' ? entry.group : entry.state}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
