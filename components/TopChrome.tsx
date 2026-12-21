'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  Copy,
  FilePlus2,
  FolderOpen,
  LayoutGrid,
  List,
  Minus,
  Palette,
  PenLine,
  Pipette,
  Plus,
  Redo2,
  Save,
  Square,
  SquarePen,
  Trash2,
  Undo2,
  Check,
  SlidersHorizontal,
} from 'lucide-react';
import type { ActiveModal, ViewMode } from '@/types/palette';
import { PALETTE_PRESETS } from '@/lib/palette-presets';

type MenuKey = 'file' | 'edit' | 'tools' | 'help' | null;

interface TopChromeProps {
  fileName: string;
  definitionName: string;
  isDirty: boolean;
  canUndo: boolean;
  canRedo: boolean;
  undoCount: number;
  redoCount: number;
  selectedCount: number;
  viewMode: ViewMode;
  onNewPalette: () => void;
  onTriggerOpenFile: () => void;
  onSavePalette: () => void;
  onAddEntry: () => void;
  onDeleteSelected: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onDuplicateSelected: () => void;
  onSelectAll: () => void;
  onDeselectAll: () => void;
  onEyedropper: () => void;
  onApplyPreset: (presetId: string) => void;
  onSetViewMode: (mode: ViewMode) => void;
  onResetFilters: () => void;
  onResetDefault: () => void;
  onToggleSidebar: () => void;
  onOpenModal: (modal: ActiveModal) => void;
  onSortBy: (field: 'order' | 'name' | 'hue' | 'luminance') => void;
}

