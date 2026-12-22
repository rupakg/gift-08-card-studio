// Draws a whole card (art + text) onto a canvas context. Browser only (uses Canvas 2D measureText).
import { fitText } from "./layout.js";
import { CARD_W, CARD_H, SAFE, getTemplate, drawArt, fontString } from "./templates.js";

export function makeMeasure(ctx, type, role) {
  return (text, size) => { ctx.font = fontString(type, role, size); return ctx.measureText(text).width; };
}

/** Lays the card text out and returns the plan (also used by tests in the browser check). */
export function planText(ctx, card) {
  const head = fitText(card.headline, { maxWidth: SAFE.w, maxHeight: 280, maxSize: 132, minSize: 54, lineHeight: 1.12 }, makeMeasure(ctx, card.type, "head"));
  const body = fitText(card.message, { maxWidth: SAFE.w, maxHeight: 340, maxSize: 54, minSize: 28, lineHeight: 1.35 }, makeMeasure(ctx, card.type, "body"));
  const toText = card.to ? `For ${card.to}` : "";
  const fromText = card.from ? `With love, ${card.from}` : "";
  const sigLines = [toText && { text: toText, size: 40 }, fromText && { text: fromText, size: 44 }].filter(Boolean);
  const gap = 44, rule = 26;
  const hasHead = head.lines.length > 0, hasBody = body.lines.length > 0;
  const rules = hasHead && (hasBody || sigLines.length) ? rule + gap : 0;
  const sigH = sigLines.length * 56;
  const mainH = head.height + rules + body.height;
  const total = mainH + (sigH ? (hasBody ? gap : 0) + sigH : 0);
  // The To / From signature sits at the bottom of the safe area; headline and message are centered in the space above it.
  const avail = SAFE.h - (sigH ? sigH + gap : 0);
  return { head, body, sigLines, gap, rule, total, top: SAFE.y + Math.max(0, (avail - mainH) / 2), sigTop: SAFE.y + SAFE.h - sigH };
}

export function renderCard(canvas, card, { scale = 1, textOn = true } = {}) {
  canvas.width = Math.round(CARD_W * scale); canvas.height = Math.round(CARD_H * scale);
  const ctx = canvas.getContext("2d");
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  const tpl = getTemplate(card.template);
  drawArt(ctx, tpl);
  if (!textOn) return null;
  const plan = planText(ctx, card);
  const cx = SAFE.x + SAFE.w / 2;
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  let y = plan.top;
  if (plan.head.lines.length) {
    ctx.font = fontString(card.type, "head", plan.head.size); ctx.fillStyle = tpl.palette.text;
    plan.head.lines.forEach((l, i) => ctx.fillText(l, cx, y + (i + 0.5) * plan.head.size * 1.12));
    y += plan.head.height;
    if (plan.body.lines.length || plan.sigLines.length) { // divider: line, diamond, line
      y += plan.gap / 2 + plan.rule / 2;
      ctx.strokeStyle = tpl.palette.accent; ctx.fillStyle = tpl.palette.accent; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(cx - 150, y); ctx.lineTo(cx - 26, y); ctx.moveTo(cx + 26, y); ctx.lineTo(cx + 150, y); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx, y - 11); ctx.lineTo(cx + 11, y); ctx.lineTo(cx, y + 11); ctx.lineTo(cx - 11, y); ctx.closePath(); ctx.fill();
      y += plan.rule / 2 + plan.gap / 2;
    }
  }
  if (plan.body.lines.length) {
    ctx.font = fontString(card.type, "body", plan.body.size); ctx.fillStyle = tpl.palette.text;
    plan.body.lines.forEach((l, i) => ctx.fillText(l, cx, y + (i + 0.5) * plan.body.size * 1.35));
    y += plan.body.height;
  }
  y = plan.sigTop;
  plan.sigLines.forEach((s, i) => {
    ctx.font = fontString(card.type, "body", s.size); ctx.fillStyle = tpl.palette.soft;
    const maxW = SAFE.w; let text = s.text; // very long names: shrink the signature to fit
    let size = s.size; while (size > 24 && makeMeasure(ctx, card.type, "body")(text, size) > maxW) size -= 2;
    ctx.font = fontString(card.type, "body", size); ctx.fillText(text, cx, y + (i + 0.5) * 56);
  });
  return plan;
}
