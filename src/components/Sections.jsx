import { FAQ } from './Pages';

const STEPS = [['Upload', 'Add a screenshot.'], ['Review', 'See what Hushly found.'], ['Redact', 'Cover what you choose.'], ['Download', 'Save your edited image.']];
const FEATURES = [
  ['Automatic detection', 'Spots emails, phone numbers, IP addresses, keys and more.'],
  ['You pick', 'Keep or cover each detection.'],
  ['Draw your own', 'Box anything the scan missed.'],
  ['Your style', 'Black, white, any colour or blur.'],
  ['Fine control', 'Zoom, move, resize, undo.'],
  ['Familiar files', 'PNG, JPG and WebP, saved in the same format where your browser allows.'],
];
const title = 'text-3xl font-bold tracking-tight sm:text-4xl';
const wrap = 'mx-auto max-w-5xl px-5 py-16';

export function Sections() {
  return (
    <>
      <section className="border-y border-zinc-200 bg-white">
        <div className="mx-auto max-w-5xl px-5 pb-14 pt-10">
          <h2 className={title}>How it works</h2>
          <ol className="mt-10 grid gap-8 sm:grid-cols-4 sm:gap-0">
            {STEPS.map(([name, text], i) => (
              <li key={name} className="border-l-2 border-zinc-950 pl-4 sm:border-l-0 sm:border-t-2 sm:pl-0 sm:pr-5 sm:pt-4">
                <span className="bg-mark px-1.5 text-sm font-bold">{i + 1}</span>
                <h3 className="mt-2 text-xl font-semibold">{name}</h3>
                <p className="text-zinc-600">{text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className={`${wrap} grid gap-10 lg:grid-cols-[2fr_3fr]`}>
        <div>
          <h2 className={title}>Hide the detail. Keep the story.</h2>
          <div aria-hidden="true" className="mt-8 -rotate-2 space-y-3 rounded-lg bg-white p-5 font-mono text-sm shadow-lg">
            <p>Here’s the server login:</p>
            <p>user: <span className="inline-block h-4 w-32 bg-zinc-950 align-middle" /></p>
            <p>password: <span className="inline-block h-4 w-24 bg-zinc-950 align-middle" /></p>
            <p>Thanks!</p>
          </div>
        </div>
        <dl className="grid content-start gap-x-8 sm:grid-cols-2">
          {FEATURES.map(([name, text]) => <div key={name} className="border-t border-zinc-300 py-4"><dt className="font-semibold">{name}</dt><dd className="text-zinc-600">{text}</dd></div>)}
        </dl>
      </section>

      <section className="bg-zinc-950 text-white">
        <div className={`${wrap} max-w-3xl text-center`}>
          <h2 className={title}>Your picture is your business.</h2>
          <p className="mt-4 text-zinc-300">Hushly scans and edits images in your browser. There is no account to create, and you decide what gets covered.</p>
          <a href="#privacy" className="mt-6 inline-block font-semibold text-mark underline underline-offset-4">Privacy Policy</a>
        </div>
      </section>

      <section className={`${wrap} max-w-3xl`}>
        <h2 className={title}>Common questions</h2>
        <div className="mt-6">
          {[1, 3, 7, 8, 12].map((i) => <details key={i} className="border-t border-zinc-300 py-4"><summary className="cursor-pointer font-semibold">{FAQ[i][0]}</summary><p className="mt-2 text-zinc-600">{FAQ[i][1]}</p></details>)}
        </div>
        <a href="#faq" className="mt-4 inline-block font-semibold underline underline-offset-4">Explore the FAQs</a>
      </section>
    </>
  );
}
