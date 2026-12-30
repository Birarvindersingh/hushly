import { Footer, Page, isPage } from './components/Pages';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Header } from './components/Header';
import { LandingView } from './components/LandingView';
import { WorkspaceView } from './components/WorkspaceView';
import { ExportView } from './components/ExportView';
import { REDACTION_COLORS } from './constants/config';
import {
  loadImageAsset,
  prepareOcrInput,
  renderRedactedPng,
  revokeUrlSafely,
  validateImageFile,
} from './services/imageProcessor';
import { createOcrSession, releaseOcr } from './services/ocrService';
import { analyzeOcrLines } from './services/detectionEngine';

const originalType = ({ fileType, fileName }) =>
  /jpe?g$/i.test(fileType) || /\.jpe?g$/i.test(fileName) ? 'image/jpeg' : /webp$/i.test(fileType) ? 'image/webp' : 'image/png';

const INITIAL_SCAN_STATE = {
  status: 'idle',
  progress: 0,
  statusText: '',
  error: null,
  wordCount: 0,
};

export default function App() {
  const [view, setView] = useState('landing');
  const [imageAsset, setImageAsset] = useState(null);
  const [isLoadingImage, setIsLoadingImage] = useState(false);
  const [uploadError, setUploadError] = useState(null);

  const [scanState, setScanState] = useState(INITIAL_SCAN_STATE);
  const [detections, setDetections] = useState([]);
  const [manualRegions, setManualRegions] = useState([]);
  const [redactionColor, setRedactionColor] = useState(REDACTION_COLORS[0].hex);

  const [opacity, setOpacity] = useState(1);
  const [strength, setStrength] = useState(60);
  const [exportResult, setExportResult] = useState(null);
  const [isExporting, setIsExporting] = useState(false);
  const [exportError, setExportError] = useState(null);

  const ocrSessionRef = useRef(null);
  const runIdRef = useRef(0);
  const imageUrlRef = useRef(null);
  const exportUrlRef = useRef(null);
  const manualCounterRef = useRef(0);

  const [history, setHistory] = useState({ past: [], future: [] });
  const snapshot = { detections, manualRegions };
  const record = () => setHistory((h) => ({ past: [...h.past.slice(-49), snapshot], future: [] }));
  const step = (from, to) => {
    const target = history[from].at(-1);
    if (!target) return;
    setHistory({ ...history, [from]: history[from].slice(0, -1), [to]: [...history[to], snapshot] });
    setDetections(target.detections);
    setManualRegions(target.manualRegions);
  };
  const clearHistory = () => setHistory({ past: [], future: [] });

  const stopActiveScan = useCallback(async () => {
    runIdRef.current += 1;
    if (ocrSessionRef.current) {
      const session = ocrSessionRef.current;
      ocrSessionRef.current = null;
      await session.cancel();
    }
  }, []);

  const clearExportResult = useCallback(() => {
    if (exportUrlRef.current) {
      revokeUrlSafely(exportUrlRef.current);
      exportUrlRef.current = null;
    }
    setExportResult(null);
    setExportError(null);
  }, []);

  const resetAll = useCallback(async () => {
    await stopActiveScan();
    releaseOcr();
    clearExportResult();

    if (imageUrlRef.current) {
      revokeUrlSafely(imageUrlRef.current);
      imageUrlRef.current = null;
    }

    setImageAsset(null);
    setDetections([]);
    setManualRegions([]);
    setOpacity(1);
    clearHistory();
    setScanState(INITIAL_SCAN_STATE);
    setUploadError(null);
    setIsExporting(false);
    setView('landing');
  }, [clearExportResult, stopActiveScan]);

  useEffect(() => {
    return () => {
      if (ocrSessionRef.current) {
        ocrSessionRef.current.cancel();
        ocrSessionRef.current = null;
      }
      if (imageUrlRef.current) {
        revokeUrlSafely(imageUrlRef.current);
        imageUrlRef.current = null;
      }
      if (exportUrlRef.current) {
        revokeUrlSafely(exportUrlRef.current);
        exportUrlRef.current = null;
      }
    };
  }, []);

  const runScanOnAsset = useCallback(
    async (asset) => {
      await stopActiveScan();
      const currentRunId = runIdRef.current;

      clearHistory();
      setDetections([]);
      setExportError(null);
      setScanState({
        status: 'scanning',
        progress: 3,
        statusText: 'Preparing image locally...',
        error: null,
        wordCount: 0,
      });

      const session = createOcrSession();
      ocrSessionRef.current = session;

      try {
        const prepared = await prepareOcrInput(asset.imgElement);
        if (runIdRef.current !== currentRunId) return;

        const ocrOutcome = await session.run(prepared.blob, ({ label, progress }) => {
          if (runIdRef.current !== currentRunId) return;
          setScanState((prev) => ({
            ...prev,
            status: 'scanning',
            statusText: label,
            progress,
          }));
        });

        if (runIdRef.current !== currentRunId || ocrOutcome.cancelled) return;

        const found = analyzeOcrLines(
          ocrOutcome.lines,
          { scaleX: prepared.scaleX, scaleY: prepared.scaleY },
          { width: asset.width, height: asset.height }
        );

        if (runIdRef.current !== currentRunId) return;

        setDetections(found);
        setScanState({
          status: 'done',
          progress: 100,
          statusText: 'Scan complete',
          error: null,
          wordCount: ocrOutcome.wordCount,
        });
      } catch (err) {
        if (runIdRef.current !== currentRunId) return;
        setScanState({
          status: 'error',
          progress: 0,
          statusText: '',
          error:
            err instanceof Error
              ? err.message
              : 'Local OCR failed to process this image.',
          wordCount: 0,
        });
      } finally {
        if (ocrSessionRef.current === session) {
          ocrSessionRef.current = null;
        }
      }
    },
    [stopActiveScan]
  );

  const handleFileSelect = useCallback(
    async (file) => {
      const validation = validateImageFile(file);
      if (!validation.valid) {
        setUploadError(validation.error);
        return;
      }

      setUploadError(null);
      setIsLoadingImage(true);

      try {
        await stopActiveScan();
        clearExportResult();

        const loaded = await loadImageAsset(file);

        if (imageUrlRef.current) {
          revokeUrlSafely(imageUrlRef.current);
        }
        imageUrlRef.current = loaded.objectUrl;

        setImageAsset(loaded);
        setManualRegions([]);
        setDetections([]);
        setView('workspace');

        runScanOnAsset(loaded);
      } catch (err) {
        setUploadError(
          err instanceof Error
            ? err.message
            : 'Could not open this image. Try a standard PNG, JPG, or WebP file.'
        );
      } finally {
        setIsLoadingImage(false);
      }
    },
    [clearExportResult, runScanOnAsset, stopActiveScan]
  );

  const handleCancelScan = useCallback(async () => {
    await stopActiveScan();
    setScanState({
      status: 'cancelled',
      progress: 0,
      statusText: 'Scan cancelled',
      error: null,
      wordCount: 0,
    });
  }, [stopActiveScan]);

  const handleToggleDetection = (id) => {
    record();
    setDetections((prev) => prev.map((d) => (d.id === id ? { ...d, selected: !d.selected } : d)));
  };
  const handleSetSelected = (ids, selected) => {
    record();
    setDetections((prev) => prev.map((d) => (ids.includes(d.id) ? { ...d, selected } : d)));
  };
  const handleAddManualRegion = (box) => {
    record();
    manualCounterRef.current += 1;
    setManualRegions((prev) => [...prev, { id: `manual-${manualCounterRef.current}`, box }]);
  };
  const handleUpdateManualRegion = (id, box) => {
    record();
    setManualRegions((prev) => prev.map((m) => (m.id === id ? { ...m, box } : m)));
    setDetections((prev) => prev.map((d) => (d.id === id ? { ...d, originalBox: d.originalBox || d.box, box } : d)));
  };
  const handleRemoveRegion = (id) => {
    record();
    setManualRegions((prev) => prev.filter((m) => m.id !== id));
    setDetections((prev) => prev.filter((d) => d.id !== id));
  };

  const handleRestoreBox = (id) => {
    record();
    setDetections((prev) => prev.map((d) => (d.id === id ? { ...d, box: d.originalBox, originalBox: undefined } : d)));
  };

  const executeRedactionExport = useCallback(
    async (selectedDetections, currentManualRegions, format) => {
      if (!imageAsset) return;
      const boxes = [
        ...selectedDetections.map((d) => d.box),
        ...currentManualRegions.map((m) => m.box),
      ];

      if (boxes.length === 0) return;

      setIsExporting(true);
      setExportError(null);

      try {
        const rendered = await renderRedactedPng(
          imageAsset.imgElement,
          boxes,
          redactionColor,
          imageAsset.fileName,
          opacity,
          format || originalType(imageAsset),
          strength
        );

        if (exportUrlRef.current) {
          revokeUrlSafely(exportUrlRef.current);
        }
        exportUrlRef.current = rendered.objectUrl;

        setExportResult({
          ...rendered,
          autoCount: selectedDetections.length,
          manualCount: currentManualRegions.length,
        });
        setView('export');
      } catch (err) {
        setExportError(
          err instanceof Error
            ? err.message
            : 'Failed to generate redacted PNG in your browser.'
        );
      } finally {
        setIsExporting(false);
      }
    },
    [imageAsset, redactionColor, opacity, strength]
  );

  const handleApplySelected = useCallback(() => {
    const selected = detections.filter((d) => d.selected);
    executeRedactionExport(selected, manualRegions);
  }, [detections, executeRedactionExport, manualRegions]);

  const handleApplyAll = useCallback(() => {
    const allSelected = detections.map((d) => ({ ...d, selected: true }));
    record();
    setDetections(allSelected);
    executeRedactionExport(allSelected, manualRegions);
  }, [detections, executeRedactionExport, manualRegions, history]);

  const handleRescan = useCallback(() => {
    if (!imageAsset) return;
    clearExportResult();
    setView('workspace');
    runScanOnAsset(imageAsset);
  }, [clearExportResult, imageAsset, runScanOnAsset]);

  const [hash, setHash] = useState(() => window.location.hash.slice(1));
  useEffect(() => {
    const change = () => {
      const next = window.location.hash.slice(1);
      setHash(next);
      if (next === 'home' || isPage(next)) window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', change);
    return () => window.removeEventListener('hashchange', change);
  }, []);
  const page = isPage(hash) ? hash : null;

  const handleBackToEditor = useCallback(() => {
    setView('workspace');
  }, []);

  return (
    <div className="flex min-h-screen flex-col bg-zinc-50 text-zinc-950">
      <Header
        onLogoClick={() => {
          resetAll();
          window.location.hash = 'home';
        }}
      />

      {page && <Page name={page} />}

      {!page && view === 'landing' && (
        <LandingView
          onFileSelect={handleFileSelect}
          errorMessage={uploadError}
          isLoadingImage={isLoadingImage}
        />
      )}

      {!page && view === 'workspace' && imageAsset && (
        <WorkspaceView
          imageAsset={imageAsset}
          scanState={scanState}
          detections={detections}
          manualRegions={manualRegions}
          redactionColor={redactionColor}
          onChangeRedactionColor={setRedactionColor}
          opacity={opacity}
          onChangeOpacity={setOpacity}
          strength={strength}
          onChangeStrength={setStrength}
          onToggleDetection={handleToggleDetection}
          onSetSelected={handleSetSelected}
          onAddManualRegion={handleAddManualRegion}
          onUpdateManualRegion={handleUpdateManualRegion}
          onRemoveRegion={handleRemoveRegion}
          onRestoreBox={handleRestoreBox}
          onUndo={() => step('past', 'future')}
          onRedo={() => step('future', 'past')}
          canUndo={history.past.length > 0}
          canRedo={history.future.length > 0}
          onRescan={handleRescan}
          onCancelScan={handleCancelScan}
          onReset={resetAll}
          onApplySelected={handleApplySelected}
          onApplyAll={handleApplyAll}
          isExporting={isExporting}
          exportError={exportError}
        />
      )}

      {!page && view === 'export' && imageAsset && exportResult && (
        <ExportView
          imageAsset={imageAsset}
          exportResult={exportResult}
          onBackToEditor={handleBackToEditor}
          weak={opacity < 1 || redactionColor === 'blur'}
          error={exportError}
          onFormat={(type) => executeRedactionExport(detections.filter((d) => d.selected), manualRegions, type)}
          onRescan={handleRescan}
          onUploadAnother={resetAll}
        />
      )}
      <Footer />
    </div>
  );
}
