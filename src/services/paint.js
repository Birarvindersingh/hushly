// style is '#rrggbb' or 'blur'. strength sets the blur radius relative to the box height.
// Sliding-window average along one axis, clamped at the edges of the box.
function boxBlur(px, length, lines, step, lineStep, radius) {
  const copy = new Uint8ClampedArray(length);
  for (let line = 0; line < lines; line++) for (let c = 0; c < 4; c++) {
    const start = line * lineStep + c;
    for (let i = 0; i < length; i++) copy[i] = px[start + i * step];
    const at = (i) => copy[Math.min(length - 1, Math.max(0, i))];
    let sum = 0;
    for (let i = -radius; i <= radius; i++) sum += at(i);
    for (let i = 0; i < length; i++) {
      px[start + i * step] = sum / (radius * 2 + 1);
      sum += at(i + radius + 1) - at(i - radius);
    }
  }
}

export function paint(ctx, box, style, opacity, strength) {
  const { width, height } = ctx.canvas;
  const x = Math.max(0, Math.floor(box.x)), y = Math.max(0, Math.floor(box.y));
  const w = Math.min(width, Math.ceil(box.x + box.width)) - x;
  const h = Math.min(height, Math.ceil(box.y + box.height)) - y;
  if (w <= 0 || h <= 0) return;
  ctx.save();
  ctx.globalAlpha = opacity;
  if (style === 'blur') {
    // Three box-blur passes approximate a Gaussian and work in every browser.
    const image = ctx.getImageData(x, y, w, h);
    const radius = Math.max(4, Math.round((h * strength) / 150));
    for (let pass = 0; pass < 3; pass++) {
      boxBlur(image.data, w, h, 4, w * 4, radius);
      boxBlur(image.data, h, w, w * 4, 4, radius);
    }
    const blurred = document.createElement('canvas');
    blurred.width = w;
    blurred.height = h;
    blurred.getContext('2d').putImageData(image, 0, 0);
    ctx.drawImage(blurred, x, y);
  } else {
    ctx.fillStyle = style;
    ctx.fillRect(x, y, w, h);
  }
  ctx.restore();
}
