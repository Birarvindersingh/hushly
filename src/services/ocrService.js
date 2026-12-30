import { createWorker, PSM } from 'tesseract.js';

let workerPromise = null;
let report = () => {};

let active = Promise.resolve();

// Shut the engine down only after the current run has stopped using it.
export function releaseOcr() {
  const old = workerPromise;
  workerPromise = null;
  active.then(() => old?.then((w) => w.terminate())).catch(() => {});
}

function getWorker() {
  if (!workerPromise) {
    const base = new URL('ocr', document.baseURI).href;
    workerPromise = createWorker('eng', 1, {
      workerPath: `${base}/worker.min.js`, corePath: `${base}/core`, langPath: base,
      workerBlobURL: false, cacheMethod: 'none', logger: (m) => report(m),
    }).catch((err) => { workerPromise = null; throw err; });
  }
  return workerPromise;
}

// Turn any colour scheme into dark text on a white page.
async function normalize(blob) {
  const bmp = await createImageBitmap(blob);
  const canvas = document.createElement('canvas');
  const { width, height } = bmp;
  Object.assign(canvas, { width, height });
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(bmp, 0, 0);
  bmp.close();
  const image = ctx.getImageData(0, 0, width, height);
  const px = image.data;
  // In each short run of a pixel row, the commonest shade is the background. Text is whatever
  // differs from it, drawn dark on white. This works for light, dark and coloured panels alike.
  const run = 128;
  const grey = new Uint8Array(run);
  for (let y = 0; y < height; y++) {
    if (y % 200 === 199) await new Promise((r) => setTimeout(r)); // keep the page responsive
    for (let start = 0; start < width; start += run) {
      const length = Math.min(width, start + run) - start;
      const bins = new Uint16Array(32);
      let mode = 0;
      for (let x = 0; x < length; x++) {
        const i = (y * width + start + x) * 4;
        grey[x] = (px[i] * 77 + px[i + 1] * 150 + px[i + 2] * 29) >> 8;
        if (++bins[grey[x] >> 3] > bins[mode]) mode = grey[x] >> 3;
      }
      const paper = mode * 8 + 4;
      let spread = 0;
      for (let x = 0; x < length; x++) spread = Math.max(spread, Math.abs(grey[x] - paper));
      const gain = Math.min(3, 255 / Math.max(1, spread - 16));
      for (let x = 0; x < length; x++) {
        const diff = Math.abs(grey[x] - paper);
        const i = (y * width + start + x) * 4;
        px[i] = px[i + 1] = px[i + 2] = 255 - Math.max(0, diff - 16) * gain;
      }
    }
  }
  // Light unsharp mask to firm up soft or blurry strokes.
  const flat = px.slice();
  const row = width * 4;
  for (let i = row; i < px.length - row; i += 4) {
    const around = (flat[i - 4] + flat[i + 4] + flat[i - row] + flat[i + row]) / 4;
    px[i] = px[i + 1] = px[i + 2] = flat[i] + 0.6 * (flat[i] - around);
  }
  ctx.putImageData(image, 0, 0);
  return canvas;
}

export function createOcrSession() {
  let cancelled = false;
  let running = false;
  return {
    async run(blob, onProgress) {
      running = true;
      let done;
      active = new Promise((resolve) => { done = resolve; });
      let pass = 0;
      report = (m) => {
        const reading = m.status === 'recognizing text';
        onProgress({
          label: reading ? `Reading text, pass ${pass + 1} of 2` : 'Loading the OCR engine',
          progress: reading ? Math.round(15 + (pass + m.progress) * 42) : 10,
        });
      };
      try {
        const [worker, input] = await Promise.all([getWorker(), normalize(blob)]);
        const passes = [];
        // Cleaned image with page layout, then the untouched image in sparse mode: each catches
        // text the other can miss, and their detections are merged.
        for (const mode of [PSM.AUTO, PSM.SPARSE_TEXT]) {
          if (cancelled) return { cancelled: true, lines: [], wordCount: 0 };
          await worker.setParameters({ tessedit_pageseg_mode: mode, user_defined_dpi: '300' });
          const { data } = await worker.recognize(pass ? blob : input, {}, { blocks: true });
          passes.push((data.blocks || []).flatMap((b) => b.paragraphs.flatMap((p) => p.lines)));
          pass++;
        }
        const count = (lines) => lines.reduce((n, l) => n + l.words.length, 0);
        return { cancelled, lines: passes.flat(), wordCount: Math.max(...passes.map(count)) };
      } finally {
        running = false;
        done();
      }
    },
    async cancel() {
      cancelled = true;
      if (running) releaseOcr();
    },
  };
}
