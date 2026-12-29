# Changelog

All notable changes to **Color Palette Builder** are documented in this file.

## [Unreleased]

### Fixed
- CSS and SCSS imports now interpret eight-digit hex as `#RRGGBBAA`, four-digit hex as `#RGBA`, and numeric CSS alpha as a 0–1 value. Native `.cpb`, JSON and picker ARGB/byte-alpha formats remain unchanged.
- CSS variable imports ignore comments and accept an omitted final semicolon. Unsupported declarations no longer fall back to the native hex-list importer.

### Tests
- Added dependency-free colour-import regression tests; run `npm test` with Node.js 22.18+ (or Node.js 24).

## [1.0.0] - 2026-12-21

### Added
- Full-viewport dark desktop utility interface with Title Bar, Menu Bar (`File`, `Edit`, `Tools`, `Help`), and Primary Icon Toolbar.
- Interactive left-pane Color Picker featuring three switchable modes (HSV Color Wheel, 2D Saturation-Value Box, and RGB/HSV/HSL Sliders), Value and Alpha checkerboard sliders, live vertical preview bar, pinned favorite swatches, collapsible `More` numeric channels, and four synchronized editable/copyable color outputs (`#RRGGBB`, `#AARRGGBB`, `rgb(r g b / a)`, and multi-format CSS/code snippet).
- High-density Palette Entries Table preloaded with the 14 default color entries, bidirectional picker transfer controls (`Pick to Wheel` and `Apply from Wheel`), swatch quick-copy buttons, inline editing for Element Name, State, Group, ARGB Color Code, and Entry Note, multi-column sorting, and live Search + State/Group filtering.
- Swatch Grid & Live Preview view toggle and Compact Row toggle.
- Full workflow tools: 50-step Undo/Redo history, Duplicate/Bulk Edit selected entries, Color Harmony Generator, WCAG 2.1 Contrast Checker, Custom States & Groups filter manager, and `.cpb` / JSON / CSS Variables / Tailwind / SCSS / iTerm2 import and export.
- LocalStorage auto-persistence, keyboard shortcuts, and About dialog displaying live version and release history.
