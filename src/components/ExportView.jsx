import { useState } from 'react';
import { Download, ImagePlus, ScanLine, ShieldCheck } from 'lucide-react';
import { formatBytes } from '../services/imageProcessor';

export function ExportView({
  imageAsset,
  exportResult,
  onBackToEditor,
  onRescan,
  onUploadAnother,
  weak,
  error,
  onFormat,
}) {
  const [downloaded, setDownloaded] = useState(false);

  const totalRedactions = exportResult.autoCount + exportResult.manualCount;

  const handleDownload = () => {
    const link = document.createElement('a');
    link.href = exportResult.objectUrl;
    link.download = exportResult.fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setDownloaded(true);
  };

  const kind = exportResult.type.split('/')[1].replace('jpeg', 'jpg').toUpperCase();
  const rows = [
    ['Areas redacted', `${totalRedactions} (${exportResult.autoCount} automatic, ${exportResult.manualCount} manual)`],
    ['Dimensions', `${exportResult.width} × ${exportResult.height}`],
    ['File', `${kind}, ${formatBytes(exportResult.size)}`],
  ];
  const secondary = 'inline-flex items-center justify-center gap-2 rounded-xl border border-zinc-200 bg-white px-4 py-3 text-sm font-semibold';

  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-8 text-center">
      <ShieldCheck className="mx-auto h-10 w-10 text-emerald-600" />
      <h1 className="mt-2 text-3xl font-bold">Ready to download</h1>
      <p className="mt-1 text-zinc-600">Your redacted image has been generated.</p>
      <img src={exportResult.objectUrl} alt="Redacted result" className="mx-auto my-5 max-h-[65vh] max-w-full rounded-xl shadow-md" />
      <dl className="divide-y divide-zinc-100 rounded-2xl border border-zinc-200 bg-white px-4 text-left text-sm">
        {rows.map(([k, v]) => <div key={k} className="flex justify-between gap-3 py-2.5"><dt className="text-zinc-500">{k}</dt><dd className="text-right font-semibold">{v}</dd></div>)}
      </dl>
      {imageAsset.fileType !== exportResult.type && <p className="mt-2 text-sm text-amber-800">Your browser could not save the original format, so this is a {kind} file.</p>}
      {weak && <p className="mt-2 text-sm text-amber-800">Blur or reduced opacity may not fully hide information.</p>}
      {error && <p role="alert" className="mt-2 text-sm text-rose-700">{error}</p>}
      <div className="mt-4 grid gap-2">
        <button type="button" onClick={handleDownload} className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-3 font-semibold text-white">
          <Download size={18} />{downloaded ? 'Download again' : 'Download'}
        </button>
        <div className="grid grid-cols-2 gap-2">
          <button type="button" className={secondary} onClick={onRescan}><ScanLine size={17} />Scan Again</button>
          <button type="button" className={secondary} onClick={onUploadAnother}><ImagePlus size={17} />New Image</button>
        </div>
        <button type="button" className="py-2 text-sm text-zinc-600 underline" onClick={onBackToEditor}>Edit redactions</button>
      </div>
      <p className="text-xs text-zinc-500">Scanning can miss sensitive details or flag harmless text. Inspect the whole image before sharing.</p>
    </main>
  );
}
