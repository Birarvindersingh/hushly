import { paint } from '../services/paint';
import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { MIN_MANUAL_BOX_PX } from '../constants/config';

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function toPercentRect(box, imgWidth, imgHeight) {
  return {
    left: `${(box.x / imgWidth) * 100}%`,
    top: `${(box.y / imgHeight) * 100}%`,
    width: `${(box.width / imgWidth) * 100}%`,
    height: `${(box.height / imgHeight) * 100}%`,
  };
}

export function RedactionCanvas({
  imageAsset,
  detections,
  manualRegions,
  mode,
  previewMask,
  redactionColor,
  opacity,
  strength,
  hoveredId,
  onHoverChange,
  onToggleDetection,
  onAddManualRegion,
  onRemoveRegion,
  scanState,
  onCancelScan,
  onUpdateManualRegion,
}) {
  const [edit, setEdit] = useState(null);
  const [activeId, setActiveId] = useState(null);
  const [zoom, setZoom] = useState(1);
  const [fit, setFit] = useState(0);
  const viewRef = useRef(null);
  const panRef = useRef(null);
  const movedRef = useRef(false);
  const wasActiveRef = useRef(false);

  useEffect(() => {
    const view = viewRef.current;
    // offset sizes ignore scrollbars, so zooming never changes the fitted size.
    const measure = () => setFit(Math.min(view.offsetWidth - 16, ((view.offsetHeight - 72) * imageAsset.width) / imageAsset.height, imageAsset.width));
    const observer = new ResizeObserver(measure);
    observer.observe(view);
    setZoom(1);
    return () => observer.disconnect();
  }, [imageAsset]);

  // Mouse users drag empty space to pan; touch screens scroll natively.
  const startPan = (e) => {
    if (mode === 'draw' || e.pointerType !== 'mouse' || e.target !== e.currentTarget) return;
    const v = viewRef.current;
    panRef.current = { x: e.clientX + v.scrollLeft, y: e.clientY + v.scrollTop };
    setActiveId(null);
  };
  const pan = (e) => {
    if (!panRef.current || !e.buttons) return;
    viewRef.current.scrollLeft = panRef.current.x - e.clientX;
    viewRef.current.scrollTop = panRef.current.y - e.clientY;
  };
  // corner is null when moving; otherwise [right?, bottom?] of the handle being dragged.
  const startEdit = (event, region, corner) => {
    if (!event.isPrimary) return;
    movedRef.current = false;
    if (!corner && event.pointerType === 'touch' && activeId !== region.id) return;
    event.preventDefault();
    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);
    const from = getImageCoordinates(event.clientX, event.clientY);
    setEdit({ at: [event.clientX, event.clientY], id: region.id, corner, from, origin: region.box, box: region.box });
  };
  const moveEdit = (event) => {
    if (!edit) return;
    event.stopPropagation();
    const to = getImageCoordinates(event.clientX, event.clientY);
    const { x, y, width, height } = edit.origin;
    const dx = to.x - edit.from.x, dy = to.y - edit.from.y;
    let box;
    if (!edit.corner) {
      box = { x: clamp(x + dx, 0, imageAsset.width - width), y: clamp(y + dy, 0, imageAsset.height - height), width, height };
    } else {
      const [right, bottom] = edit.corner;
      const ax = right ? x : x + width, ay = bottom ? y : y + height;
      box = { x: Math.min(ax, to.x), y: Math.min(ay, to.y), width: Math.max(MIN_MANUAL_BOX_PX, Math.abs(to.x - ax)), height: Math.max(MIN_MANUAL_BOX_PX, Math.abs(to.y - ay)) };
    }
    if (Math.hypot(event.clientX - edit.at[0], event.clientY - edit.at[1]) > 4) movedRef.current = true;
    if (movedRef.current) setEdit({ ...edit, box });
  };
  const endEdit = () => {
    if (edit && JSON.stringify(edit.box) !== JSON.stringify(edit.origin)) onUpdateManualRegion(edit.id, edit.box);
    setEdit(null);
  };
  const previewRef = useRef(null);
  useEffect(() => {
    const canvas = previewRef.current;
    const k = Math.min(1, 4096 / Math.max(imageAsset.width, imageAsset.height));
    canvas.width = Math.round(imageAsset.width * k);
    canvas.height = Math.round(imageAsset.height * k);
    const ctx = canvas.getContext('2d');
    if (!previewMask) return;
    for (const r of [...detections.filter((d) => d.selected), ...manualRegions]) {
      const b = edit?.id === r.id ? edit.box : r.box;
      // Only covered areas are drawn here; everything else is the untouched image underneath.
      const sx = Math.floor(b.x), sy = Math.floor(b.y), sw = Math.ceil(b.width) + 1, sh = Math.ceil(b.height) + 1;
      ctx.drawImage(imageAsset.imgElement, sx, sy, sw, sh, sx * k, sy * k, sw * k, sh * k);
      paint(ctx, { x: b.x * k, y: b.y * k, width: b.width * k, height: b.height * k }, redactionColor, opacity, strength);
    }
  }, [imageAsset, detections, manualRegions, edit, previewMask, redactionColor, opacity, strength]);

  // Two fingers zoom the preview.
  const pinchRef = useRef(null);
  const gap = (t) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
  const pinchStart = (e) => {
    if (e.touches.length !== 2) return;
    pinchRef.current = { gap: gap(e.touches), zoom };
    drawStateRef.current = null;
    setDraftBox(null);
    setEdit(null);
  };
  const pinchMove = (e) => {
    if (e.touches.length === 2 && pinchRef.current) setZoom(clamp((pinchRef.current.zoom * gap(e.touches)) / pinchRef.current.gap, 0.25, 6));
  };

  const handles = () => [[0, 0], [1, 0], [0, 1], [1, 1]];

  const overlayRef = useRef(null);
  const [draftBox, setDraftBox] = useState(null);
  const drawStateRef = useRef(null);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && drawStateRef.current) {
        drawStateRef.current = null;
        setDraftBox(null);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const getImageCoordinates = (clientX, clientY) => {
    const el = overlayRef.current;
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;

    return {
      x: clamp(((clientX - rect.left) / rect.width) * imageAsset.width, 0, imageAsset.width),
      y: clamp(((clientY - rect.top) / rect.height) * imageAsset.height, 0, imageAsset.height),
    };
  };

  const handlePointerDown = (event) => {
    if (!event.isPrimary) return;
    if (mode !== 'draw') return;
    if (event.pointerType === 'mouse' && event.button !== 0) return;

    const coords = getImageCoordinates(event.clientX, event.clientY);
    if (!coords) return;

    event.preventDefault();
    event.currentTarget.setPointerCapture?.(event.pointerId);

    drawStateRef.current = {
      pointerId: event.pointerId,
      startX: coords.x,
      startY: coords.y,
    };

    setDraftBox({
      x: coords.x,
      y: coords.y,
      width: 0,
      height: 0,
    });
  };

  const handlePointerMove = (event) => {
    const active = drawStateRef.current;
    if (!active || active.pointerId !== event.pointerId) return;

    const coords = getImageCoordinates(event.clientX, event.clientY);
    if (!coords) return;

    event.preventDefault();

    const x = Math.min(active.startX, coords.x);
    const y = Math.min(active.startY, coords.y);
    const width = Math.abs(coords.x - active.startX);
    const height = Math.abs(coords.y - active.startY);

    setDraftBox({ x, y, width, height });
  };

  const finishDrawing = (event, cancelled = false) => {
    const active = drawStateRef.current;
    if (!active || active.pointerId !== event.pointerId) return;

    if (event.currentTarget.hasPointerCapture?.(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }

    drawStateRef.current = null;

    if (cancelled) {
      setDraftBox(null);
      return;
    }

    const coords = getImageCoordinates(event.clientX, event.clientY);
    const finalBox = coords
      ? {
          x: Math.min(active.startX, coords.x),
          y: Math.min(active.startY, coords.y),
          width: Math.abs(coords.x - active.startX),
          height: Math.abs(coords.y - active.startY),
        }
      : draftBox;

    setDraftBox(null);

    if (
      finalBox &&
      finalBox.width >= MIN_MANUAL_BOX_PX &&
      finalBox.height >= MIN_MANUAL_BOX_PX
    ) {
      onAddManualRegion(finalBox);
    }
  };

  const isLightFill = redactionColor.toUpperCase() === '#FFFFFF';

  return (
    <div className="stage-grid relative flex items-center justify-center overflow-hidden rounded-2xl border border-zinc-200/90 p-3 sm:p-5">
      {scanState.status === 'scanning' && (
        <div className="absolute left-3 right-3 top-3 z-20 mx-auto flex max-w-md items-center gap-3 rounded-xl border border-zinc-200 bg-white/95 px-3.5 py-2.5 shadow-sm backdrop-blur">
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between text-xs font-medium text-zinc-800">
              <span className="truncate">{scanState.statusText || 'Scanning locally...'}</span>
              <span className="ml-2 font-mono text-zinc-500">{scanState.progress}%</span>
            </div>
            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-zinc-200">
              <div
                className="h-full rounded-full bg-brand-600 transition-all duration-200"
                style={{ width: `${Math.max(5, scanState.progress)}%` }}
              />
            </div>
          </div>
          <button
            type="button"
            onClick={onCancelScan}
            className="shrink-0 rounded-lg border border-zinc-200 px-2.5 py-1 text-xs font-medium text-zinc-700 hover:bg-zinc-100"
          >
            Cancel
          </button>
        </div>
      )}

      <div className="absolute bottom-2 right-2 z-20 flex items-center gap-1 rounded-xl border border-zinc-200 bg-white p-1 text-sm font-semibold shadow">
        <button type="button" aria-label="Zoom out" className="h-9 w-9" onClick={() => setZoom((z) => Math.max(0.25, z / 1.3))}>−</button>
        <input key={Math.round(zoom * 100)} type="text" inputMode="numeric" maxLength={4} aria-label="Zoom percentage" defaultValue={Math.round(zoom * 100)}
          onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
          onBlur={(e) => { const v = Number(e.target.value.replace(/[^0-9.]/g, '')); if (v) setZoom(clamp(v / 100, 0.25, 6)); e.target.value = Math.round(clamp((v || zoom * 100) / 100, 0.25, 6) * 100); }}
          className="h-9 w-11 rounded-md border border-zinc-200 p-0 text-center text-base sm:text-sm" />
        <span className="-ml-0.5">%</span>
        <button type="button" aria-label="Zoom in" className="h-9 w-9" onClick={() => setZoom((z) => Math.min(6, z * 1.3))}>+</button>
        <button type="button" className="h-9 px-2" onClick={() => setZoom(1)}>Fit</button>
      </div>
      <div ref={viewRef} onTouchStart={pinchStart} onTouchMove={pinchMove} style={{ touchAction: mode === 'draw' ? 'none' : 'pan-x pan-y' }} className="flex h-[45vh] max-h-[520px] min-h-[280px] sm:h-[52vh] w-full min-w-0 self-start overflow-auto pb-14">
      <div className="relative m-auto shrink-0 bg-white shadow-sm ring-1 ring-zinc-900/10" style={{ width: fit * zoom }}>
        <img src={imageAsset.objectUrl} alt="Uploaded screenshot for redaction review" draggable={false} className="block w-full select-none" />
        <canvas ref={previewRef} aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full" />

        <div
          ref={overlayRef}
          onPointerDown={(e) => { startPan(e); handlePointerDown(e); }}
          onPointerMove={(e) => { pan(e); handlePointerMove(e); }}
          onPointerUp={(e) => { panRef.current = null; finishDrawing(e, false); }}
          onPointerCancel={(e) => finishDrawing(e, true)}
          className={`absolute inset-0 ${
            mode === 'draw' ? 'cursor-crosshair touch-none' : 'cursor-default'
          }`}
        >
          {detections.map((item) => {
            const style = toPercentRect(edit?.id === item.id ? edit.box : item.box, imageAsset.width, imageAsset.height);
            const isHovered = hoveredId === item.id;

            return (
              <button
                key={item.id}
                type="button"
                disabled={mode === 'draw'}
                onPointerDown={(e) => { wasActiveRef.current = activeId === item.id; setActiveId(item.id); startEdit(e, item, null); }}
                onPointerMove={moveEdit}
                onPointerUp={endEdit}
                onPointerCancel={() => setEdit(null)}
                onClick={(e) => {
                  e.stopPropagation();
                  if (movedRef.current) return;
                  if (wasActiveRef.current || e.detail === 0) onToggleDetection(item.id);
                }}
                onMouseEnter={() => onHoverChange(item.id)}
                onMouseLeave={() => onHoverChange(null)}
                aria-label={`${item.selected ? 'Deselect' : 'Select'} ${item.categoryLabel}`}
                style={{
                  ...style,
                  backgroundColor:
                    item.selected && previewMask
                      ? 'transparent'
                      : item.selected
                        ? 'rgba(13, 148, 136, 0.22)'
                        : 'rgba(245, 158, 11, 0.14)',
                }}
                className={`canvas-box absolute ${activeId === item.id ? 'touch-none' : ''} rounded-[2px] transition-shadow focus:outline-none ${
                  mode === 'draw' ? 'pointer-events-none' : 'pointer-events-auto cursor-pointer'
                } ${
                  item.selected
                    ? isHovered
                      ? 'ring-2 ring-brand-500 ring-offset-1'
                      : isLightFill && previewMask
                        ? 'ring-1 ring-zinc-400'
                        : 'ring-1 ring-brand-500/80'
                    : isHovered
                      ? 'border-2 border-amber-500 ring-2 ring-amber-400/50'
                      : 'border border-dashed border-amber-600'
                }`}
              />
            );
          })}

          {manualRegions.map((region, idx) => {
            const style = toPercentRect(edit?.id === region.id ? edit.box : region.box, imageAsset.width, imageAsset.height);
            const isHovered = hoveredId === region.id;

            return (
              <div
                key={region.id}
                onMouseEnter={() => onHoverChange(region.id)}
                onMouseLeave={() => onHoverChange(null)}
                style={{
                  ...style,
                  backgroundColor: previewMask ? 'transparent' : 'rgba(9, 9, 11, 0.35)',
                }}
                onPointerDown={(e) => { setActiveId(region.id); startEdit(e, region, null); }}
                onPointerMove={moveEdit}
                onPointerUp={endEdit}
                onPointerCancel={() => setEdit(null)}
                className={`group absolute cursor-move ${activeId === region.id ? 'touch-none' : ''} rounded-[2px] ${
                  mode === 'draw' ? 'pointer-events-none' : 'pointer-events-auto'
                } ${
                  isHovered
                    ? 'ring-2 ring-sky-500 ring-offset-1'
                    : isLightFill && previewMask
                      ? 'ring-1 ring-zinc-400'
                      : 'ring-1 ring-sky-500/80'
                }`}
              >
              </div>
            );
          })}

          {mode === 'review' && [...detections, ...manualRegions].filter((r) => r.id === activeId).map((region) => {
            const box = edit?.id === region.id ? edit.box : region.box;
            return (
              <div key="focus" style={toPercentRect(box, imageAsset.width, imageAsset.height)} className="pointer-events-none absolute z-10 outline outline-2 outline-sky-500">
                {handles().map((corner) => (
                  <span key={corner.join('')} onPointerDown={(e) => startEdit(e, region, corner)} onPointerMove={moveEdit} onPointerUp={endEdit} onPointerCancel={() => setEdit(null)}
                    className="pointer-events-auto absolute flex h-7 w-7 touch-none items-center justify-center"
                    style={{ left: `calc(${corner[0] * 100}% - ${corner[0] ? 6 : 22}px)`, top: `calc(${corner[1] * 100}% - ${corner[1] ? 6 : 22}px)`, cursor: corner[0] === corner[1] ? 'nwse-resize' : 'nesw-resize' }}>
                    <span className="h-3 w-3 rounded-full border-2 border-sky-500 bg-white" />
                  </span>
                ))}
                <button type="button" aria-label="Remove this box" onClick={() => onRemoveRegion(region.id)}
                  className="canvas-box pointer-events-auto absolute -top-9 left-1/2 flex h-7 w-7 -translate-x-1/2 items-center justify-center rounded-full bg-zinc-950 text-white">
                  <X className="h-4 w-4" />
                </button>
              </div>
            );
          })}

          {draftBox && draftBox.width > 0 && draftBox.height > 0 && (
            <div
              style={toPercentRect(draftBox, imageAsset.width, imageAsset.height)}
              className="pointer-events-none absolute rounded-[2px] border-2 border-dashed border-brand-600 bg-brand-500/20"
            />
          )}
        </div>
      </div>
      </div>
    </div>
  );
}
