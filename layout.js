// Pure card logic (no DOM): text wrapping and fitting, field limits, contrast, file names, seeded random.
// Everything takes a `measure(text, fontSizePx)` function so tests can use a fake, fixed-width font.

export const LIMITS = { headline: 60, message: 280, from: 40, to: 40 };

export const DEFAULT_CARD = {
  template: "starlight",
  type: "serif",
  headline: "Happy Holidays", // keep equal to HEADLINE_PRESETS[0] (a test checks)
  message: "Wishing you warmth, rest and good company this season.",
  to: "",
  from: "",
};

// Generic headline ideas, each with one matching message. Choosing one fills both fields; the user can change either.
export const HEADLINE_PRESETS = [
  { headline: "Happy Holidays", message: "Wishing you warmth, rest and good company this season." },
  { headline: "Season's Greetings", message: "Thinking of you and sending warm wishes for a peaceful season." },
  { headline: "Warm Wishes", message: "May your days be gentle and your table full of people you love." },
  { headline: "Happy New Year", message: "Here's to fresh starts, small joys and a year that treats you kindly." },
  { headline: "Thank You", message: "Thank you for your kindness. It meant more than I can say." },
  { headline: "Peace and Joy", message: "Wishing you peace in your heart and joy in every day ahead." },
];

/** Trim, collapse stray whitespace, cap length. Never returns null. Message keeps up to 7 lines; runs of blank lines collapse to one. */
export function cleanCard(input, templateIds, typeIds) {
  const one = (v, max) => String(v ?? "").replace(/[\r\n\t]+/g, " ").replace(/ {2,}/g, " ").trim().slice(0, max);
  const msg = String(input?.message ?? "")
    .replace(/\r\n?/g, "\n")
    .replace(/[ \t]+/g, " ")
    .split("\n").map((l) => l.trim())
    .filter((l, i, all) => l || (i > 0 && all[i - 1])) // runs of blank lines collapse to one
    .slice(0, 7).join("\n") // 7 lines = 6 line breaks
    .replace(/^\n+|\n+$/g, "")
    .slice(0, LIMITS.message);
  return {
    template: templateIds.includes(input?.template) ? input.template : templateIds[0],
    type: typeIds.includes(input?.type) ? input.type : typeIds[0],
    headline: one(input?.headline, LIMITS.headline),
    message: msg,
    to: one(input?.to, LIMITS.to),
    from: one(input?.from, LIMITS.from),
  };
}

/**
 * Word-wrap `text` so no line is wider than maxWidth. Explicit newlines are kept.
 * A single word wider than maxWidth is broken into pieces. Empty lines are kept as empty strings.
 */
export function wrapLines(text, maxWidth, fontSize, measure) {
  const out = [];
  for (const para of String(text).split("\n")) {
    const words = para.split(" ").filter(Boolean);
    if (!words.length) { out.push(""); continue; }
    let line = "";
    const flush = () => { if (line) out.push(line); line = ""; };
    for (const word of words) {
      const trial = line ? `${line} ${word}` : word;
      if (measure(trial, fontSize) <= maxWidth) { line = trial; continue; }
      flush();
      if (measure(word, fontSize) <= maxWidth) { line = word; continue; }
      let piece = "";
      for (const ch of word) { // break an over-long word one character at a time
        if (measure(piece + ch, fontSize) > maxWidth && piece) { out.push(piece); piece = ch; } else piece += ch;
      }
      line = piece;
    }
    flush();
  }
  return out;
}

/**
 * Largest whole font size in [minSize, maxSize] whose wrapped text fits maxWidth x maxHeight
 * (height = lines * size * lineHeight). If even minSize does not fit, returns minSize with the lines cut to fit and `clipped: true`.
 */
export function fitText(text, { maxWidth, maxHeight, maxSize, minSize, lineHeight = 1.25 }, measure) {
  if (!String(text).trim()) return { size: minSize, lines: [], height: 0, clipped: false };
  for (let size = maxSize; size >= minSize; size--) {
    const lines = wrapLines(text, maxWidth, size, measure);
    const height = lines.length * size * lineHeight;
    if (height <= maxHeight) return { size, lines, height, clipped: false };
  }
  const all = wrapLines(text, maxWidth, minSize, measure);
  const fit = Math.max(1, Math.floor(maxHeight / (minSize * lineHeight)));
  const lines = all.slice(0, fit);
  return { size: minSize, lines, height: lines.length * minSize * lineHeight, clipped: all.length > fit };
}

/** WCAG relative luminance and contrast ratio for #RRGGBB colours. */
export function luminance(hex) {
  const n = parseInt(hex.slice(1), 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
}
export function contrast(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/** Small deterministic PRNG (mulberry32) so a template always draws the same stars and confetti. */
export function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Download name: card-<template>-<slug of headline>.png (ASCII, at most 40 chars of slug). */
export function fileName(card) {
  const slug = card.headline.toLowerCase().replace(/['\u2019]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40).replace(/-+$/, "");
  return `card-${card.template}${slug ? "-" + slug : ""}.png`;
}
