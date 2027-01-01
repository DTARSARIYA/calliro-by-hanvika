import { useEffect, useMemo, useState } from 'react';
import { CreditCard, Minus, Plus, RotateCcw, Ruler, X } from 'lucide-react';

export interface IndianRingSizeRow {
  size: string;
  diaMm: number;
  circMm: number;
}

export const INDIAN_RING_SIZES: readonly IndianRingSizeRow[] = [
  { size: '05', diaMm: 14.3, circMm: 44.8 },
  { size: '06', diaMm: 14.6, circMm: 45.9 },
  { size: '08', diaMm: 15.3, circMm: 48.0 },
  { size: '10', diaMm: 15.9, circMm: 50.0 },
  { size: '12', diaMm: 16.5, circMm: 51.9 },
  { size: '14', diaMm: 17.2, circMm: 54.0 },
  { size: '16', diaMm: 17.8, circMm: 55.9 },
  { size: '18', diaMm: 18.5, circMm: 58.1 },
];

const CARD_WIDTH_MM = 85.6;
const DEFAULT_PX_PER_MM = 3.78;
const MIN_PX_PER_MM = 2.6;
const MAX_PX_PER_MM = 5.4;
const CALIBRATION_STORAGE_KEY = 'calliro_ring_sizer_px_per_mm';

function loadStoredCalibration(): number {
  if (typeof window === 'undefined') return DEFAULT_PX_PER_MM;
  try {
    const raw = window.localStorage.getItem(CALIBRATION_STORAGE_KEY);
    const parsed = raw ? Number(raw) : NaN;
    if (Number.isFinite(parsed) && parsed >= MIN_PX_PER_MM && parsed <= MAX_PX_PER_MM) {
      return parsed;
    }
  } catch {
    // ignore storage failures
  }
  return DEFAULT_PX_PER_MM;
}

function findClosestByDiameter(diaMm: number): IndianRingSizeRow {
  return INDIAN_RING_SIZES.reduce((best, cur) =>
    Math.abs(cur.diaMm - diaMm) < Math.abs(best.diaMm - diaMm) ? cur : best
  );
}

