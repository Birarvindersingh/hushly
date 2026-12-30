import { useEffect, useState } from 'react';
import {
  Crop,
  Eye,
  EyeOff,
  Info,
  MousePointer,
  RefreshCw,
  RotateCcw,
  Undo2,
} from 'lucide-react';
import { DetectionPanel } from './DetectionPanel';
import { RedactionCanvas } from './RedactionCanvas';
import { formatBytes } from '../services/imageProcessor';

export function WorkspaceView({
  imageAsset,
  scanState,
  detections,
  manualRegions,
  redactionColor,
  opacity,
  onChangeOpacity,
  strength,
  onChangeStrength,
  onRestoreBox,
  onChangeRedactionColor,
  onToggleDetection,
  onSetSelected,
  onUpdateManualRegion,
  onAddManualRegion,
  onRemoveRegion,
  onUndo,
  onRedo,
  canUndo,
  canRedo,
  onRescan,
  onCancelScan,
  onReset,
  onApplySelected,
  onApplyAll,
  isExporting,
  exportError,
}) {
  const [mode, setMode] = useState('review');
  const [previewMask, setPreviewMask] = useState(true);
  const [hoveredId, setHoveredId] = useState(null);

  useEffect(() => {
    const handleKeyDown = (event) => {
      const key = event.key.toLowerCase();
      if ((event.metaKey || event.ctrlKey) && (key === 'z' || key === 'y')) {
        event.preventDefault();
        if (key === 'y' || event.shiftKey) onRedo();
        else onUndo();
      } else if (key === 'escape') setMode('review');
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onUndo, onRedo]);

  const isScanning = scanState.status === 'scanning';

  return (
    <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-4 px-4 py-4 sm:px-6 sm:py-5">
      <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-zinc-200/80 bg-white px-3 py-2.5 sm:px-4">
        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Interaction mode"
            className="inline-flex rounded-xl border border-zinc-200 bg-zinc-100/80 p-0.5"
          >
            <button
              type="button"
              onClick={() => setMode('review')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                mode === 'review'
                  ? 'bg-white text-zinc-950 shadow-sm'
                  : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              <MousePointer className="h-3.5 w-3.5" />
              <span>Select</span>
            </button>
            <button
              type="button"
              onClick={() => setMode('draw')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                mode === 'draw'
                  ? 'bg-zinc-950 text-white shadow-sm'
                  : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              <Crop className="h-3.5 w-3.5" />
              <span>Manual Redact</span>
            </button>
          </div>

          <button
            type="button"
            aria-label="Undo"
            disabled={!canUndo}
            onClick={onUndo}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Undo2 className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Undo</span>
          </button>
          <button type="button" disabled={!canRedo} onClick={onRedo} className="rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-700 disabled:opacity-40">
            Redo
          </button>

          <button
            type="button"
            onClick={() => setPreviewMask((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
          >
            {previewMask ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
            <span>{previewMask ? 'Inspect text' : 'Solid preview'}</span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          <span className="hidden font-mono text-xs text-zinc-500 md:inline">
            {imageAsset.width}×{imageAsset.height} · {formatBytes(imageAsset.fileSize)}
          </span>
          <button
            type="button"
            disabled={isScanning}
            onClick={onRescan}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50 disabled:opacity-40"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isScanning ? 'animate-spin' : ''}`} />
            <span>Scan again</span>
          </button>
          <button
            type="button"
            aria-label="Clear"
            onClick={onReset}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Clear</span>
          </button>
        </div>
      </div>

      {mode === 'draw' && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-brand-200 bg-brand-50/70 px-3.5 py-2 text-xs text-brand-900">
          <div className="flex items-center gap-2">
            <Info className="h-4 w-4 shrink-0 text-brand-700" />
            <span>
              Drag across the image to draw a redaction box. Works with mouse or touch.
            </span>
          </div>
          <button
            type="button"
            onClick={() => setMode('review')}
            className="shrink-0 rounded-lg bg-brand-700 px-2.5 py-1 font-medium text-white hover:bg-brand-800"
          >
            Done
          </button>
        </div>
      )}

      {exportError && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs text-rose-800"
        >
          {exportError}
        </div>
      )}

      <div className="flex flex-1 flex-col gap-4 lg:flex-row lg:items-start">
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <RedactionCanvas
            imageAsset={imageAsset}
            detections={detections}
            manualRegions={manualRegions}
            mode={mode}
            previewMask={previewMask}
            redactionColor={redactionColor}
            opacity={opacity}
            strength={strength}
            hoveredId={hoveredId}
            onHoverChange={setHoveredId}
            onToggleDetection={onToggleDetection}
            onAddManualRegion={onAddManualRegion}
            onRemoveRegion={onRemoveRegion}
            onUpdateManualRegion={onUpdateManualRegion}
            scanState={scanState}
            onCancelScan={onCancelScan}
          />

          <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-[13px] text-zinc-600">
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-zinc-950 ring-1 ring-brand-500" />
                Selected for redaction
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm border border-dashed border-amber-600 bg-amber-500/20" />
                Detected, kept visible
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-zinc-950 ring-1 ring-sky-500" />
                Manual area
              </span>
            </div>
            <span className="truncate font-mono text-zinc-500">{imageAsset.fileName}</span>
          </div>
        </div>

        <DetectionPanel
          scanState={scanState}
          detections={detections}
          manualRegions={manualRegions}
          hoveredId={hoveredId}
          onHoverChange={setHoveredId}
          onToggleDetection={onToggleDetection}
          onSetSelected={onSetSelected}
          onRemoveRegion={onRemoveRegion}
          onEnterDrawMode={() => setMode('draw')}
          onRetryScan={onRescan}
          onCancelScan={onCancelScan}
          redactionColor={redactionColor}
          onChangeRedactionColor={onChangeRedactionColor}
          opacity={opacity}
          onChangeOpacity={onChangeOpacity}
          strength={strength}
          onChangeStrength={onChangeStrength}
          onRestoreBox={onRestoreBox}
          onApplySelected={onApplySelected}
          onApplyAll={onApplyAll}
          isExporting={isExporting}
        />
      </div>
    </main>
  );
}
