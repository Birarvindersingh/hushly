import { CATEGORY_META } from '../constants/config';
import { DETECTION_RULES, maskSensitiveValue } from './detectionPatterns';

function buildIndexedLine(words) {
  const validWords = (words || []).filter(
    (w) =>
      w &&
      typeof w.text === 'string' &&
      w.text.trim().length > 0 &&
      w.bbox &&
      Number.isFinite(w.bbox.x0) &&
      Number.isFinite(w.bbox.y0) &&
      Number.isFinite(w.bbox.x1) &&
      Number.isFinite(w.bbox.y1) &&
      w.bbox.x1 > w.bbox.x0 &&
      w.bbox.y1 > w.bbox.y0
  );

  let text = '';
  const spans = [];

  for (let i = 0; i < validWords.length; i += 1) {
    const cleaned = validWords[i].text.trim();
    if (i > 0) text += ' ';
    const start = text.length;
    text += cleaned;
    const end = text.length;
    spans.push({
      start,
      end,
      text: cleaned,
      bbox: validWords[i].bbox,
      symbols: validWords[i].symbols,
      confidence: typeof validWords[i].confidence === 'number' ? validWords[i].confidence : 0,
    });
  }

  return { text, spans };
}

function computeBoxForRange(spans, targetStart, targetEnd) {
  const overlapping = spans.filter((s) => s.end > targetStart && s.start < targetEnd);
  if (overlapping.length === 0) return null;

  // Use per-character boxes when they line up with the word text.
  if (overlapping.every((s) => s.symbols?.length === s.text.length)) {
    const chars = overlapping.flatMap((s) =>
      s.symbols.slice(Math.max(0, targetStart - s.start), targetEnd - s.start));
    return {
      bbox: {
        x0: Math.min(...chars.map((c) => c.bbox.x0)), y0: Math.min(...overlapping.map((s) => s.bbox.y0)),
        x1: Math.max(...chars.map((c) => c.bbox.x1)), y1: Math.max(...overlapping.map((s) => s.bbox.y1)),
      },
      confidence: Math.round(overlapping.reduce((n, s) => n + s.confidence, 0) / overlapping.length),
    };
  }

  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  let confidenceSum = 0;

  if (overlapping.length === 1) {
    const span = overlapping[0];
    const spanLen = Math.max(1, span.end - span.start);
    const localStart = Math.max(0, targetStart - span.start);
    const localEnd = Math.min(spanLen, targetEnd - span.start);
    const wordWidth = span.bbox.x1 - span.bbox.x0;

    if (localStart > 0 || localEnd < spanLen) {
      const safetyChars = 0.65;
      const fracStart = Math.max(0, (localStart - safetyChars) / spanLen);
      const fracEnd = Math.min(1, (localEnd + safetyChars) / spanLen);
      x0 = span.bbox.x0 + wordWidth * fracStart;
      x1 = span.bbox.x0 + wordWidth * fracEnd;
    } else {
      x0 = span.bbox.x0;
      x1 = span.bbox.x1;
    }

    y0 = span.bbox.y0;
    y1 = span.bbox.y1;
    confidenceSum = span.confidence;
  } else {
    for (let i = 0; i < overlapping.length; i += 1) {
      const span = overlapping[i];
      let spanX0 = span.bbox.x0;
      let spanX1 = span.bbox.x1;

      if (i === 0 && targetStart > span.start) {
        const spanLen = Math.max(1, span.end - span.start);
        const frac = Math.max(0, (targetStart - span.start - 0.5) / spanLen);
        spanX0 = span.bbox.x0 + (span.bbox.x1 - span.bbox.x0) * frac;
      }

      if (i === overlapping.length - 1 && targetEnd < span.end) {
        const spanLen = Math.max(1, span.end - span.start);
        const frac = Math.min(1, (targetEnd - span.start + 0.5) / spanLen);
        spanX1 = span.bbox.x0 + (span.bbox.x1 - span.bbox.x0) * frac;
      }

      x0 = Math.min(x0, spanX0);
      y0 = Math.min(y0, span.bbox.y0);
      x1 = Math.max(x1, spanX1);
      y1 = Math.max(y1, span.bbox.y1);
      confidenceSum += span.confidence;
    }
  }

  if (x1 <= x0 || y1 <= y0) return null;

  return {
    bbox: { x0, y0, x1, y1 },
    confidence: Math.round(confidenceSum / overlapping.length),
  };
}

