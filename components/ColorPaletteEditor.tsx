'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import type {
  ActiveModal,
  ColorEntry,
  HSVA,
  PaletteDocument,
  SortDirection,
  SortField,
  ViewMode,
} from '@/types/palette';
import {
  DEFAULT_ENTRIES,
  DEFAULT_FAVORITE_COLORS,
  DEFAULT_GROUPS,
  DEFAULT_STATES,
  PALETTE_PRESETS,
} from '@/lib/palette-presets';
import {
  argbHexToRgba,
  exportPaletteToFormat,
  hsvaToRgba,
  parseColorString,
  parseImportedPalette,
  relativeLuminance,
  rgbaToArgbHex,
  rgbaToHsva,
} from '@/lib/color-utils';
import { APP_VERSION } from '@/lib/version';
import TopChrome from '@/components/TopChrome';
import ColorWheelPicker from '@/components/ColorWheelPicker';
import PaletteTable from '@/components/PaletteTable';
import EditorModals, { applyBulkColorTransform } from '@/components/EditorModals';

const STORAGE_KEY = 'cpb_workspace_v1';
const MAX_HISTORY = 50;

const INITIAL_HSVA: HSVA = rgbaToHsva({ r: 75, g: 140, b: 255, a: 255 });

function createEntryId(): string {
  return `entry-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

interface EyeDropperResult {
  sRGBHex: string;
}

interface EyeDropperWindow extends Window {
  EyeDropper?: new () => { open: () => Promise<EyeDropperResult> };
}

export default function ColorPaletteEditor() {
  const [fileName, setFileName] = useState('New Palette.cpb');
  const [definitionName, setDefinitionName] = useState('Color Palette Default');
  const [entries, setEntries] = useState<ColorEntry[]>(DEFAULT_ENTRIES);
  const [customStates, setCustomStates] = useState<string[]>(DEFAULT_STATES);
  const [customGroups, setCustomGroups] = useState<string[]>(DEFAULT_GROUPS);
  const [favoriteColors, setFavoriteColors] = useState<string[]>(DEFAULT_FAVORITE_COLORS);
  const [isDirty, setIsDirty] = useState(false);

  const [hsva, setHsva] = useState<HSVA>(INITIAL_HSVA);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [searchQuery, setSearchQuery] = useState('');
  const [stateFilter, setStateFilter] = useState('All');
  const [groupFilter, setGroupFilter] = useState('All');
  const [sortField, setSortField] = useState<SortField>('order');
  const [sortDir, setSortDir] = useState<SortDirection>('asc');
  const [viewMode, setViewMode] = useState<ViewMode>('table');

  const [activeModal, setActiveModal] = useState<ActiveModal>(null);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  // Undo / Redo Stacks storing snapshots of entries
  const [undoStack, setUndoStack] = useState<ColorEntry[][]>([]);
  const [redoStack, setRedoStack] = useState<ColorEntry[][]>([]);
  const [hydrated, setHydrated] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const activePickerArgb = useMemo(
    () => rgbaToArgbHex(hsvaToRgba(hsva)),
    [hsva]
  );

  const notify = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 2100);
  }, []);

  // Load saved workspace from localStorage after mount
  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<PaletteDocument>;
          if (Array.isArray(parsed.entries) && parsed.entries.length > 0) {
            setEntries(parsed.entries);
          }
          if (typeof parsed.fileName === 'string' && parsed.fileName) {
            setFileName(parsed.fileName);
          }
          if (typeof parsed.definitionName === 'string' && parsed.definitionName) {
            setDefinitionName(parsed.definitionName);
          }
          if (Array.isArray(parsed.customStates) && parsed.customStates.length > 0) {
            setCustomStates(parsed.customStates);
          }
          if (Array.isArray(parsed.customGroups) && parsed.customGroups.length > 0) {
            setCustomGroups(parsed.customGroups);
          }
          if (Array.isArray(parsed.favoriteColors) && parsed.favoriteColors.length > 0) {
            setFavoriteColors(parsed.favoriteColors);
          }
        }
      } catch {
        // Ignore corrupt storage
      } finally {
        setHydrated(true);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  // Persist workspace to localStorage whenever state changes post-hydration
  useEffect(() => {
    if (!hydrated) return;
    try {
      const doc: PaletteDocument = {
        version: APP_VERSION,
        fileName,
        definitionName,
        entries,
        customStates,
        customGroups,
        favoriteColors,
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(doc));
    } catch {
      // Ignore quota errors
    }
  }, [hydrated, fileName, definitionName, entries, customStates, customGroups, favoriteColors]);

  const commitEntries = useCallback((updater: (prev: ColorEntry[]) => ColorEntry[]) => {
    setEntries((prev) => {
      const next = updater(prev);
      setUndoStack((u) => [...u.slice(-(MAX_HISTORY - 1)), prev]);
      setRedoStack([]);
      setIsDirty(true);
      return next;
    });
  }, []);

  const handleUndo = useCallback(() => {
    setUndoStack((prevUndo) => {
      if (prevUndo.length === 0) return prevUndo;
      const previous = prevUndo[prevUndo.length - 1];
      setEntries((curr) => {
        setRedoStack((r) => [...r.slice(-(MAX_HISTORY - 1)), curr]);
        return previous;
      });
      setIsDirty(true);
      return prevUndo.slice(0, -1);
    });
  }, []);

  const handleRedo = useCallback(() => {
    setRedoStack((prevRedo) => {
      if (prevRedo.length === 0) return prevRedo;
      const nextState = prevRedo[prevRedo.length - 1];
      setEntries((curr) => {
        setUndoStack((u) => [...u.slice(-(MAX_HISTORY - 1)), curr]);
        return nextState;
      });
      setIsDirty(true);
      return prevRedo.slice(0, -1);
    });
  }, []);

  const handleAddEntry = useCallback(() => {
    commitEntries((prev) => {
      const nextOrder = prev.reduce((max, e) => Math.max(max, e.order), 0) + 1;
      const newEntry: ColorEntry = {
        id: createEntryId(),
        order: nextOrder,
        name: `Color ${nextOrder}`,
        state: stateFilter !== 'All' ? stateFilter : 'All',
        group: groupFilter !== 'All' ? groupFilter : 'All',
        colorCode: activePickerArgb,
        note: '',
      };
      return [newEntry, ...prev];
    });
    notify(`Added entry with ${activePickerArgb}`);
  }, [activePickerArgb, commitEntries, groupFilter, notify, stateFilter]);

  const handleDeleteSelected = useCallback(() => {
    if (selectedIds.size === 0) return;
    const count = selectedIds.size;
    commitEntries((prev) => prev.filter((e) => !selectedIds.has(e.id)));
    setSelectedIds(new Set());
    notify(`Deleted ${count} ${count === 1 ? 'entry' : 'entries'}`);
  }, [commitEntries, notify, selectedIds]);

  const handleDuplicateSelected = useCallback(() => {
    if (selectedIds.size === 0) return;
    const count = selectedIds.size;
    commitEntries((prev) => {
      let maxOrder = prev.reduce((m, e) => Math.max(m, e.order), 0);
      const out: ColorEntry[] = [];
      for (const e of prev) {
        out.push(e);
        if (selectedIds.has(e.id)) {
          maxOrder += 1;
          out.push({
            ...e,
            id: createEntryId(),
            order: maxOrder,
            name: `${e.name} Copy`,
          });
        }
      }
      return out;
    });
    notify(`Duplicated ${count} ${count === 1 ? 'entry' : 'entries'}`);
  }, [commitEntries, notify, selectedIds]);

  const handleNewPalette = useCallback(() => {
    commitEntries(() => []);
    setFileName('Untitled Palette.cpb');
    setDefinitionName('Custom Palette');
    setSelectedIds(new Set());
    setSearchQuery('');
    setStateFilter('All');
    setGroupFilter('All');
    notify('Created new empty palette');
  }, [commitEntries, notify]);

  const handleResetDefault = useCallback(() => {
    commitEntries(() => DEFAULT_ENTRIES.map((e) => ({ ...e })));
    setFileName('New Palette.cpb');
    setDefinitionName('Color Palette Default');
    setCustomStates(DEFAULT_STATES);
    setCustomGroups(DEFAULT_GROUPS);
    setFavoriteColors(DEFAULT_FAVORITE_COLORS);
    setSelectedIds(new Set());
    setSearchQuery('');
    setStateFilter('All');
    setGroupFilter('All');
    setSortField('order');
    setSortDir('asc');
    setHsva(INITIAL_HSVA);
    setIsDirty(false);
    notify('Restored default 14-entry palette');
  }, [commitEntries, notify]);

  const downloadCpb = useCallback(
    (targetFileName: string, targetDefName: string) => {
      const normalizedFile = targetFileName.endsWith('.cpb')
        ? targetFileName
        : `${targetFileName}.cpb`;
      const content = exportPaletteToFormat(entries, 'cpb', {
        fileName: normalizedFile,
        definitionName: targetDefName,
        customStates,
        customGroups,
        favoriteColors,
      });
      const blob = new Blob([content], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = normalizedFile;
      a.click();
      URL.revokeObjectURL(url);
      setIsDirty(false);
      notify(`Saved ${normalizedFile}`);
    },
    [customGroups, customStates, entries, favoriteColors, notify]
  );

  const handleSavePalette = useCallback(() => {
    downloadCpb(fileName, definitionName);
  }, [definitionName, downloadCpb, fileName]);

  const handleFileInputChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = parseImportedPalette(text);
      if (!parsed || parsed.entries.length === 0) {
        notify('File did not contain recognizable palette colors');
        return;
      }
      commitEntries(() =>
        parsed.entries.map((item, idx) => ({
          ...item,
          id: createEntryId(),
          order: idx + 1,
        }))
      );
      setFileName(parsed.fileName ?? file.name);
      if (parsed.definitionName) setDefinitionName(parsed.definitionName);
      if (parsed.customStates) setCustomStates(parsed.customStates);
      if (parsed.customGroups) setCustomGroups(parsed.customGroups);
      if (parsed.favoriteColors) setFavoriteColors(parsed.favoriteColors);
      setSelectedIds(new Set());
      setIsDirty(false);
      notify(`Opened ${file.name} (${parsed.entries.length} entries)`);
    } catch {
      notify('Unable to read selected file');
    }
  };

  const handleEyedropper = useCallback(async () => {
    const w = window as EyeDropperWindow;
    if (w.EyeDropper) {
      try {
        const picker = new w.EyeDropper();
        const res = await picker.open();
        const rgba = parseColorString(res.sRGBHex);
        if (rgba) {
          setHsva(rgbaToHsva({ ...rgba, a: 255 }));
          notify(`Sampled ${res.sRGBHex.toUpperCase()}`);
        }
        return;
      } catch {
        // User canceled eyedropper
        return;
      }
    }
    // Fallback when EyeDropper API is unsupported: pin current color to favorites
    setFavoriteColors((prev) =>
      prev.includes(activePickerArgb) ? prev : [activePickerArgb, ...prev]
    );
    notify(`Pinned ${activePickerArgb} to favorites`);
  }, [activePickerArgb, notify]);

  const handleToggleFavorite = useCallback(
    (argbHex: string) => {
      const upper = argbHex.toUpperCase();
      setFavoriteColors((prev) => {
        if (prev.some((c) => c.toUpperCase() === upper)) {
          notify(`Removed ${upper} from favorites`);
          return prev.filter((c) => c.toUpperCase() !== upper);
        }
        notify(`Pinned ${upper} to favorites`);
        return [...prev, upper];
      });
    },
    [notify]
  );

  const handleApplyPreset = useCallback(
    (presetId: string) => {
      const preset = PALETTE_PRESETS.find((p) => p.id === presetId);
      if (!preset) return;
      commitEntries(() =>
        preset.entries.map((item, idx) => ({
          ...item,
          id: createEntryId(),
          order: idx + 1,
        }))
      );
      setDefinitionName(preset.definitionName);
      setFileName(preset.fileName);
      setSelectedIds(new Set());
      setStateFilter('All');
      setGroupFilter('All');
      setSearchQuery('');
      notify(`Loaded preset: ${preset.definitionName}`);
    },
    [commitEntries, notify]
  );

  // Filtered and sorted entries
  const visibleEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = entries.filter((entry) => {
      if (stateFilter !== 'All' && entry.state !== stateFilter) return false;
      if (groupFilter !== 'All' && entry.group !== groupFilter) return false;
      if (q) {
        const hay = `${entry.name} ${entry.colorCode} ${entry.state} ${entry.group} ${entry.note}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const dir = sortDir === 'asc' ? 1 : -1;
    return [...filtered].sort((a, b) => {
      if (sortField === 'order') return (a.order - b.order) * dir;
      if (sortField === 'hue') {
        const ha = rgbaToHsva(argbHexToRgba(a.colorCode)).h;
        const hb = rgbaToHsva(argbHexToRgba(b.colorCode)).h;
        return (ha - hb) * dir;
      }
      if (sortField === 'luminance') {
        const la = relativeLuminance(argbHexToRgba(a.colorCode));
        const lb = relativeLuminance(argbHexToRgba(b.colorCode));
        return (la - lb) * dir;
      }
      return a[sortField].localeCompare(b[sortField], undefined, { numeric: true }) * dir;
    });
  }, [entries, groupFilter, searchQuery, sortDir, sortField, stateFilter]);

  const handleToggleSort = useCallback((field: SortField) => {
    setSortField((prevField) => {
      if (prevField === field) {
        setSortDir((prevDir) => (prevDir === 'asc' ? 'desc' : 'asc'));
        return prevField;
      }
      setSortDir('asc');
      return field;
    });
  }, []);

  // Global Keyboard Shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inInput =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        handleSavePalette();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        if (inInput) return;
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        if (inInput) return;
        e.preventDefault();
        handleRedo();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd') {
        if (inInput) return;
        e.preventDefault();
        handleDuplicateSelected();
        return;
      }
      if (e.altKey && e.key.toLowerCase() === 'a') {
        e.preventDefault();
        handleAddEntry();
        return;
      }
      if (e.key === 'Delete' && !inInput && selectedIds.size > 0) {
        e.preventDefault();
        handleDeleteSelected();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    handleAddEntry,
    handleDeleteSelected,
    handleDuplicateSelected,
    handleRedo,
    handleSavePalette,
    handleUndo,
    selectedIds.size,
  ]);

  const handleToggleSelect = useCallback((id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const handleToggleSelectAll = useCallback(() => {
    setSelectedIds((prev) => {
      const allVisible = visibleEntries.every((e) => prev.has(e.id));
      if (allVisible) {
        const next = new Set(prev);
        for (const e of visibleEntries) next.delete(e.id);
        return next;
      }
      const next = new Set(prev);
      for (const e of visibleEntries) next.add(e.id);
      return next;
    });
  }, [visibleEntries]);

  const handleUpdateEntry = useCallback(
    (id: string, patch: Partial<ColorEntry>, commitHistory = false) => {
      if (commitHistory) {
        commitEntries((prev) => prev.map((e) => (e.id === id ? { ...e, ...patch } : e)));
      } else {
        setEntries((prev) => prev.map((e) => (e.id === id ? { ...e, ...patch } : e)));
        setIsDirty(true);
      }
    },
    [commitEntries]
  );

  return (
    <main className="h-screen w-screen overflow-hidden flex flex-col bg-[#000000] text-[#EAEAEF]">
      {/* Hidden native file picker */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".cpb,.json,.css,.scss,.txt"
        onChange={handleFileInputChange}
        className="hidden"
      />

      {/* Top Desktop Chrome: Title Bar + Menu Bar + Icon Toolbar */}
      <TopChrome
        fileName={fileName}
        definitionName={definitionName}
        isDirty={isDirty}
        canUndo={undoStack.length > 0}
        canRedo={redoStack.length > 0}
        undoCount={undoStack.length}
        redoCount={redoStack.length}
        selectedCount={selectedIds.size}
        viewMode={viewMode}
        onNewPalette={handleNewPalette}
        onTriggerOpenFile={() => fileInputRef.current?.click()}
        onSavePalette={handleSavePalette}
        onAddEntry={handleAddEntry}
        onDeleteSelected={handleDeleteSelected}
        onUndo={handleUndo}
        onRedo={handleRedo}
        onDuplicateSelected={handleDuplicateSelected}
        onSelectAll={() => setSelectedIds(new Set(visibleEntries.map((e) => e.id)))}
        onDeselectAll={() => setSelectedIds(new Set())}
        onEyedropper={handleEyedropper}
        onApplyPreset={handleApplyPreset}
        onSetViewMode={setViewMode}
        onResetFilters={() => {
          setSearchQuery('');
          setStateFilter('All');
          setGroupFilter('All');
        }}
        onResetDefault={handleResetDefault}
        onToggleSidebar={() => setSidebarCollapsed((c) => !c)}
        onOpenModal={setActiveModal}
        onSortBy={(field) => {
          setSortField(field);
          setSortDir('asc');
        }}
      />

      {/* Main Split Editor Body (fills 100% of remaining viewport height) */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        <ColorWheelPicker
          hsva={hsva}
          onChangeHsva={setHsva}
          collapsed={sidebarCollapsed}
          onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
          favoriteColors={favoriteColors}
          onToggleFavorite={handleToggleFavorite}
          onOpenHelp={() => setActiveModal('picker-help')}
          onCopyFeedback={(val) => notify(`Copied ${val}`)}
        />

        <PaletteTable
          entries={visibleEntries}
          totalCount={entries.length}
          selectedIds={selectedIds}
          activePickerArgb={activePickerArgb}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          stateFilter={stateFilter}
          onStateFilterChange={setStateFilter}
          groupFilter={groupFilter}
          onGroupFilterChange={setGroupFilter}
          availableStates={customStates}
          availableGroups={customGroups}
          sortField={sortField}
          sortDir={sortDir}
          onToggleSort={handleToggleSort}
          viewMode={viewMode}
          onToggleSelect={handleToggleSelect}
          onToggleSelectAll={handleToggleSelectAll}
          onPickToWheel={(entry) => {
            setHsva(rgbaToHsva(argbHexToRgba(entry.colorCode)));
            notify(`Loaded ${entry.name} (${entry.colorCode}) into picker`);
          }}
          onApplyFromWheel={(id) => {
            const target = entries.find((e) => e.id === id);
            commitEntries((prev) =>
              prev.map((e) => (e.id === id ? { ...e, colorCode: activePickerArgb } : e))
            );
            notify(`Applied ${activePickerArgb} to ${target?.name ?? 'entry'}`);
          }}
          onUpdateEntry={handleUpdateEntry}
          onAddEntry={handleAddEntry}
          onResetFilters={() => {
            setSearchQuery('');
            setStateFilter('All');
            setGroupFilter('All');
          }}
          onCopyFeedback={(val) => notify(`Copied ${val}`)}
        />
      </div>

      {/* Utility Modals */}
      <EditorModals
        activeModal={activeModal}
        onClose={() => setActiveModal(null)}
        fileName={fileName}
        definitionName={definitionName}
        entries={entries}
        selectedIds={selectedIds}
        activePickerArgb={activePickerArgb}
        customStates={customStates}
        customGroups={customGroups}
        favoriteColors={favoriteColors}
        onRenameSave={(newFile, newDef, download) => {
          setFileName(newFile);
          setDefinitionName(newDef);
          if (download) {
            downloadCpb(newFile, newDef);
          } else {
            setIsDirty(true);
            notify(`Renamed palette to ${newFile}`);
          }
        }}
        onImportEntries={(imported, mode, meta) => {
          commitEntries((prev) => {
            const baseOrder = mode === 'append' ? prev.reduce((m, e) => Math.max(m, e.order), 0) : 0;
            const mapped: ColorEntry[] = imported.map((item, idx) => ({
              ...item,
              id: createEntryId(),
              order: baseOrder + idx + 1,
            }));
            return mode === 'append' ? [...prev, ...mapped] : mapped;
          });
          if (meta?.fileName && mode === 'replace') setFileName(meta.fileName);
          if (meta?.definitionName && mode === 'replace') setDefinitionName(meta.definitionName);
          notify(`Imported ${imported.length} colors`);
        }}
        onAddHarmonyColors={(items) => {
          commitEntries((prev) => {
            let maxOrder = prev.reduce((m, e) => Math.max(m, e.order), 0);
            const added: ColorEntry[] = items.map((item) => {
              maxOrder += 1;
              return {
                id: createEntryId(),
                order: maxOrder,
                name: item.label,
                state: 'All',
                group: 'Accent',
                colorCode: item.colorCode,
                note: 'Generated harmony',
              };
            });
            return [...prev, ...added];
          });
          notify(`Added ${items.length} harmony colors`);
        }}
        onBulkUpdate={(opts) => {
          const hasSelection = selectedIds.size > 0;
          commitEntries((prev) =>
            prev.map((e) => {
              if (hasSelection && !selectedIds.has(e.id)) return e;
              return applyBulkColorTransform(e, opts);
            })
          );
          notify(`Updated ${hasSelection ? selectedIds.size : entries.length} entries`);
        }}
        onUpdateCustomLists={(states, groups) => {
          setCustomStates(states);
          setCustomGroups(groups);
          if (!states.includes(stateFilter)) setStateFilter('All');
          if (!groups.includes(groupFilter)) setGroupFilter('All');
        }}
        onPickHexToWheel={(hex) => {
          setHsva(rgbaToHsva(argbHexToRgba(hex)));
          notify(`Loaded ${hex} into picker`);
        }}
        onNotify={notify}
      />

      {/* Transient Action Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            role="status"
            aria-live="polite"
            className="fixed bottom-3 right-3 z-50 px-3 py-1.5 rounded-[4px] bg-[#162728] border border-[#248A8E] text-[12px] text-[#E8FAFA] shadow-xl pointer-events-none"
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}