export default function TopChrome({
  fileName,
  definitionName,
  isDirty,
  canUndo,
  canRedo,
  undoCount,
  redoCount,
  selectedCount,
  viewMode,
  onNewPalette,
  onTriggerOpenFile,
  onSavePalette,
  onAddEntry,
  onDeleteSelected,
  onUndo,
  onRedo,
  onDuplicateSelected,
  onSelectAll,
  onDeselectAll,
  onEyedropper,
  onApplyPreset,
  onSetViewMode,
  onResetFilters,
  onResetDefault,
  onToggleSidebar,
  onOpenModal,
  onSortBy,
}: TopChromeProps) {
  const [openMenu, setOpenMenu] = useState<MenuKey>(null);
  const [openPopover, setOpenPopover] = useState<'history' | 'preset' | 'filters' | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const chromeRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handlePointerDown = (e: MouseEvent) => {
      if (chromeRef.current && !chromeRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
        setOpenPopover(null);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenMenu(null);
        setOpenPopover(null);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Fullscreen may be restricted in iframe sandboxes
    }
  };

  const runMenuAction = (fn: () => void) => {
    setOpenMenu(null);
    setOpenPopover(null);
    fn();
  };

  const menuItemCls =
    'w-full px-3 py-1.5 text-left text-[12.5px] text-[#E6E6EE] hover:bg-[#1D7F82] hover:text-white flex items-center justify-between gap-6 transition-colors cursor-pointer disabled:opacity-40 disabled:pointer-events-none';

  return (
    <header ref={chromeRef} className="shrink-0 bg-[#000000] select-none z-40">
      {/* Row 1: Window Title Bar */}
      <div className="h-[28px] px-2 flex items-center justify-between bg-[#000000]">
        <div className="flex items-center gap-2 min-w-0">
          <Palette className="w-3.5 h-3.5 text-[#38C4C8] shrink-0" />
          <span className="text-[12.5px] font-medium text-[#ECECF2] whitespace-nowrap">
            Color Palette Builder
          </span>
          <span className="text-[12.5px] text-[#D8D8E2] ml-1.5 whitespace-nowrap">
            Current Palette:
          </span>
          <button
            type="button"
            onClick={() => onOpenModal('save-as')}
            title="Click to rename or save palette"
            className="text-[12.5px] font-medium text-[#EE6C4D] hover:text-[#FF8566] hover:underline truncate max-w-[260px] cursor-pointer"
          >
            {fileName}
            {isDirty ? ' *' : ''}
          </button>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={onToggleSidebar}
            title="Toggle Color Picker Sidebar"
            className="w-7 h-6 flex items-center justify-center text-[#A8A8B6] hover:bg-[#1E1E24] hover:text-white rounded-[2px] transition-colors cursor-pointer"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={toggleFullscreen}
            title={isFullscreen ? 'Exit Fullscreen' : 'Toggle Fullscreen'}
            className="w-7 h-6 flex items-center justify-center text-[#A8A8B6] hover:bg-[#1E1E24] hover:text-white rounded-[2px] transition-colors cursor-pointer"
          >
            <Square className="w-3 h-3" />
          </button>
        </div>
      </div>

      {/* Row 2: Native Menu Bar */}
      <nav
        aria-label="Application menu"
        className="h-[28px] px-1.5 flex items-center gap-0.5 bg-[#000000] relative"
      >
        {(
          [
            { key: 'file', label: 'File' },
            { key: 'edit', label: 'Edit' },
            { key: 'tools', label: 'Tools' },
            { key: 'help', label: 'Help' },
          ] as const
        ).map((item) => (
          <div key={item.key} className="relative">
            <button
              type="button"
              onClick={() => {
                setOpenPopover(null);
                setOpenMenu((prev) => (prev === item.key ? null : item.key));
              }}
              onMouseEnter={() => {
                if (openMenu !== null) setOpenMenu(item.key);
              }}
              className={`px-2.5 py-0.5 text-[13px] rounded-[3px] transition-colors cursor-pointer whitespace-nowrap ${
                openMenu === item.key
                  ? 'bg-[#22222A] text-white'
                  : 'text-[#E4E4EC] hover:bg-[#1A1A20] hover:text-white'
              }`}
            >
              {item.label}
            </button>

            {openMenu === item.key && (
              <div className="absolute left-0 top-full mt-0.5 min-w-[230px] rounded-[5px] bg-[#16161B] border border-[#2F2F38] shadow-2xl py-1 z-50">
                {item.key === 'file' && (
                  <>
                    <button type="button" onClick={() => runMenuAction(onNewPalette)} className={menuItemCls}>
                      <span>New Palette</span>
                      <span className="text-[11px] font-mono text-[#888896]">Ctrl+N</span>
                    </button>
                    <button type="button" onClick={() => runMenuAction(onTriggerOpenFile)} className={menuItemCls}>
                      <span>Open Palette (.cpb / .json)...</span>
                      <span className="text-[11px] font-mono text-[#888896]">Ctrl+O</span>
                    </button>
                    <button type="button" onClick={() => runMenuAction(onSavePalette)} className={menuItemCls}>
                      <span>Save Palette (.cpb)</span>
                      <span className="text-[11px] font-mono text-[#888896]">Ctrl+S</span>
                    </button>
                    <button type="button" onClick={() => runMenuAction(() => onOpenModal('save-as'))} className={menuItemCls}>
                      <span>Save As / Rename...</span>
                    </button>
                    <div className="my-1 border-t border-[#282831]" />
                    <button type="button" onClick={() => runMenuAction(() => onOpenModal('import-export'))} className={menuItemCls}>
                      <span>Import / Export Formats...</span>
                    </button>
                    <div className="my-1 border-t border-[#282831]" />
                    <button type="button" onClick={() => runMenuAction(onResetDefault)} className={menuItemCls}>
                      <span>Reset Default 14 Entries</span>
                    </button>
                  </>
                )}

                {item.key === 'edit' && (
                  <>
                    <button
                      type="button"
                      disabled={!canUndo}
                      onClick={() => runMenuAction(onUndo)}
                      className={menuItemCls}
                    >
                      <span>Undo</span>
                      <span className="text-[11px] font-mono text-[#888896]">Ctrl+Z</span>
                    </button>
                    <button
                      type="button"
                      disabled={!canRedo}
                      onClick={() => runMenuAction(onRedo)}
                      className={menuItemCls}
                    >
                      <span>Redo</span>
                      <span className="text-[11px] font-mono text-[#888896]">Ctrl+Y</span>
                    </button>
                    <div className="my-1 border-t border-[#282831]" />
                    <button type="button" onClick={() => runMenuAction(onAddEntry)} className={menuItemCls}>
                      <span>Add Color Entry</span>
                      <span className="text-[11px] font-mono text-[#888896]">Alt+A</span>
                    </button>
                    <button
                      type="button"
                      disabled={selectedCount === 0}
                      onClick={() => runMenuAction(onDuplicateSelected)}
                      className={menuItemCls}
                    >
                      <span>Duplicate Selected ({selectedCount})</span>
                      <span className="text-[11px] font-mono text-[#888896]">Ctrl+D</span>
                    </button>
                    <button
                      type="button"
                      disabled={selectedCount === 0}
                      onClick={() => runMenuAction(onDeleteSelected)}
                      className={menuItemCls}
                    >
                      <span>Delete Selected ({selectedCount})</span>
                      <span className="text-[11px] font-mono text-[#888896]">Del</span>
                    </button>
                    <div className="my-1 border-t border-[#282831]" />
                    <button type="button" onClick={() => runMenuAction(onSelectAll)} className={menuItemCls}>
                      <span>Select All Visible</span>
                    </button>
                    <button type="button" onClick={() => runMenuAction(onDeselectAll)} className={menuItemCls}>
                      <span>Deselect All</span>
                    </button>
                    <button
                      type="button"
                      disabled={selectedCount === 0}
                      onClick={() => runMenuAction(() => onOpenModal('bulk-edit'))}
                      className={menuItemCls}
                    >
                      <span>Bulk Edit Selected...</span>
                    </button>
                  </>
                )}

                {item.key === 'tools' && (
                  <>
                    <button type="button" onClick={() => runMenuAction(() => onOpenModal('harmony'))} className={menuItemCls}>
                      <span>Color Harmony Generator...</span>
                    </button>
                    <button type="button" onClick={() => runMenuAction(() => onOpenModal('contrast'))} className={menuItemCls}>
                      <span>WCAG Contrast Checker...</span>
                    </button>
                    <button type="button" onClick={() => runMenuAction(() => onOpenModal('manage-filters'))} className={menuItemCls}>
                      <span>Manage States &amp; Groups...</span>
                    </button>
                    <button type="button" onClick={() => runMenuAction(onEyedropper)} className={menuItemCls}>
                      <span>Screen Eyedropper</span>
                    </button>
                    <div className="my-1 border-t border-[#282831]" />
                    <button type="button" onClick={() => runMenuAction(() => onSortBy('order'))} className={menuItemCls}>
                      <span>Sort by Add Order</span>
                    </button>
                    <button type="button" onClick={() => runMenuAction(() => onSortBy('name'))} className={menuItemCls}>
                      <span>Sort by Element Name</span>
                    </button>
                    <button type="button" onClick={() => runMenuAction(() => onSortBy('hue'))} className={menuItemCls}>
                      <span>Sort by Hue</span>
                    </button>
                    <button type="button" onClick={() => runMenuAction(() => onSortBy('luminance'))} className={menuItemCls}>
                      <span>Sort by Luminance</span>
                    </button>
                  </>
                )}

                {item.key === 'help' && (
                  <>
                    <button type="button" onClick={() => runMenuAction(() => onOpenModal('picker-help'))} className={menuItemCls}>
                      <span>Color Picker Guide</span>
                    </button>
                    <button type="button" onClick={() => runMenuAction(() => onOpenModal('shortcuts'))} className={menuItemCls}>
                      <span>Keyboard Shortcuts</span>
                    </button>
                    <div className="my-1 border-t border-[#282831]" />
                    <button type="button" onClick={() => runMenuAction(() => onOpenModal('about'))} className={menuItemCls}>
                      <span>About Color Palette Builder</span>
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        ))}
      </nav>

      {/* Row 3: Primary Icon Toolbar */}
      <div className="h-[40px] px-2 flex items-center gap-1.5 bg-[#000000] border-b border-[#18181E] relative">
        {/* 1. New File (Teal Filled) */}
        <button
          type="button"
          onClick={onNewPalette}
          title="New Palette (Ctrl+N)"
          className="w-[32px] h-[28px] rounded-[4px] bg-[#1B8487] hover:bg-[#239DA1] text-[#04191A] flex items-center justify-center transition-colors cursor-pointer shrink-0"
        >
          <FilePlus2 className="w-4 h-4" />
        </button>

        {/* 2. Open File */}
        <button
          type="button"
          onClick={onTriggerOpenFile}
          title="Open Palette File (.cpb / .json)"
          className="w-[30px] h-[28px] rounded-[4px] bg-[#141418] hover:bg-[#22222A] border border-[#2B2B33] text-[#DDDDE6] flex items-center justify-center transition-colors cursor-pointer shrink-0"
        >
          <FolderOpen className="w-4 h-4" />
        </button>

        {/* 3. Save File */}
        <button
          type="button"
          onClick={onSavePalette}
          title="Save Palette (.cpb)"
          className="w-[30px] h-[28px] rounded-[4px] bg-[#141418] hover:bg-[#22222A] border border-[#2B2B33] text-[#DDDDE6] flex items-center justify-center transition-colors cursor-pointer shrink-0"
        >
          <Save className="w-4 h-4" />
        </button>

        {/* 4. Add Color Entry (+) (Teal Filled) */}
        <button
          type="button"
          onClick={onAddEntry}
          title="Add New Color Entry from Active Picker Color"
          className="w-[32px] h-[28px] rounded-[4px] bg-[#1B8487] hover:bg-[#239DA1] text-[#04191A] flex items-center justify-center transition-colors cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" />
        </button>

        {/* 5. Delete Selected */}
        <button
          type="button"
          onClick={onDeleteSelected}
          disabled={selectedCount === 0}
          title={selectedCount > 0 ? `Delete ${selectedCount} Selected Entries` : 'Select entries to delete'}
          className="w-[30px] h-[28px] rounded-[4px] bg-[#141418] hover:bg-[#2B1A1E] border border-[#2B2B33] hover:border-[#6E2D35] text-[#DDDDE6] hover:text-[#FF858D] disabled:opacity-45 disabled:hover:bg-[#141418] disabled:hover:border-[#2B2B33] disabled:hover:text-[#DDDDE6] flex items-center justify-center transition-colors cursor-pointer shrink-0"
        >
          <Trash2 className="w-4 h-4" />
        </button>

        {/* 6. Undo + History Split Button */}
        <div className="relative flex items-center shrink-0">
          <button
            type="button"
            onClick={onUndo}
            disabled={!canUndo}
            title="Undo (Ctrl+Z)"
            className="w-[30px] h-[28px] rounded-l-[4px] bg-[#141418] hover:bg-[#22222A] border border-[#2B2B33] text-[#DDDDE6] disabled:opacity-45 flex items-center justify-center transition-colors cursor-pointer"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => {
              setOpenMenu(null);
              setOpenPopover((p) => (p === 'history' ? null : 'history'));
            }}
            title="History (Undo / Redo)"
            className="w-[22px] h-[28px] rounded-r-[4px] bg-[#141418] hover:bg-[#22222A] border-y border-r border-[#2B2B33] text-[#BDBDC9] flex items-center justify-center transition-colors cursor-pointer"
          >
            <ChevronDown className="w-3 h-3" />
          </button>
          {openPopover === 'history' && (
            <div className="absolute left-0 top-full mt-1 w-48 rounded-[5px] bg-[#16161B] border border-[#2F2F38] shadow-2xl py-1 z-50">
              <button
                type="button"
                disabled={!canUndo}
                onClick={() => runMenuAction(onUndo)}
                className={menuItemCls}
              >
                <span className="flex items-center gap-2">
                  <Undo2 className="w-3.5 h-3.5" />
                  Undo
                </span>
                <span className="text-[11px] font-mono tabular-nums text-[#8C8C9A]">{undoCount}</span>
              </button>
              <button
                type="button"
                disabled={!canRedo}
                onClick={() => runMenuAction(onRedo)}
                className={menuItemCls}
              >
                <span className="flex items-center gap-2">
                  <Redo2 className="w-3.5 h-3.5" />
                  Redo
                </span>
                <span className="text-[11px] font-mono tabular-nums text-[#8C8C9A]">{redoCount}</span>
              </button>
            </div>
          )}
        </div>

        {/* 7. Duplicate Selected */}
        <button
          type="button"
          onClick={onDuplicateSelected}
          disabled={selectedCount === 0}
          title={selectedCount > 0 ? `Duplicate ${selectedCount} Selected Entries (Ctrl+D)` : 'Select entries to duplicate'}
          className="w-[30px] h-[28px] rounded-[4px] bg-[#141418] hover:bg-[#22222A] border border-[#2B2B33] text-[#DDDDE6] disabled:opacity-45 flex items-center justify-center transition-colors cursor-pointer shrink-0"
        >
          <Copy className="w-3.5 h-3.5" />
        </button>

        {/* 8. Bulk Edit / Batch Adjust */}
        <button
          type="button"
          onClick={() => onOpenModal('bulk-edit')}
          title="Bulk Edit Entries (State, Group, HSL Adjust)"
          className="w-[34px] h-[28px] rounded-[4px] bg-[#141418] hover:bg-[#22222A] border border-[#2B2B33] text-[#DDDDE6] flex items-center justify-center transition-colors cursor-pointer shrink-0"
        >
          <SquarePen className="w-3.5 h-3.5" />
        </button>

        {/* 9. Color Harmony Generator */}
        <button
          type="button"
          onClick={() => onOpenModal('harmony')}
          title="Color Harmony Generator"
          className="w-[30px] h-[28px] rounded-[4px] bg-[#141418] hover:bg-[#22222A] border border-[#2B2B33] text-[#DDDDE6] flex items-center justify-center transition-colors cursor-pointer shrink-0"
        >
          <Palette className="w-3.5 h-3.5" />
        </button>

        {/* 10. Eyedropper Tool */}
        <button
          type="button"
          onClick={onEyedropper}
          title="Screen Eyedropper / Pin Active Color"
          className="w-[30px] h-[28px] rounded-[4px] bg-[#141418] hover:bg-[#22222A] border border-[#2B2B33] text-[#DDDDE6] flex items-center justify-center transition-colors cursor-pointer shrink-0"
        >
          <Pipette className="w-3.5 h-3.5" />
        </button>

        {/* 11. Palette Definition Dropdown */}
        <div className="relative flex items-center shrink-0">
          <button
            type="button"
            onClick={() => {
              setOpenMenu(null);
              setOpenPopover((p) => (p === 'preset' ? null : 'preset'));
            }}
            title={`Palette Definition: ${definitionName}`}
            className="h-[28px] px-2.5 rounded-l-[4px] bg-[#141418] hover:bg-[#22222A] border border-[#2B2B33] text-[12.5px] text-[#E6E6EE] flex items-center gap-2 transition-colors cursor-pointer max-w-[162px]"
          >
            <PenLine className="w-3.5 h-3.5 text-[#C6C6D2] shrink-0" />
            <span className="truncate">{definitionName}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setOpenMenu(null);
              setOpenPopover((p) => (p === 'preset' ? null : 'preset'));
            }}
            title="Switch Palette Definition"
            className="w-[24px] h-[28px] rounded-r-[4px] bg-[#141418] hover:bg-[#22222A] border-y border-r border-[#2B2B33] text-[#C6C6D2] flex items-center justify-center transition-colors cursor-pointer"
          >
            <ChevronDown className="w-3.5 h-3.5" />
          </button>

          {openPopover === 'preset' && (
            <div className="absolute left-0 top-full mt-1 w-60 rounded-[5px] bg-[#16161B] border border-[#2F2F38] shadow-2xl py-1 z-50">
              <div className="px-3 py-1 text-[11px] text-[#8E8E9E] border-b border-[#26262F]">
                Palette Definitions &amp; Presets
              </div>
              {PALETTE_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => runMenuAction(() => onApplyPreset(preset.id))}
                  className={menuItemCls}
                >
                  <span className="truncate">{preset.definitionName}</span>
                  {definitionName === preset.definitionName && (
                    <Check className="w-3.5 h-3.5 text-[#2BC4C8] shrink-0" />
                  )}
                </button>
              ))}
              <div className="my-1 border-t border-[#282831]" />
              <button
                type="button"
                onClick={() => runMenuAction(() => onOpenModal('import-export'))}
                className={menuItemCls}
              >
                <span>Import / Export Definition...</span>
              </button>
            </div>
          )}
        </div>

        {/* 12. List / Compact Table Toggle */}
        <button
          type="button"
          onClick={() => onSetViewMode(viewMode === 'table' ? 'compact' : 'table')}
          title={
            viewMode === 'compact'
              ? 'Switch to Standard Row Density'
              : viewMode === 'grid'
                ? 'Switch to Table Editor View'
                : 'Switch to Compact Row Density'
          }
          className={`w-[30px] h-[28px] rounded-[4px] border flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
            viewMode === 'compact'
              ? 'bg-[#174A4C] border-[#249599] text-[#B8FAFC]'
              : 'bg-[#141418] hover:bg-[#22222A] border-[#2B2B33] text-[#DDDDE6]'
          }`}
        >
          <List className="w-4 h-4" />
        </button>

        {/* 13. Edit Filters Dropdown */}
        <div className="relative shrink-0">
          <button
            type="button"
            onClick={() => {
              setOpenMenu(null);
              setOpenPopover((p) => (p === 'filters' ? null : 'filters'));
            }}
            title="Manage Filter States & Groups"
            className="h-[28px] px-2.5 rounded-[4px] bg-[#141418] hover:bg-[#22222A] border border-[#2B2B33] text-[12.5px] text-[#E6E6EE] flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            <span>Edit Filters:</span>
            <ChevronDown className="w-3.5 h-3.5 text-[#BDBDC9]" />
          </button>

          {openPopover === 'filters' && (
            <div className="absolute left-0 top-full mt-1 w-56 rounded-[5px] bg-[#16161B] border border-[#2F2F38] shadow-2xl py-1 z-50">
              <button
                type="button"
                onClick={() => runMenuAction(() => onOpenModal('manage-filters'))}
                className={menuItemCls}
              >
                <span className="flex items-center gap-2">
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  Manage States &amp; Groups...
                </span>
              </button>
              <button
                type="button"
                onClick={() => runMenuAction(onResetFilters)}
                className={menuItemCls}
              >
                <span>Clear Active Search &amp; Filters</span>
              </button>
            </div>
          )}
        </div>

        {/* 14. Swatch Grid / Live Preview Toggle */}
        <button
          type="button"
          onClick={() => onSetViewMode(viewMode === 'grid' ? 'table' : 'grid')}
          title={viewMode === 'grid' ? 'Return to Table Editor' : 'Swatch Grid & Live Preview'}
          className={`w-[30px] h-[28px] rounded-[4px] border flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
            viewMode === 'grid'
              ? 'bg-[#1B8487] border-[#28AEB2] text-[#04191A]'
              : 'bg-[#1D1D23] hover:bg-[#292932] border-[#31313B] text-[#DDDDE6]'
          }`}
        >
          <LayoutGrid className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
}
