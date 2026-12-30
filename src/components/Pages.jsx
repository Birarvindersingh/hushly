export const FAQ = [
  ['What is Hushly?', 'A free web tool for covering private details in screenshots and images before you share them.'],
  ['How does it detect sensitive information?', 'It reads the text in your image (OCR), then looks for patterns that usually indicate private details. It currently reads English.'],
  ['What can it detect?', 'Email addresses, phone numbers, IP addresses, API keys, access tokens, passwords, secrets and payment card numbers.'],
  ['Can automatic detection miss sensitive information?', 'Yes. Small, blurry or unusual text can be missed, and harmless text can be flagged. It does not detect faces or QR codes.'],
  ['Can I redact information manually?', 'Yes. Choose Manual Redact and drag a box over any part of the image.'],
  ['Can I move or resize detected areas?', 'Yes. Select a box, then drag it or its handles. You can also remove it, or undo the change.'],
  ['How do solid redaction and blur differ?', 'Solid redaction replaces the area with one colour. Blur softens the original pixels so they are hard to read.'],
  ['Which style is safest?', 'A solid colour at 100% opacity is the recommended choice. Blur and lower opacity can leave information readable or recoverable.'],
  ['Are my images uploaded?', 'No. Scanning and editing happen in your browser.'],
  ['Are my images stored?', 'Hushly does not save them. They stay in memory while you work.'],
  ['Which formats can I use?', 'PNG, JPG and WebP, up to 25 MB and 40 megapixels.'],
  ['Will I get the same format back?', 'Yes where your browser supports it; otherwise you get a PNG and a notice. JPG and WebP are re-compressed.'],
  ['Is Hushly free?', 'Yes. There are no accounts or payments.'],
];

const PAGES = {
  about: ['About Hushly', 'A little more privacy before you share.', [
    ['', 'A screenshot takes a second, and it captures everything on screen: the email address in a corner, a phone number in a chat, a password left in a terminal. It is easy to look at the part you meant to share and miss the rest. Once sent, an image can be saved and forwarded beyond your reach.'],
    ['', 'Hushly gives you a moment to check first. Add an image and it points out text that looks sensitive. Automatic detection is a helpful first pass, not a verdict, so you can keep, move, resize or remove any box, and draw your own around anything it missed. A name, an order number or a face may matter to you even when no rule would catch it.'],
    ['', 'The idea behind Hushly is that you should control what you share, without handing the original to someone else to do it. Your image is processed in your browser, no account is needed, and the result is a new file that you can inspect before it goes anywhere.'],
  ]],
  faq: ['Frequently asked questions', 'Learn how Hushly detects, redacts and protects sensitive information in your images.', FAQ],
  privacy: ['Privacy Policy', 'Last updated: December 2026', [
    ['Introduction', 'Hushly is a browser-based tool for redacting images. This policy explains what happens to your images and information when you use it.'],
    ['How your images are processed', 'When you choose, drop or paste an image, your browser opens it. Text recognition (OCR), detection, editing and redaction all run on your device.'],
    ['Image uploads', 'Your images and the text read from them are not sent to Hushly or to any external service.'],
    ['Data collection', 'The app does not create accounts, use analytics or show advertising, and it does not collect or save your images.'],
    ['Website hosting and external resources', 'Your browser downloads the website, its font, the OCR program and English language data from the web host that serves Hushly (such as Vercel). These requests do not contain your image. The host receives ordinary request details, such as your IP address, browser type, requested file and time, and may log them under its own policy. Your browser may cache downloaded files.'],
    ['Image storage and downloads', 'Your image and its recognised text are held in browser memory while you work, and Hushly lets go of them when you start a new image or close the page. Your browser decides when that memory is actually cleared. Hushly does not put them in persistent browser storage. Downloaded files are saved to your own device and stay there until you remove them.'],
    ['Detection and privacy limitations', 'Automatic detection can miss sensitive information or flag harmless text, so inspect the final image before sharing. A solid colour at full opacity is the safest way to cover the selected pixels. Blur and reduced opacity do not offer the same protection.'],
    ['Your images, your control', 'You decide which detected or hand-drawn areas are redacted, and you can review the result before downloading it.'],
    ['Policy updates', 'If the way Hushly handles information changes, this page will be updated along with the date above.'],
  ]],
};

export const isPage = (name) => name in PAGES;

export function Page({ name }) {
  const [title, lead, blocks] = PAGES[name];
  return (
    <main className="w-full flex-1">
      <header className="hero border-b border-zinc-200 px-4 py-14 text-center">
        <h1 className="text-4xl font-extrabold tracking-tight sm:text-6xl">{title}</h1>
        <p className="mt-3 text-zinc-600">{lead}</p>
      </header>
      <div className="mx-auto max-w-2xl space-y-7 px-5 py-12 text-[17px] leading-relaxed text-zinc-700">
        {blocks.map(([heading, text]) => name === 'faq'
          ? <details key={heading} className="border-b border-zinc-300 pb-4"><summary className="cursor-pointer font-semibold text-zinc-950">{heading}</summary><p className="mt-2">{text}</p></details>
          : <section key={text}>{heading && <h2 className="mb-1 text-xl font-bold text-zinc-950">{heading}</h2>}<p>{text}</p></section>)}
      </div>
    </main>
  );
}

export const LINKS = [['home', 'Home'], ['about', 'About'], ['faq', 'FAQ'], ['privacy', 'Privacy Policy']];

export function Footer() {
  return (
    <footer className="border-t border-zinc-200 bg-white px-5 py-10">
      <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-5 sm:flex-row">
        <a href="#home" className="brand text-3xl">Hushly</a>
        <nav aria-label="Footer" className="flex flex-wrap justify-center gap-6 text-sm font-medium text-zinc-600">
          {LINKS.map(([id, label]) => <a key={id} href={`#${id}`} className="hover:text-zinc-950 hover:underline">{label}</a>)}
        </nav>
      </div>
      <p className="mx-auto mt-6 max-w-5xl text-center text-xs text-zinc-500 sm:text-left">© 2026 Hushly. All rights reserved.</p>
    </footer>
  );
}