export function IndianRingSizeGuideModal({
  open,
  onClose,
  initialSize = '10',
  onSelectSize,
}: {
  open: boolean;
  onClose: () => void;
  initialSize?: string;
  onSelectSize?: (size: string) => void;
}) {
  const [pxPerMm, setPxPerMm] = useState<number>(loadStoredCalibration);
  const [showCalibrator, setShowCalibrator] = useState(false);

  const initialRow =
    INDIAN_RING_SIZES.find((r) => r.size === initialSize) || INDIAN_RING_SIZES[3];
  const [diameterInput, setDiameterInput] = useState<number>(initialRow.diaMm);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(CALIBRATION_STORAGE_KEY, pxPerMm.toFixed(3));
    } catch {
      // ignore storage failures
    }
  }, [pxPerMm]);

  const activeRow = useMemo(() => findClosestByDiameter(diameterInput), [diameterInput]);

  if (!open) return null;

  const ringPx = Math.round(diameterInput * pxPerMm);
  const cardWidthPx = Math.round(CARD_WIDTH_MM * pxPerMm);

  function selectRow(row: IndianRingSizeRow) {
    setDiameterInput(row.diaMm);
  }

  function stepCalibration(delta: number) {
    setPxPerMm((prev) =>
      Math.max(MIN_PX_PER_MM, Math.min(MAX_PX_PER_MM, Number((prev + delta).toFixed(2))))
    );
  }

  function stepSize(delta: number) {
    const idx = INDIAN_RING_SIZES.findIndex((r) => r.size === activeRow.size);
    const nextIdx = Math.max(0, Math.min(INDIAN_RING_SIZES.length - 1, idx + delta));
    selectRow(INDIAN_RING_SIZES[nextIdx]);
  }

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center bg-black/45 p-0 backdrop-blur-[1px] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Indian Ring Size Guide"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="no-scrollbar flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-2xl border border-[color:var(--color-hairline)] bg-white shadow-2xl sm:max-h-[90vh] sm:rounded-xl"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[color:var(--color-hairline)] px-5 py-4 sm:px-7 sm:py-5">
          <div className="min-w-0">
            <h3 className="font-display text-2xl font-normal leading-snug text-[var(--color-primary)] sm:text-[28px]">
              Indian Ring Size Guide
            </h3>
            <p className="mt-1 font-sans text-[12.5px] leading-relaxed text-[var(--color-primary)]/72">
              Use the virtual ring sizer below or match measurements against the Indian size chart.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Indian Ring Size Guide"
            className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-[var(--color-primary)]/70 transition-colors hover:bg-slate-100 hover:text-[var(--color-primary)]"
          >
            <X className="h-5 w-5 stroke-[1.6]" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="no-scrollbar flex-1 space-y-5 overflow-y-auto px-5 py-5 sm:px-7">
          {/* Virtual Ring Sizer Stage (Visual Ring Match Only) */}
          <div className="rounded-xl border border-[color:var(--color-hairline)] bg-white p-4 sm:p-5">
            <div className="space-y-4">
              <div className="relative flex h-44 items-center justify-center overflow-hidden rounded-xl border border-dashed border-[color:var(--color-hairline)] bg-slate-50/60">
                {/* Subtle crosshair */}
                <div className="pointer-events-none absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-[var(--color-primary)]/10" aria-hidden="true" />
                <div className="pointer-events-none absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-[var(--color-primary)]/10" aria-hidden="true" />

                {/* Calibrated Ring Outline */}
                <div
                  style={{
                    width: `${ringPx}px`,
                    height: `${ringPx}px`,
                  }}
                  className="relative flex items-center justify-center rounded-full border-2 border-[var(--color-primary)] bg-white/75 shadow-sm transition-all duration-150 motion-reduce:transition-none"
                >
                  <span className="tabular-nums font-display text-sm font-normal text-[var(--color-primary)]">
                    {activeRow.size}
                  </span>
                </div>
              </div>

              {/* Size Slider + -/+ buttons */}
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => stepSize(-1)}
                  aria-label="Smaller ring size"
                  className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[color:var(--color-hairline)] text-[var(--color-primary)] hover:border-[var(--color-primary)]"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <input
                  type="range"
                  min={14.3}
                  max={18.5}
                  step={0.1}
                  value={diameterInput}
                  onChange={(e) => setDiameterInput(Number(e.target.value))}
                  aria-label="Adjust virtual ring diameter"
                  className="h-1.5 w-full cursor-pointer accent-[var(--color-primary)]"
                />
                <button
                  type="button"
                  onClick={() => stepSize(1)}
                  aria-label="Larger ring size"
                  className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[color:var(--color-hairline)] text-[var(--color-primary)] hover:border-[var(--color-primary)]"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Live Matched Readout (Visual Size Only) */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[color:var(--color-hairline)] pt-3.5 text-[12.5px]">
              <div>
                <span className="text-[10.5px] uppercase tracking-[0.12em] text-[var(--color-primary)]/55">
                  Closest IND
                </span>
                <p className="tabular-nums font-display text-lg leading-tight text-[var(--color-primary)]">
                  Size {activeRow.size}
                </p>
              </div>

              {onSelectSize && (
                <button
                  type="button"
                  onClick={() => {
                    onSelectSize(activeRow.size);
                    onClose();
                  }}
                  className="cursor-pointer rounded-full bg-[var(--color-primary)] px-4 py-2 font-sans text-[11.5px] font-medium uppercase tracking-[0.12em] text-white transition-opacity hover:opacity-90"
                >
                  Select Size {activeRow.size}
                </button>
              )}
            </div>

            {/* Collapsible Card Calibration Bar (85.60 mm) */}
            <div className="mt-3.5 border-t border-[color:var(--color-hairline)] pt-3">
              <button
                type="button"
                onClick={() => setShowCalibrator((prev) => !prev)}
                className="inline-flex cursor-pointer items-center gap-1.5 font-sans text-[11.5px] font-medium text-[var(--color-primary)]/80 hover:text-[var(--color-primary)]"
              >
                <CreditCard className="h-3.5 w-3.5" />
                <span>{showCalibrator ? 'Hide Screen Calibration' : 'Calibrate Screen with a Card (85.6 mm)'}</span>
              </button>

              {showCalibrator && (
                <div className="mt-3 space-y-3 rounded-lg bg-slate-50/80 p-3">
                  <p className="font-sans text-[11.5px] leading-relaxed text-[var(--color-primary)]/75">
                    Hold a standard credit/debit card (85.60 mm wide) against your screen and adjust until the bar matches its width. Saved automatically on this device.
                  </p>
                  <div className="overflow-x-auto pb-1">
                    <div
                      style={{ width: `${cardWidthPx}px`, maxWidth: '100%' }}
                      className="flex h-10 items-center justify-between rounded-md border border-[var(--color-primary)]/40 bg-white px-2.5 text-[10.5px] font-medium text-[var(--color-primary)]"
                    >
                      <Ruler className="h-3.5 w-3.5 shrink-0 opacity-60" />
                      <span className="tabular-nums truncate">85.60 mm card width</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => stepCalibration(-0.1)}
                      aria-label="Decrease calibration scale"
                      className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[color:var(--color-hairline)] bg-white text-[var(--color-primary)]"
                    >
                      <Minus className="h-3 w-3" />
                    </button>
                    <input
                      type="range"
                      min={MIN_PX_PER_MM}
                      max={MAX_PX_PER_MM}
                      step={0.05}
                      value={pxPerMm}
                      onChange={(e) => setPxPerMm(Number(e.target.value))}
                      aria-label="Screen calibration scale"
                      className="h-1.5 flex-1 cursor-pointer accent-[var(--color-primary)]"
                    />
                    <button
                      type="button"
                      onClick={() => stepCalibration(0.1)}
                      aria-label="Increase calibration scale"
                      className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[color:var(--color-hairline)] bg-white text-[var(--color-primary)]"
                    >
                      <Plus className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setPxPerMm(DEFAULT_PX_PER_MM)}
                      title="Reset calibration"
                      aria-label="Reset screen calibration"
                      className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-full border border-[color:var(--color-hairline)] bg-white px-2.5 text-[10.5px] font-medium text-[var(--color-primary)]"
                    >
                      <RotateCcw className="h-3 w-3" /> Reset
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Preserved Indian Ring Size Chart Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left font-sans text-[13px]">
              <thead>
                <tr className="border-b border-[color:var(--color-hairline)] text-[12px] font-medium text-[var(--color-primary)]/70">
                  <th className="py-2.5 pr-4">IND Size</th>
                  <th className="py-2.5 pr-4">Diameter</th>
                  <th className="py-2.5">Circumference</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[color:var(--color-hairline)] text-[var(--color-primary)]">
                {INDIAN_RING_SIZES.map((row) => {
                  const isActive = row.size === activeRow.size;
                  return (
                    <tr
                      key={row.size}
                      onClick={() => selectRow(row)}
                      className={`cursor-pointer transition-colors ${
                        isActive ? 'bg-[var(--color-primary)]/[0.07]' : 'hover:bg-slate-50'
                      }`}
                    >
                      <td className="tabular-nums py-2.5 pr-4 font-semibold">
                        {row.size}
                        {isActive && (
                          <span className="ml-2 inline-block rounded-full bg-[var(--color-primary)] px-2 py-0.5 text-[9.5px] font-medium uppercase tracking-wider text-white">
                            Match
                          </span>
                        )}
                      </td>
                      <td className="tabular-nums py-2.5 pr-4 text-[var(--color-primary)]/85">
                        {row.diaMm.toFixed(1)} mm
                      </td>
                      <td className="tabular-nums py-2.5 text-[var(--color-primary)]/85">
                        {row.circMm.toFixed(1)} mm
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
