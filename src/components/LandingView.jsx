import { Sections } from './Sections';
import { useEffect, useRef, useState } from 'react';
import { AlertTriangle, ImageUp } from 'lucide-react';

export function LandingView({ onFileSelect, errorMessage, isLoadingImage }) {
  const inputRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    const handlePaste = (event) => {
      const items = event.clipboardData?.items;
      if (!items) return;

      for (const item of items) {
        if (item.type && item.type.startsWith('image/')) {
          const pastedFile = item.getAsFile();
          if (pastedFile) {
            event.preventDefault();
            onFileSelect(pastedFile);
            return;
          }
        }
      }
    };

    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [onFileSelect]);

  const handleDragOver = (event) => {
    event.preventDefault();
    event.stopPropagation();
    if (!isDragging) setIsDragging(true);
  };

  const handleDragLeave = (event) => {
    event.preventDefault();
    event.stopPropagation();
    if (event.relatedTarget && event.currentTarget.contains(event.relatedTarget)) return;
    setIsDragging(false);
  };

  const handleDrop = (event) => {
    event.preventDefault();
    event.stopPropagation();
    setIsDragging(false);
    const file = event.dataTransfer?.files?.[0];
    if (file) onFileSelect(file);
  };

  const handleInputChange = (event) => {
    const file = event.target.files?.[0];
    if (file) onFileSelect(file);
    event.target.value = '';
  };

  const open = () => !isLoadingImage && inputRef.current?.click();

  return (
    <main className="w-full flex-1">
      <section className="hero relative overflow-hidden px-4 pb-10 pt-10 text-center sm:pt-16">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 hidden select-none font-mono text-sm text-zinc-500 xl:block">
          <p className="scrap left-[3%] top-24 -rotate-6">email: sam@<i className="w-24" /></p>
          <p className="scrap left-[12%] top-[62%] rotate-3">+91 <i className="w-28" /></p>
          <p className="scrap right-[3%] top-32 rotate-6">api_key = <i className="w-28" /></p>
          <p className="scrap right-[12%] top-[66%] -rotate-3">password: <i className="w-20" /></p>
        </div>
        <h1 className="wordmark">Hushly</h1>
        <h2 className="mt-5 text-2xl font-semibold tracking-tight sm:text-4xl">Make every screenshot safe to share</h2>
        <p className="mx-auto mt-2 max-w-md text-zinc-600">Detect sensitive information in your images, redact it in seconds, and share with confidence.</p>

        <div onDragOver={handleDragOver} onDragLeave={handleDragLeave} onDrop={handleDrop}
          className={`tray relative mx-auto mt-10 max-w-xl px-6 py-8 transition ${isDragging ? 'scale-[1.02] bg-mark/30' : 'bg-white'}`}>
          {['-left-1.5 -top-1.5', '-right-1.5 -top-1.5', '-left-1.5 -bottom-1.5', '-right-1.5 -bottom-1.5'].map((p) => <span key={p} aria-hidden="true" className={`absolute h-3 w-3 border-2 border-mark bg-white ${p}`} />)}
          <input ref={inputRef} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={handleInputChange} />
          <button type="button" onClick={open} disabled={isLoadingImage} className="inline-flex items-center gap-2 rounded-full bg-zinc-950 px-7 py-3.5 text-base font-semibold text-white transition hover:-translate-y-0.5 disabled:opacity-60">
            <ImageUp size={20} />{isLoadingImage ? 'Opening…' : 'Choose a screenshot'}
          </button>
          <p className="mt-3 text-sm text-zinc-600">or drop it here, or paste it</p>
          <p className="mt-1 text-xs text-zinc-500">PNG, JPG or WebP, up to 25 MB</p>
        </div>
        {errorMessage && <p role="alert" className="mx-auto mt-4 flex max-w-xl items-center justify-center gap-2 text-sm font-medium text-rose-700"><AlertTriangle size={16} />{errorMessage}</p>}
        <p className="mt-6 text-sm font-medium text-zinc-700">Your images stay on your device.</p>
      </section>
      <Sections />
    </main>
  );
}
