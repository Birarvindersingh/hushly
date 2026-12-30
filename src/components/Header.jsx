import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { LINKS } from './Pages';

export function Header({ onLogoClick }) {
  const [open, setOpen] = useState(false);
  const current = window.location.hash.slice(1) || 'home';
  const links = (extra) => LINKS.map(([id, label]) => (
    <a key={id} href={`#${id}`} onClick={() => setOpen(false)} aria-current={current === id ? 'page' : undefined}
      className={`border-b-2 border-transparent transition hover:text-zinc-950 aria-[current=page]:border-mark aria-[current=page]:text-zinc-950 ${extra}`}>{label}</a>
  ));
  return (
    <header className="sticky top-0 z-30 border-b border-zinc-200 bg-white/95 backdrop-blur">
      <div className="flex min-h-14 items-center justify-between px-4 sm:px-6">
        <button
          type="button"
          onClick={() => { setOpen(false); onLogoClick(); }}
          className="flex items-center gap-2.5 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 rounded-md"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-950 shadow-sm">
            <svg viewBox="0 0 32 32" className="h-6 w-6" fill="none" aria-hidden="true">
              <rect
                x="7"
                y="7"
                width="18"
                height="18"
                rx="3.5"
                stroke="#7C9CF5"
                strokeWidth="2"
              />
              <rect x="4.5" y="13" width="23" height="6" rx="1.5" fill="#FFFFFF" />
            </svg>
          </span>
          <span className="brand text-2xl">Hushly</span>
        </button>
        <nav aria-label="Main" className="hidden gap-6 text-sm font-medium text-zinc-700 md:flex">{links('py-1')}</nav>
        <button type="button" className="flex h-11 w-11 items-center justify-center rounded-lg md:hidden" aria-label="Menu" aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>
      {open && <nav aria-label="Mobile" className="flex flex-col border-t border-zinc-200 px-4 py-2 font-medium text-zinc-700 md:hidden">{links('w-fit py-3')}</nav>}
    </header>
  );
}
