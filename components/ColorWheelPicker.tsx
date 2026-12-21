'use client';

import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  ChevronsUpDown,
  Circle,
  Square,
  SlidersHorizontal,
  Star,
  Copy,
  Check,
  HelpCircle,
} from 'lucide-react';
import type { HSVA, PickerMode } from '@/types/palette';
import {
  clamp,
  hsvaToRgba,
  rgbaToArgbHex,
  rgbaToCssRgba,
  rgbaToHsla,
  rgbaToHsva,
  rgbaToRgbHex,
  rgbaToSpaceRgb255,
  parseColorString,
  argbHexToRgba,
} from '@/lib/color-utils';

interface ColorWheelPickerProps {
  hsva: HSVA;
  onChangeHsva: (next: HSVA) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  favoriteColors: string[];
  onToggleFavorite: (argbHex: string) => void;
  onOpenHelp: () => void;
  onCopyFeedback: (label: string) => void;
}

const WHEEL_SIZE = 172;
const SWATCHES_PER_PAGE = 9;

export default function ColorWheelPicker({
  hsva,
  onChangeHsva,
  collapsed,
  onToggleCollapse,
  favoriteColors,
  onToggleFavorite,
  onOpenHelp,
  onCopyFeedback,
}: ColorWheelPickerProps) {
  const [mode, setMode] = useState<PickerMode>('wheel');
  const [showMore, setShowMore] = useState(false);
  const [favPage, setFavPage] = useState(0);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const rgba = hsvaToRgba(hsva);
  const hsla = rgbaToHsla(rgba);
  const rgbHex = rgbaToRgbHex(rgba);
  const argbHex = rgbaToArgbHex(rgba);
  const spaceRgb = rgbaToSpaceRgb255(rgba);
  const cssRgba = rgbaToCssRgba(rgba);
  const fullBrightnessRgb = hsvaToRgba({ h: hsva.h, s: hsva.s, v: 100, a: 255 });
  const fullBrightnessHex = rgbaToRgbHex(fullBrightnessRgb);
  const pureHueHex = rgbaToRgbHex(hsvaToRgba({ h: hsva.h, s: 100, v: 100, a: 255 }));

  const [hexDraft, setHexDraft] = useState(rgbHex);
  const [argbDraft, setArgbDraft] = useState(argbHex);
  const [rgbDraft, setRgbDraft] = useState(spaceRgb);
  const [editingField, setEditingField] = useState<string | null>(null);

  const hexDisplay = editingField === 'hex' ? hexDraft : rgbHex;
  const argbDisplay = editingField === 'argb' ? argbDraft : argbHex;
  const rgbDisplay = editingField === 'rgb' ? rgbDraft : spaceRgb;

  const wheelCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const svCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const valueTrackRef = useRef<HTMLDivElement | null>(null);
  const alphaTrackRef = useRef<HTMLDivElement | null>(null);
  const hueTrackRef = useRef<HTMLDivElement | null>(null);

  // Draw HSV Color Wheel on canvas
  useEffect(() => {
    if (collapsed || mode !== 'wheel') return;
    const canvas = wheelCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const pxSize = Math.round(WHEEL_SIZE * dpr);
    if (canvas.width !== pxSize || canvas.height !== pxSize) {
      canvas.width = pxSize;
      canvas.height = pxSize;
    }

    const image = ctx.createImageData(pxSize, pxSize);
    const data = image.data;
    const cx = pxSize / 2;
    const cy = pxSize / 2;
    const radius = pxSize / 2 - 1;
    const vFactor = Math.max(0.18, hsva.v / 100);

    for (let y = 0; y < pxSize; y++) {
      for (let x = 0; x < pxSize; x++) {
        const dx = x - cx;
        const dy = y - cy;
        const dist = Math.sqrt(dx * dx + dy * dy);
        const idx = (y * pxSize + x) * 4;

        if (dist <= radius + 1) {
          let angle = Math.atan2(dy, dx) * (180 / Math.PI);
          if (angle < 0) angle += 360;
          const sat = Math.min(1, dist / radius);

          // Fast HSV->RGB inline for crisp rendering
          const c = vFactor * sat;
          const xVal = c * (1 - Math.abs(((angle / 60) % 2) - 1));
          const m = vFactor - c;
          let r = 0;
          let g = 0;
          let b = 0;
          if (angle < 60) {
            r = c;
            g = xVal;
          } else if (angle < 120) {
            r = xVal;
            g = c;
          } else if (angle < 180) {
            g = c;
            b = xVal;
          } else if (angle < 240) {
            g = xVal;
            b = c;
          } else if (angle < 300) {
            r = xVal;
            b = c;
          } else {
            r = c;
            b = xVal;
          }

          // Smooth anti-aliased edge
          const edgeAlpha = dist > radius - 1 ? clamp(radius + 1 - dist, 0, 1) : 1;
          data[idx] = Math.round((r + m) * 255);
          data[idx + 1] = Math.round((g + m) * 255);
          data[idx + 2] = Math.round((b + m) * 255);
          data[idx + 3] = Math.round(edgeAlpha * 255);
        } else {
          data[idx + 3] = 0;
        }
      }
    }

    ctx.putImageData(image, 0, 0);
  }, [mode, collapsed, hsva.v]);

  // Draw 2D SV Box on canvas
  useEffect(() => {
    if (collapsed || mode !== 'box') return;
    const canvas = svCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = 172;
    const h = 144;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.scale(dpr, dpr);

    // Base hue fill
    ctx.fillStyle = pureHueHex;
    ctx.fillRect(0, 0, w, h);

    // Horizontal white-to-transparent saturation gradient
    const satGrad = ctx.createLinearGradient(0, 0, w, 0);
    satGrad.addColorStop(0, '#FFFFFF');
    satGrad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = satGrad;
    ctx.fillRect(0, 0, w, h);

    // Vertical transparent-to-black value gradient
    const valGrad = ctx.createLinearGradient(0, 0, 0, h);
    valGrad.addColorStop(0, 'rgba(0,0,0,0)');
    valGrad.addColorStop(1, '#000000');
    ctx.fillStyle = valGrad;
    ctx.fillRect(0, 0, w, h);
  }, [mode, collapsed, pureHueHex]);

  const updateFromWheelPointer = useCallback(
    (clientX: number, clientY: number) => {
      const canvas = wheelCanvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const radius = rect.width / 2;
      const dx = clientX - cx;
      const dy = clientY - cy;
      let angle = Math.atan2(dy, dx) * (180 / Math.PI);
      if (angle < 0) angle += 360;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const sat = clamp((dist / radius) * 100, 0, 100);
      onChangeHsva({ ...hsva, h: angle, s: sat });
    },
    [hsva, onChangeHsva]
  );

  const handleWheelPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    updateFromWheelPointer(e.clientX, e.clientY);
  };

  const handleWheelPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.buttons !== 1) return;
    updateFromWheelPointer(e.clientX, e.clientY);
  };

  const updateFromSvBoxPointer = useCallback(
    (clientX: number, clientY: number) => {
      const canvas = svCanvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const s = clamp(((clientX - rect.left) / rect.width) * 100, 0, 100);
      const v = clamp((1 - (clientY - rect.top) / rect.height) * 100, 0, 100);
      onChangeHsva({ ...hsva, s, v });
    },
    [hsva, onChangeHsva]
  );

  const handleSvPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    updateFromSvBoxPointer(e.clientX, e.clientY);
  };

  const handleSvPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.buttons !== 1) return;
    updateFromSvBoxPointer(e.clientX, e.clientY);
  };

  const handleSliderPointer = (
    e: React.PointerEvent<HTMLDivElement>,
    trackRef: React.RefObject<HTMLDivElement | null>,
    onFraction: (frac: number) => void
  ) => {
    const el = trackRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const frac = clamp((e.clientX - rect.left) / rect.width, 0, 1);
    onFraction(frac);
  };

  const copyValue = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(key);
      onCopyFeedback(value);
      window.setTimeout(() => {
        setCopiedField((prev) => (prev === key ? null : prev));
      }, 1200);
    } catch {
      onCopyFeedback(`Copy failed`);
    }
  };

  const commitTextColor = (raw: string, preserveAlphaIf6: boolean) => {
    const parsed = parseColorString(raw);
    if (!parsed) return;
    const isSixHex = /^#?[0-9a-fA-F]{6}$/.test(raw.trim());
    const finalRgba = preserveAlphaIf6 && isSixHex ? { ...parsed, a: hsva.a } : parsed;
    onChangeHsva(rgbaToHsva(finalRgba));
  };

  // Compute wheel thumb position
  const rad = (hsva.h * Math.PI) / 180;
  const wheelRadius = WHEEL_SIZE / 2;
  const thumbX = wheelRadius + Math.cos(rad) * (hsva.s / 100) * (wheelRadius - 2);
  const thumbY = wheelRadius + Math.sin(rad) * (hsva.s / 100) * (wheelRadius - 2);

  const isFavorited = favoriteColors.some((c) => c.toUpperCase() === argbHex.toUpperCase());
  const totalPages = Math.max(1, Math.ceil(favoriteColors.length / SWATCHES_PER_PAGE));
  const safePage = favPage % totalPages;
  const visibleFavorites = favoriteColors.slice(
    safePage * SWATCHES_PER_PAGE,
    safePage * SWATCHES_PER_PAGE + SWATCHES_PER_PAGE
  );

  const snippetText = `${spaceRgb}\n${cssRgba}\nhsl(${hsla.h} ${hsla.s}% ${hsla.l}% / ${Math.round((hsla.a / 255) * 100)}%)`;

  if (collapsed) {
    return (
      <aside className="w-8 shrink-0 bg-[#141416] border-r border-[#232328] flex flex-col items-center py-2 gap-3 select-none">
        <button
          type="button"
          onClick={onToggleCollapse}
          title="Expand Color Picker"
          className="w-6 h-6 rounded-[3px] bg-[#202025] hover:bg-[#2E2E36] text-[#D8D8DF] flex items-center justify-center transition-colors cursor-pointer"
        >
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
        <div
          className="w-5 h-24 rounded-[3px] border border-[#2F2F37] cpb-checkerboard-sm overflow-hidden"
          title={`Active Color: ${argbHex}`}
        >
          <div className="w-full h-full" style={{ backgroundColor: cssRgba }} />
        </div>
      </aside>
    );
  }

  return (
    <aside className="w-[258px] shrink-0 bg-[#141416] border-r border-[#232328] flex flex-col h-full overflow-y-auto overflow-x-hidden select-none">
      {/* Top Mode Bar */}
      <div className="flex items-center justify-between px-1.5 py-1.5 border-b border-[#222227]">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onToggleCollapse}
            title="Collapse Color Picker"
            className="w-5 h-[22px] rounded-[3px] bg-[#222227] hover:bg-[#2E2E35] text-[#C8C8D0] flex items-center justify-center transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => setMode('sliders')}
            title="Channel Sliders Mode"
            className={`w-7 h-[22px] rounded-[3px] flex items-center justify-center transition-colors cursor-pointer ${
              mode === 'sliders'
                ? 'bg-[#219699] text-[#051819] ring-1 ring-[#4FD1D4]/70'
                : 'bg-[#17686B] hover:bg-[#1E8285] text-[#D7F5F6]'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => setMode('wheel')}
            title="HSV Color Wheel Mode"
            className={`w-7 h-[22px] rounded-[3px] flex items-center justify-center transition-colors cursor-pointer ${
              mode === 'wheel'
                ? 'bg-[#219699] text-[#051819] ring-1 ring-[#4FD1D4]/70'
                : 'bg-[#17686B] hover:bg-[#1E8285] text-[#D7F5F6]'
            }`}
          >
            <Circle className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => setMode('box')}
            title="2D Saturation / Value Box Mode"
            className={`w-7 h-[22px] rounded-[3px] flex items-center justify-center transition-colors cursor-pointer ${
              mode === 'box'
                ? 'bg-[#219699] text-[#051819] ring-1 ring-[#4FD1D4]/70'
                : 'bg-[#17686B] hover:bg-[#1E8285] text-[#D7F5F6]'
            }`}
          >
            <Square className="w-3.5 h-3.5" />
          </button>
        </div>

        <button
          type="button"
          onClick={onOpenHelp}
          title="Color Picker Help"
          className="w-6 h-[22px] rounded-[3px] bg-[#2B2B31] hover:bg-[#3A3A43] text-[#E0E0E6] flex items-center justify-center transition-colors cursor-pointer"
        >
          <HelpCircle className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Favorite Swatches Row */}
      <div className="flex items-center gap-1.5 px-2.5 py-2 border-b border-[#222227]">
        <button
          type="button"
          onClick={() => onToggleFavorite(argbHex)}
          title={isFavorited ? 'Remove current color from favorites' : 'Pin current color to favorites'}
          className="w-5 h-5 rounded-[3px] bg-[#202026] hover:bg-[#2D2D35] flex items-center justify-center transition-colors cursor-pointer shrink-0"
        >
          <Star
            className={`w-3.5 h-3.5 ${
              isFavorited ? 'fill-[#F5C542] text-[#F5C542]' : 'fill-[#D8D8DF] text-[#D8D8DF]'
            }`}
          />
        </button>

        <div className="flex items-center gap-[4px] flex-1 min-w-0 justify-end">
          {visibleFavorites.map((hex, i) => {
            const c = argbHexToRgba(hex);
            const active = hex.toUpperCase() === argbHex.toUpperCase();
            return (
              <button
                key={`${hex}-${i}`}
                type="button"
                onClick={() => onChangeHsva(rgbaToHsva(c))}
                title={`Select ${hex}`}
                className={`w-[15px] h-[15px] rounded-[2px] border transition-transform hover:scale-110 cursor-pointer shrink-0 ${
                  active ? 'border-white ring-1 ring-[#219699]' : 'border-[#33333C]'
                }`}
                style={{ backgroundColor: rgbaToCssRgba(c) }}
              />
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => setFavPage((p) => (p + 1) % totalPages)}
          title={`Favorite swatches page ${safePage + 1} of ${totalPages}`}
          className="w-4 h-5 rounded-[2px] bg-[#202026] hover:bg-[#2E2E36] text-[#B8B8C4] flex items-center justify-center transition-colors cursor-pointer shrink-0"
        >
          <ChevronsUpDown className="w-3 h-3" />
        </button>
      </div>

      {/* Primary Picker Canvas + Live Vertical Preview Swatch */}
      <div className="px-2.5 pt-3 pb-2.5">
        <div className="flex items-stretch justify-between gap-2.5">
          {/* Left Interactive Surface */}
          <div className="w-[172px] h-[172px] shrink-0 relative flex flex-col justify-between">
            {mode === 'wheel' && (
              <div className="relative w-[172px] h-[172px]">
                <canvas
                  ref={wheelCanvasRef}
                  style={{ width: WHEEL_SIZE, height: WHEEL_SIZE }}
                  onPointerDown={handleWheelPointerDown}
                  onPointerMove={handleWheelPointerMove}
                  className="block rounded-full cursor-crosshair touch-none"
                />
                {/* Selector Ring */}
                <div
                  className="pointer-events-none absolute w-[11px] h-[11px] rounded-full border-[1.75px] border-white shadow-[0_0_0_1px_rgba(0,0,0,0.65)] -translate-x-1/2 -translate-y-1/2"
                  style={{ left: thumbX, top: thumbY }}
                />
              </div>
            )}

            {mode === 'box' && (
              <div className="flex flex-col gap-2 w-[172px] h-[172px]">
                <div className="relative w-[172px] h-[144px] rounded-[3px] overflow-hidden border border-[#2C2C33]">
                  <canvas
                    ref={svCanvasRef}
                    style={{ width: 172, height: 144 }}
                    onPointerDown={handleSvPointerDown}
                    onPointerMove={handleSvPointerMove}
                    className="block cursor-crosshair touch-none"
                  />
                  <div
                    className="pointer-events-none absolute w-[11px] h-[11px] rounded-full border-[1.75px] border-white shadow-[0_0_0_1px_rgba(0,0,0,0.7)] -translate-x-1/2 -translate-y-1/2"
                    style={{
                      left: `${hsva.s}%`,
                      top: `${100 - hsva.v}%`,
                    }}
                  />
                </div>
                {/* Hue Strip */}
                <div
                  ref={hueTrackRef}
                  onPointerDown={(e) => {
                    e.currentTarget.setPointerCapture(e.pointerId);
                    handleSliderPointer(e, hueTrackRef, (f) =>
                      onChangeHsva({ ...hsva, h: f * 360 })
                    );
                  }}
                  onPointerMove={(e) => {
                    if (e.buttons !== 1) return;
                    handleSliderPointer(e, hueTrackRef, (f) =>
                      onChangeHsva({ ...hsva, h: f * 360 })
                    );
                  }}
                  className="relative h-3.5 w-full rounded-[3px] cursor-ew-resize touch-none border border-[#2C2C33]"
                  style={{
                    background:
                      'linear-gradient(to right, #ff0000 0%, #ffff00 17%, #00ff00 33%, #00ffff 50%, #0000ff 67%, #ff00ff 83%, #ff0000 100%)',
                  }}
                >
                  <div
                    className="pointer-events-none absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3 h-3 rounded-full bg-white border border-black/70 shadow"
                    style={{ left: `${(hsva.h / 360) * 100}%` }}
                  />
                </div>
              </div>
            )}

            {mode === 'sliders' && (
              <div className="w-[172px] h-[172px] flex flex-col justify-between py-0.5 text-[11px]">
                {(
                  [
                    { label: 'R', val: rgba.r, max: 255, color: '#ef4444', set: (v: number) => onChangeHsva(rgbaToHsva({ ...rgba, r: v })) },
                    { label: 'G', val: rgba.g, max: 255, color: '#22c55e', set: (v: number) => onChangeHsva(rgbaToHsva({ ...rgba, g: v })) },
                    { label: 'B', val: rgba.b, max: 255, color: '#3b82f6', set: (v: number) => onChangeHsva(rgbaToHsva({ ...rgba, b: v })) },
                    { label: 'H', val: Math.round(hsva.h), max: 360, color: '#219699', set: (v: number) => onChangeHsva({ ...hsva, h: v }) },
                    { label: 'S', val: Math.round(hsva.s), max: 100, color: '#a855f7', set: (v: number) => onChangeHsva({ ...hsva, s: v }) },
                  ] as const
                ).map((ch) => (
                  <div key={ch.label} className="flex items-center gap-1.5">
                    <span className="w-3.5 text-[#A0A0AC] font-mono text-[10px]">{ch.label}</span>
                    <input
                      type="range"
                      min={0}
                      max={ch.max}
                      value={ch.val}
                      onChange={(e) => ch.set(Number(e.target.value))}
                      className="flex-1 h-1.5 accent-[#219699] bg-[#25252C] rounded cursor-pointer"
                    />
                    <span className="w-7 text-right font-mono tabular-nums text-[10px] text-[#D8D8E0]">
                      {ch.val}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Right Vertical Live Color Preview Bar */}
          <button
            type="button"
            onClick={() => copyValue('swatch', argbHex)}
            title={`Active color ${argbHex} — click to copy`}
            className="w-[34px] h-[172px] shrink-0 rounded-[3px] cpb-checkerboard overflow-hidden border border-[#2B2B33] hover:border-[#4B4B58] transition-colors cursor-pointer relative"
          >
            <div className="w-full h-full" style={{ backgroundColor: cssRgba }} />
          </button>
        </div>

        {/* Value (Brightness) Slider */}
        <div className="mt-4">
          <div
            ref={valueTrackRef}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              handleSliderPointer(e, valueTrackRef, (f) =>
                onChangeHsva({ ...hsva, v: f * 100 })
              );
            }}
            onPointerMove={(e) => {
              if (e.buttons !== 1) return;
              handleSliderPointer(e, valueTrackRef, (f) =>
                onChangeHsva({ ...hsva, v: f * 100 })
              );
            }}
            title={`Brightness / Value: ${Math.round(hsva.v)}%`}
            className="relative h-[8px] w-full rounded-full cursor-ew-resize touch-none border border-[#27272E]"
            style={{
              background: `linear-gradient(to right, #000000 0%, ${fullBrightnessHex} 100%)`,
            }}
          >
            <div
              className="pointer-events-none absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-[11px] h-[11px] rounded-full bg-[#F5F5F7] border border-[#1E1E24] shadow-[0_0_2px_rgba(0,0,0,0.8)]"
              style={{ left: `${hsva.v}%` }}
            />
          </div>
        </div>

        {/* Alpha (Opacity) Slider */}
        <div className="mt-3.5">
          <div
            ref={alphaTrackRef}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              handleSliderPointer(e, alphaTrackRef, (f) =>
                onChangeHsva({ ...hsva, a: Math.round(f * 255) })
              );
            }}
            onPointerMove={(e) => {
              if (e.buttons !== 1) return;
              handleSliderPointer(e, alphaTrackRef, (f) =>
                onChangeHsva({ ...hsva, a: Math.round(f * 255) })
              );
            }}
            title={`Opacity / Alpha: ${hsva.a} / 255 (${Math.round((hsva.a / 255) * 100)}%)`}
            className="relative h-[8px] w-full rounded-full cursor-ew-resize touch-none cpb-checkerboard-sm border border-[#27272E]"
          >
            <div
              className="absolute inset-0 rounded-full pointer-events-none"
              style={{
                background: `linear-gradient(to right, rgba(${rgba.r},${rgba.g},${rgba.b},0) 0%, rgba(${rgba.r},${rgba.g},${rgba.b},1) 100%)`,
              }}
            />
            <div
              className="pointer-events-none absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-[11px] h-[11px] rounded-full bg-[#F5F5F7] border border-[#1E1E24] shadow-[0_0_2px_rgba(0,0,0,0.8)]"
              style={{ left: `${(hsva.a / 255) * 100}%` }}
            />
          </div>
        </div>

        {/* More Toggle */}
        <div className="mt-3.5 flex justify-end">
          <button
            type="button"
            onClick={() => setShowMore((s) => !s)}
            className="inline-flex items-center gap-1 text-[12px] text-[#D8D8E0] hover:text-white transition-colors cursor-pointer py-0.5 px-1 rounded hover:bg-[#1E1E24]"
          >
            <span>More</span>
            {showMore ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>

        {/* Expandable Numeric Channels */}
        {showMore && (
          <div className="mt-2 p-2 rounded-[4px] bg-[#1A1A1F] border border-[#292930] space-y-1.5">
            <div className="grid grid-cols-4 gap-1">
              {(
                [
                  { k: 'R', v: rgba.r, set: (n: number) => onChangeHsva(rgbaToHsva({ ...rgba, r: clamp(n, 0, 255) })) },
                  { k: 'G', v: rgba.g, set: (n: number) => onChangeHsva(rgbaToHsva({ ...rgba, g: clamp(n, 0, 255) })) },
                  { k: 'B', v: rgba.b, set: (n: number) => onChangeHsva(rgbaToHsva({ ...rgba, b: clamp(n, 0, 255) })) },
                  { k: 'A', v: rgba.a, set: (n: number) => onChangeHsva({ ...hsva, a: clamp(n, 0, 255) }) },
                ] as const
              ).map((ch) => (
                <label key={ch.k} className="flex flex-col gap-0.5">
                  <span className="text-[10px] text-[#8F8F9D] font-mono">{ch.k}</span>
                  <input
                    type="number"
                    min={0}
                    max={255}
                    value={ch.v}
                    onChange={(e) => ch.set(Number(e.target.value) || 0)}
                    className="w-full h-6 px-1 rounded-[3px] bg-[#121216] border border-[#2E2E36] text-[11px] font-mono tabular-nums text-[#E8E8EE] focus:outline-none focus:border-[#219699]"
                  />
                </label>
              ))}
            </div>
            <div className="grid grid-cols-3 gap-1">
              {(
                [
                  { k: 'H°', v: Math.round(hsva.h), max: 360, set: (n: number) => onChangeHsva({ ...hsva, h: clamp(n, 0, 360) }) },
                  { k: 'S%', v: Math.round(hsva.s), max: 100, set: (n: number) => onChangeHsva({ ...hsva, s: clamp(n, 0, 100) }) },
                  { k: 'V%', v: Math.round(hsva.v), max: 100, set: (n: number) => onChangeHsva({ ...hsva, v: clamp(n, 0, 100) }) },
                ] as const
              ).map((ch) => (
                <label key={ch.k} className="flex flex-col gap-0.5">
                  <span className="text-[10px] text-[#8F8F9D] font-mono">{ch.k}</span>
                  <input
                    type="number"
                    min={0}
                    max={ch.max}
                    value={ch.v}
                    onChange={(e) => ch.set(Number(e.target.value) || 0)}
                    className="w-full h-6 px-1 rounded-[3px] bg-[#121216] border border-[#2E2E36] text-[11px] font-mono tabular-nums text-[#E8E8EE] focus:outline-none focus:border-[#219699]"
                  />
                </label>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Synchronized Editable & Copyable Format Inputs */}
      <div className="px-1.5 pt-1 pb-2 space-y-1.5">
        {/* Row 1: #RRGGBB */}
        <div className="flex items-center gap-1.5">
          <input
            type="text"
            aria-label="RGB Hex Code"
            value={hexDisplay}
            onFocus={() => {
              setHexDraft(rgbHex);
              setEditingField('hex');
            }}
            onChange={(e) => {
              setHexDraft(e.target.value);
              if (/^#?[0-9a-fA-F]{6}$/.test(e.target.value.trim())) {
                commitTextColor(e.target.value, true);
              }
            }}
            onBlur={() => {
              commitTextColor(hexDraft, true);
              setEditingField(null);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                commitTextColor(hexDraft, true);
                e.currentTarget.blur();
              }
            }}
            className="flex-1 min-w-0 h-[28px] px-2 rounded-[3px] bg-[#1D1D21] border border-[#2F2F36] focus:border-[#219699] focus:outline-none text-[12px] font-mono tabular-nums text-[#EAEAEF]"
          />
          <button
            type="button"
            onClick={() => copyValue('hex', rgbHex)}
            title="Copy RGB Hex"
            className="w-7 h-[28px] shrink-0 rounded-[3px] bg-[#1D1D21] hover:bg-[#2A2A31] border border-[#2F2F36] text-[#C8C8D2] flex items-center justify-center transition-colors cursor-pointer"
          >
            {copiedField === 'hex' ? (
              <Check className="w-3.5 h-3.5 text-[#3DD68C]" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
          </button>
        </div>

        {/* Row 2: #AARRGGBB */}
        <div className="flex items-center gap-1.5">
          <input
            type="text"
            aria-label="ARGB Hex Code"
            value={argbDisplay}
            onFocus={() => {
              setArgbDraft(argbHex);
              setEditingField('argb');
            }}
            onChange={(e) => {
              setArgbDraft(e.target.value);
              if (/^#?[0-9a-fA-F]{8}$/.test(e.target.value.trim())) {
                commitTextColor(e.target.value, false);
              }
            }}
            onBlur={() => {
              commitTextColor(argbDraft, false);
              setEditingField(null);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                commitTextColor(argbDraft, false);
                e.currentTarget.blur();
              }
            }}
            className="flex-1 min-w-0 h-[28px] px-2 rounded-[3px] bg-[#1D1D21] border border-[#2F2F36] focus:border-[#219699] focus:outline-none text-[12px] font-mono tabular-nums text-[#EAEAEF]"
          />
          <button
            type="button"
            onClick={() => copyValue('argb', argbHex)}
            title="Copy ARGB Hex"
            className="w-7 h-[28px] shrink-0 rounded-[3px] bg-[#1D1D21] hover:bg-[#2A2A31] border border-[#2F2F36] text-[#C8C8D2] flex items-center justify-center transition-colors cursor-pointer"
          >
            {copiedField === 'argb' ? (
              <Check className="w-3.5 h-3.5 text-[#3DD68C]" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
          </button>
        </div>

        {/* Row 3: rgb(R G B / A) */}
        <div className="flex items-center gap-1.5">
          <input
            type="text"
            aria-label="RGB Space Alpha Format"
            value={rgbDisplay}
            onFocus={() => {
              setRgbDraft(spaceRgb);
              setEditingField('rgb');
            }}
            onChange={(e) => setRgbDraft(e.target.value)}
            onBlur={() => {
              commitTextColor(rgbDraft, false);
              setEditingField(null);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                commitTextColor(rgbDraft, false);
                e.currentTarget.blur();
              }
            }}
            className="flex-1 min-w-0 h-[28px] px-2 rounded-[3px] bg-[#1D1D21] border border-[#2F2F36] focus:border-[#219699] focus:outline-none text-[12px] font-mono tabular-nums text-[#EAEAEF]"
          />
          <button
            type="button"
            onClick={() => copyValue('rgb', spaceRgb)}
            title="Copy RGB(A) String"
            className="w-7 h-[28px] shrink-0 rounded-[3px] bg-[#1D1D21] hover:bg-[#2A2A31] border border-[#2F2F36] text-[#C8C8D2] flex items-center justify-center transition-colors cursor-pointer"
          >
            {copiedField === 'rgb' ? (
              <Check className="w-3.5 h-3.5 text-[#3DD68C]" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
          </button>
        </div>

        {/* Row 4: Multi-format scrollable box matching screenshot */}
        <div className="flex items-start gap-1.5">
          <textarea
            readOnly
            aria-label="Multi-Format Color Readouts"
            value={snippetText}
            rows={3}
            className="flex-1 min-w-0 h-[74px] px-2 py-1.5 rounded-[3px] bg-[#1D1D21] border border-[#2F2F36] text-[12px] font-mono tabular-nums text-[#EAEAEF] resize-none focus:outline-none focus:border-[#219699] leading-[1.5]"
          />
          <button
            type="button"
            onClick={() => copyValue('snippet', snippetText)}
            title="Copy All Formats"
            className="w-7 h-[28px] shrink-0 rounded-[3px] bg-[#1D1D21] hover:bg-[#2A2A31] border border-[#2F2F36] text-[#C8C8D2] flex items-center justify-center transition-colors cursor-pointer"
          >
            {copiedField === 'snippet' ? (
              <Check className="w-3.5 h-3.5 text-[#3DD68C]" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
          </button>
        </div>
      </div>

      {/* Bottom Teal Accent Rule matching screenshot */}
      <div className="mt-auto px-2 pb-2 pt-2">
        <div className="h-[1px] w-full bg-[#1C6E70]" />
      </div>
    </aside>
  );
}