function mapBboxToOriginalImage(bbox, scaleX, scaleY, imageWidth, imageHeight) {
  const rawX = bbox.x0 / scaleX;
  const rawY = bbox.y0 / scaleY;
  const rawW = (bbox.x1 - bbox.x0) / scaleX;
  const rawH = (bbox.y1 - bbox.y0) / scaleY;

  const padX = Math.max(4, rawH * 0.16);
  const padY = Math.max(3, rawH * 0.16);

  const x = Math.max(0, rawX - padX);
  const y = Math.max(0, rawY - padY);
  const right = Math.min(imageWidth, rawX + rawW + padX);
  const bottom = Math.min(imageHeight, rawY + rawH + padY);

  return {
    x,
    y,
    width: Math.max(4, right - x),
    height: Math.max(4, bottom - y),
  };
}

function boxesStronglyOverlap(a, b) {
  const interX0 = Math.max(a.x, b.x);
  const interY0 = Math.max(a.y, b.y);
  const interX1 = Math.min(a.x + a.width, b.x + b.width);
  const interY1 = Math.min(a.y + a.height, b.y + b.height);

  if (interX1 <= interX0 || interY1 <= interY0) return false;

  const interArea = (interX1 - interX0) * (interY1 - interY0);
  const areaA = a.width * a.height;
  const areaB = b.width * b.height;
  const minArea = Math.min(areaA, areaB);

  return minArea > 0 && interArea / minArea >= 0.5;
}

export function analyzeOcrLines(lines, ocrScale, imageDimensions) {
  const candidates = [];
  const { scaleX, scaleY } = ocrScale;
  const { width: imageWidth, height: imageHeight } = imageDimensions;

  for (const line of lines || []) {
    const { text, spans } = buildIndexedLine(line.words);
    if (!text || spans.length === 0) continue;

    for (const rule of DETECTION_RULES) {
      const regex = new RegExp(rule.regex.source, rule.regex.flags);
      let match = regex.exec(text);

      while (match !== null) {
        const fullMatch = match[0];
        if (!fullMatch) {
          regex.lastIndex += 1;
          match = regex.exec(text);
          continue;
        }

        const hasGroup =
          typeof rule.valueGroup === 'number' && typeof match[rule.valueGroup] === 'string';
        const targetValue = hasGroup ? match[rule.valueGroup] : fullMatch;

        let targetStart = match.index;
        if (hasGroup) {
          const offsetInFull = fullMatch.lastIndexOf(targetValue);
          if (offsetInFull >= 0) {
            targetStart = match.index + offsetInFull;
          }
        }
        const targetEnd = targetStart + targetValue.length;

        const isValid = rule.validate
          ? rule.validate(targetValue, fullMatch, text, match.index)
          : true;

        if (isValid) {
          const computed = computeBoxForRange(spans, targetStart, targetEnd);
          if (computed) {
            const box = mapBboxToOriginalImage(
              computed.bbox,
              scaleX,
              scaleY,
              imageWidth,
              imageHeight
            );

            candidates.push({
              ruleId: rule.id,
              category: rule.category,
              categoryLabel: CATEGORY_META[rule.category]?.label || rule.category,
              priority: rule.priority,
              reason: rule.reason,
              maskedValue: maskSensitiveValue(targetValue, rule.category),
              rawValue: targetValue,
              confidence: computed.confidence,
              box,
              selected: true,
            });
          }
        }

        match = regex.exec(text);
      }
    }
  }

  candidates.sort((a, b) => {
    if (b.priority !== a.priority) return b.priority - a.priority;
    return b.box.width * b.box.height - a.box.width * a.box.height;
  });

  // Merge overlapping hits into their union, so deduplication never uncovers part of a match.
  const deduplicated = [];
  for (const candidate of candidates) {
    const match = deduplicated.find((e) => boxesStronglyOverlap(e.box, candidate.box));
    if (!match) {
      deduplicated.push(candidate);
      continue;
    }
    const a = match.box, b = candidate.box;
    const x = Math.min(a.x, b.x), y = Math.min(a.y, b.y);
    match.box = { x, y, width: Math.max(a.x + a.width, b.x + b.width) - x, height: Math.max(a.y + a.height, b.y + b.height) - y };
  }

  deduplicated.sort((a, b) => {
    const rowDiff = a.box.y - b.box.y;
    if (Math.abs(rowDiff) > 18) return rowDiff;
    return a.box.x - b.box.x;
  });

  return deduplicated.map((item, index) => ({
    id: `det-${index + 1}-${item.ruleId}`,
    category: item.category,
    categoryLabel: item.categoryLabel,
    reason: item.reason,
    maskedValue: item.maskedValue,
    rawValue: item.rawValue,
    confidence: item.confidence,
    box: item.box,
    selected: true,
  }));
}
