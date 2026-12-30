import { useState } from 'react';
import {
  AlertTriangle,
  Check,
  Crop,
  Eye,
  EyeOff,
  RefreshCw,
  ScanLine,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { CATEGORY_META, REDACTION_COLORS } from '../constants/config';

export function DetectionPanel({
  scanState,
  detections,
  manualRegions,
  hoveredId,
  onHoverChange,
  onToggleDetection,
  onSetSelected,
  onRemoveRegion,
  onEnterDrawMode,
  onRetryScan,
  onCancelScan,
  redactionColor,
  opacity,
  onChangeOpacity,
  strength,
  onChangeStrength,
  onRestoreBox,
  onChangeRedactionColor,
  onApplySelected,
  onApplyAll,
  isExporting,
}) {
  const [revealedIds, setRevealedIds] = useState({});

  const [filter, setFilter] = useState('all');
  const categories = [...new Set(detections.map((d) => d.category))];
  const active = categories.includes(filter) ? filter : 'all';
  const shown = detections.filter((d) => active === 'all' || d.category === active);
  const shownIds = shown.map((d) => d.id);
  const selectedAutoCount = detections.filter((d) => d.selected).length;
  const totalSelectedCount = selectedAutoCount + manualRegions.length;
  const totalAllCount = detections.length + manualRegions.length;
  const isScanning = scanState.status === 'scanning';

  const toggleReveal = (id, event) => {
    event.stopPropagation();
    setRevealedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <aside className="flex w-full flex-col rounded-2xl border border-zinc-200/90 bg-white lg:w-[380px] lg:shrink-0 xl:w-[410px]">
      <div className="border-b border-zinc-200/80 px-4 py-3.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-semibold text-zinc-950">Detected Items</h2>
            <span className="inline-flex min-w-[22px] items-center justify-center rounded-full bg-zinc-100 px-2 py-0.5 font-mono text-xs font-medium text-zinc-700">
              {detections.length}
            </span>
          </div>

          {detections.length > 0 && !isScanning && (
            <div className="flex items-center gap-2 text-xs">
              <button
                type="button"
                onClick={() => onSetSelected(shownIds, true)}
                className="font-medium text-brand-700 hover:text-brand-800"
              >
                {active === 'all' ? 'Select all' : 'Select shown'}
              </button>
              <span className="text-zinc-300">|</span>
              <button
                type="button"
                onClick={() => onSetSelected(shownIds, false)}
                className="font-medium text-zinc-500 hover:text-zinc-800"
              >
                Deselect
              </button>
            </div>
          )}
        </div>

        <p className="mt-1 text-xs text-zinc-500">
          {isScanning
            ? 'Scanning visible text locally in your browser...'
            : `${selectedAutoCount} of ${detections.length} automatic selected${
                manualRegions.length > 0 ? ` · ${manualRegions.length} manual` : ''
              }`}
        </p>
      </div>

      <div className="flex-1 divide-y divide-zinc-100 overflow-y-auto px-4 py-3 lg:max-h-[460px]">
        {isScanning && (
          <div className="py-6 text-center">
            <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
              <ScanLine className="h-5 w-5 animate-pulse" />
            </div>
            <p className="mt-3 text-sm font-medium text-zinc-900">
              {scanState.statusText || 'Running local OCR...'}
            </p>
            <div className="mx-auto mt-2.5 h-1.5 max-w-[240px] overflow-hidden rounded-full bg-zinc-100">
              <div
                className="h-full rounded-full bg-brand-600 transition-all duration-200"
                style={{ width: `${Math.max(5, scanState.progress)}%` }}
              />
            </div>
            <p className="mt-2 font-mono text-xs text-zinc-500">{scanState.progress}%</p>
            <button
              type="button"
              onClick={onCancelScan}
              className="mt-3 inline-flex items-center rounded-lg border border-zinc-200 px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
            >
              Cancel scan
            </button>
          </div>
        )}

        {!isScanning && scanState.status === 'error' && (
          <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-3.5">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-rose-900">OCR scan failed</p>
                <p className="mt-1 text-xs leading-relaxed text-rose-800">
                  {scanState.error || 'Unable to scan text from this image.'} You can still redact
                  any area manually.
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={onRetryScan}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-900 shadow-sm ring-1 ring-zinc-200 hover:bg-zinc-50"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    <span>Retry scan</span>
                  </button>
                  <button
                    type="button"
                    onClick={onEnterDrawMode}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-950 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-zinc-800"
                  >
                    <Crop className="h-3.5 w-3.5" />
                    <span>Manual redact</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {!isScanning && scanState.status === 'cancelled' && (
          <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-4 text-center">
            <p className="text-xs font-medium text-zinc-800">Scan cancelled.</p>
            <p className="mt-1 text-xs text-zinc-500">
              You can restart automatic scanning or draw manual redaction areas.
            </p>
            <div className="mt-3 flex justify-center gap-2">
              <button
                type="button"
                onClick={onRetryScan}
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-800 hover:bg-zinc-100"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>Scan again</span>
              </button>
              <button
                type="button"
                onClick={onEnterDrawMode}
                className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-950 px-3 py-1.5 text-xs font-medium text-white hover:bg-zinc-800"
              >
                <Crop className="h-3.5 w-3.5" />
                <span>Manual redact</span>
              </button>
            </div>
          </div>
        )}

        {!isScanning && scanState.status === 'done' && detections.length === 0 && (
          <div className="py-5 text-center">
            <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-zinc-100 text-zinc-600">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <p className="mt-2.5 text-sm font-medium text-zinc-900">
              No supported patterns detected
            </p>
            <p className="mt-1 text-xs leading-relaxed text-zinc-500">
              {scanState.wordCount > 0
                ? `Scanned ${scanState.wordCount} text items with no matching sensitive patterns. Review the image carefully and mark anything missed.`
                : 'No readable text was extracted from this image. Use the manual tool to redact sensitive regions.'}
            </p>
            <button
              type="button"
              onClick={onEnterDrawMode}
              className="mt-3.5 inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-800 hover:bg-zinc-50"
            >
              <Crop className="h-3.5 w-3.5" />
              <span>Draw manual redaction</span>
            </button>
          </div>
        )}

        {!isScanning && detections.length > 0 && (
          <ul className="space-y-2 pb-2">
            {categories.length > 1 && (
              <li className="flex flex-wrap gap-1.5" aria-label="Filter by category">
                {['all', ...categories].map((c) => (
                  <button key={c} type="button" aria-pressed={active === c} onClick={() => setFilter(c)}
                    className={`rounded-full border px-3 py-1 text-xs font-medium ${active === c ? 'border-zinc-950 bg-zinc-950 text-white' : 'border-zinc-200 text-zinc-600'}`}>
                    {c === 'all' ? 'All' : CATEGORY_META[c]?.label || c}
                  </button>
                ))}
              </li>
            )}
            {shown.map((item) => {
              const meta = CATEGORY_META[item.category] || {
                label: item.categoryLabel,
                badgeClass: 'bg-zinc-100 text-zinc-700 border-zinc-200',
              };
              const isRevealed = Boolean(revealedIds[item.id]);
              const isHovered = hoveredId === item.id;

              return (
                <li
                  key={item.id}
                  onMouseEnter={() => onHoverChange(item.id)}
                  onMouseLeave={() => onHoverChange(null)}
                >
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => onToggleDetection(item.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onToggleDetection(item.id);
                      }
                    }}
                    className={`flex cursor-pointer items-start gap-2.5 rounded-xl border p-2.5 transition-colors ${
                      item.selected
                        ? isHovered
                          ? 'border-brand-500 bg-brand-50/50'
                          : 'border-zinc-200 bg-zinc-50/70 hover:border-zinc-300'
                        : isHovered
                          ? 'border-amber-400 bg-amber-50/40'
                          : 'border-zinc-200/70 bg-white hover:border-zinc-300'
                    }`}
                  >
                    <span
                      className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors ${
                        item.selected
                          ? 'border-zinc-950 bg-zinc-950 text-white'
                          : 'border-zinc-300 bg-white text-transparent'
                      }`}
                    >
                      <Check className="h-3 w-3" />
                    </span>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`inline-flex items-center rounded-md border px-1.5 py-0.5 text-[11px] font-medium ${meta.badgeClass}`}
                        >
                          {meta.label}
                        </span>
                        {item.originalBox && <button type="button" onClick={(e) => { e.stopPropagation(); onRestoreBox(item.id); }} className="text-xs text-brand-700 underline">Reset position</button>}
                        <span className="ml-auto flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          onClick={(e) => toggleReveal(item.id, e)}
                          aria-label={isRevealed ? 'Mask value' : 'Reveal detected text'}
                          className="flex h-8 w-8 items-center justify-center rounded-md text-zinc-500 hover:bg-zinc-200/70 hover:text-zinc-700"
                        >
                          {isRevealed ? (
                            <EyeOff className="h-4 w-4" />
                          ) : (
                            <Eye className="h-4 w-4" />
                          )}
                        </button>
                        <button type="button" aria-label={`Remove ${item.categoryLabel} detection`} onClick={(e) => { e.stopPropagation(); onRemoveRegion(item.id); }} className="flex h-8 w-8 items-center justify-center rounded-md text-zinc-500 hover:bg-rose-50 hover:text-rose-600">
                          <Trash2 className="h-4 w-4" />
                        </button>
                        </span>
                      </div>

                      <p className="mt-1 break-all font-mono text-xs font-medium text-zinc-900">
                        {isRevealed ? item.rawValue : item.maskedValue}
                      </p>
                      <p className="mt-0.5 text-[11px] leading-snug text-zinc-500">{item.reason}</p>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        {manualRegions.length > 0 && (
          <div className="pt-3">
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                Manual areas ({manualRegions.length})
              </h3>
            </div>
            <ul className="space-y-1.5">
              {manualRegions.map((region, index) => {
                const isHovered = hoveredId === region.id;
                return (
                  <li
                    key={region.id}
                    onMouseEnter={() => onHoverChange(region.id)}
                    onMouseLeave={() => onHoverChange(null)}
                    className={`flex items-center justify-between rounded-lg border px-2.5 py-2 text-xs transition-colors ${
                      isHovered
                        ? 'border-sky-400 bg-sky-50/50'
                        : 'border-zinc-200/80 bg-zinc-50/50'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span className="h-2 w-2 rounded-full bg-sky-500" />
                      <span className="font-medium text-zinc-800">Manual area #{index + 1}</span>
                      <span className="font-mono text-[11px] text-zinc-500">
                        {Math.round(region.box.width)}×{Math.round(region.box.height)}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onRemoveRegion(region.id)}
                      aria-label={`Remove manual area ${index + 1}`}
                      className="flex h-8 w-8 items-center justify-center rounded-md text-zinc-500 hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>

      <div className="border-t border-zinc-200/80 bg-zinc-50/70 p-4 rounded-b-2xl">
        <div className="mb-3 flex items-center justify-between">
          <span className="text-xs font-medium text-zinc-600">Style</span>
          <div role="group" aria-label="Redaction style" className="flex gap-1">
            {REDACTION_COLORS.map((color) => (
              <button key={color.id} type="button" title={color.label} aria-pressed={redactionColor === color.hex}
                onClick={() => onChangeRedactionColor(color.hex)}
                className={`rounded-lg border px-2.5 py-1 text-xs font-medium ${redactionColor === color.hex ? 'border-brand-600 bg-brand-50 text-brand-800' : 'border-zinc-200 bg-white text-zinc-600'}`}>
                {color.short}
              </button>
            ))}
            <input type="color" aria-label="Custom redaction colour" title="Custom colour" value={redactionColor.startsWith('#') ? redactionColor : '#000000'}
              onChange={(e) => onChangeRedactionColor(e.target.value)} className="h-8 w-9 cursor-pointer rounded-lg border border-zinc-200 bg-white p-0.5" />
          </div>
        </div>
        <label className="mb-2 flex items-center gap-2 text-xs font-medium text-zinc-600">
          Opacity
          <input type="range" min="20" max="100" step="5" value={opacity * 100} onChange={(e) => onChangeOpacity(e.target.value / 100)} className="min-w-0 flex-1 accent-brand-600" />
          {Math.round(opacity * 100)}%
        </label>
        {redactionColor === 'blur' && (
          <label className="mb-3 flex items-center gap-2 text-xs font-medium text-zinc-600">
            Blur strength
            <input type="range" min="30" max="100" step="5" value={strength} onChange={(e) => onChangeStrength(Number(e.target.value))} className="min-w-0 flex-1 accent-brand-600" />
          </label>
        )}
        <p className="mb-3 text-xs text-zinc-600">A solid colour at 100% opacity is the safest choice. Scanning can miss details or flag harmless text, so inspect the whole image.</p>
        {(opacity < 1 || redactionColor === 'blur') && (
          <p role="alert" className="mb-3 rounded-lg bg-amber-50 p-2 text-xs text-amber-900">Blur or reduced opacity is not secure: hidden text may be readable or reconstructed. For passwords, keys and ID numbers, use a solid colour at 100%.</p>
        )}

        <div className="flex flex-col gap-2">
          <button
            type="button"
            disabled={isScanning || isExporting || totalSelectedCount === 0}
            onClick={onApplySelected}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-zinc-950 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-zinc-800 disabled:cursor-not-allowed disabled:bg-zinc-300 disabled:text-zinc-500"
          >
            <span>
              {isExporting
                ? 'Applying redactions...'
                : totalSelectedCount > 0
                  ? `Redact Selected (${totalSelectedCount})`
                  : 'Select or draw an area to redact'}
            </span>
          </button>

          {detections.length > 0 && (
            <button
              type="button"
              disabled={isScanning || isExporting}
              onClick={onApplyAll}
              className="inline-flex w-full items-center justify-center rounded-xl border border-zinc-200 bg-white px-4 py-2 text-xs font-medium text-zinc-800 transition-colors hover:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Redact All ({totalAllCount})
            </button>
          )}
        </div>
      </div>
    </aside>
  );
}
