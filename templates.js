// Four original card templates, drawn with Canvas 2D (no images, no fonts, no third-party art).
// Each template: id, name, palette (colours the text and checks use) and draw(ctx, W, H, rand).
import { seeded } from "./layout.js";

export const CARD_W = 1080;
export const CARD_H = 1350;
// Text safe area shared by all templates (art stays mostly outside it).
export const SAFE = { x: 130, y: 250, w: 820, h: 850 };

export const TYPES = {
  serif: { id: "serif", name: "Classic serif", head: `600 {s}px "Iowan Old Style", "Palatino Linotype", Palatino, "Book Antiqua", Georgia, serif`, body: `400 {s}px "Iowan Old Style", "Palatino Linotype", Palatino, "Book Antiqua", Georgia, serif` },
  sans: { id: "sans", name: "Clean sans", head: `700 {s}px ui-sans-serif, system-ui, -apple-system, "Segoe UI", "Helvetica Neue", sans-serif`, body: `400 {s}px ui-sans-serif, system-ui, -apple-system, "Segoe UI", "Helvetica Neue", sans-serif` },
  italic: { id: "italic", name: "Soft italic", head: `italic 500 {s}px "Iowan Old Style", "Palatino Linotype", Palatino, "Book Antiqua", Georgia, serif`, body: `italic 400 {s}px "Iowan Old Style", "Palatino Linotype", Palatino, "Book Antiqua", Georgia, serif` },
};
export const TYPE_IDS = Object.keys(TYPES);
export const fontString = (type, role, size) => TYPES[type][role].replace("{s}", String(Math.round(size)));

const TAU = Math.PI * 2;
function sparkle(ctx, x, y, r, fill, alpha = 1) {
  ctx.save(); ctx.globalAlpha = alpha; ctx.fillStyle = fill; ctx.beginPath();
  ctx.moveTo(x, y - r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.quadraticCurveTo(x, y, x, y + r);
  ctx.quadraticCurveTo(x, y, x - r, y); ctx.quadraticCurveTo(x, y, x, y - r); ctx.fill(); ctx.restore();
}
function dot(ctx, x, y, r, fill, alpha = 1) { ctx.save(); ctx.globalAlpha = alpha; ctx.fillStyle = fill; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); ctx.restore(); }
function vgrad(ctx, W, H, stops) { const g = ctx.createLinearGradient(0, 0, 0, H); stops.forEach(([o, c]) => g.addColorStop(o, c)); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }
function inset(ctx, W, H, m, color, width, alpha = 1) { ctx.save(); ctx.globalAlpha = alpha; ctx.strokeStyle = color; ctx.lineWidth = width; ctx.strokeRect(m, m, W - 2 * m, H - 2 * m); ctx.restore(); }
/** Point on a hanging swag (parabola) from (x0,y0) to (x1,y0) sagging by `sag` at the middle. */
export function swag(x0, x1, y0, sag, t) { const x = x0 + (x1 - x0) * t; return { x, y: y0 + sag * 4 * t * (1 - t) }; }

function drawStarlight(ctx, W, H, rand) {
  vgrad(ctx, W, H, [[0, "#12213F"], [1, "#27336A"]]);
  const glow = ctx.createRadialGradient(W / 2, 40, 10, W / 2, 40, 620); glow.addColorStop(0, "rgba(242,168,90,0.16)"); glow.addColorStop(1, "rgba(242,168,90,0)");
  ctx.fillStyle = glow; ctx.fillRect(0, 0, W, 700);
  for (let i = 0; i < 70; i++) { // faint stars, kept to the margins and the top and bottom bands
    const x = rand() * W, y = rand() * H; const inText = x > SAFE.x - 20 && x < SAFE.x + SAFE.w + 20 && y > SAFE.y && y < SAFE.y + SAFE.h;
    if (inText) continue; dot(ctx, x, y, 1.5 + rand() * 2.5, "#FBF3E4", 0.35 + rand() * 0.5);
  }
  [[150, 150, 26], [930, 110, 20], [90, 1190, 22], [960, 1230, 30], [540, 1250, 16]].forEach(([x, y, r]) => sparkle(ctx, x, y, r, "#F2C879", 0.95));
  // String of lights: two swags across the top.
  const cols = ["#F2C879", "#F28B82", "#7FD1C7", "#FBF3E4"];
  ctx.strokeStyle = "rgba(251,243,228,0.55)"; ctx.lineWidth = 3;
  [[-20, 540], [540, 1100]].forEach(([a, b]) => {
    ctx.beginPath(); for (let i = 0; i <= 40; i++) { const p = swag(a, b, 36, 80, i / 40); i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y); } ctx.stroke();
    for (let i = 1; i < 8; i++) {
      const p = swag(a, b, 36, 80, i / 8); const c = cols[(i + (a < 0 ? 0 : 2)) % 4];
      const g = ctx.createRadialGradient(p.x, p.y + 24, 2, p.x, p.y + 24, 40); g.addColorStop(0, c); g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.save(); ctx.globalAlpha = 0.45; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y + 24, 40, 0, TAU); ctx.fill(); ctx.restore();
      dot(ctx, p.x, p.y + 22, 13, c);
    }
  });
  // Low hills with a few snowy-looking highlights, far below the text.
  ctx.fillStyle = "#0C1733"; ctx.beginPath(); ctx.moveTo(0, H); ctx.lineTo(0, 1250); ctx.quadraticCurveTo(270, 1170, 540, 1245); ctx.quadraticCurveTo(820, 1310, W, 1220); ctx.lineTo(W, H); ctx.fill();
  inset(ctx, W, H, 36, "#F2C879", 2, 0.7);
}

function drawGarland(ctx, W, H, rand) {
  ctx.fillStyle = "#FBF1E1"; ctx.fillRect(0, 0, W, H);
  const colors = ["#B02A52", "#1E7A8C", "#E3A92F", "#2F7D58"];
  for (let i = 0; i < 46; i++) { // paper confetti along the bottom band
    const x = rand() * W, y = 1130 + rand() * 190; ctx.save(); ctx.translate(x, y); ctx.rotate(rand() * TAU); ctx.fillStyle = colors[i % 4]; ctx.globalAlpha = 0.85; ctx.fillRect(-9, -5, 18 + rand() * 10, 10); ctx.restore();
  }
  // Bunting: two swags of triangle pennants.
  [[-30, 540, 70, 100], [540, 1110, 70, 100]].forEach(([a, b, y0, sag], row) => {
    ctx.strokeStyle = "#6A5C52"; ctx.lineWidth = 3; ctx.beginPath();
    for (let i = 0; i <= 40; i++) { const p = swag(a, b, y0, sag, i / 40); i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y); } ctx.stroke();
    for (let i = 0; i < 7; i++) {
      const p = swag(a, b, y0, sag, (i + 0.5) / 7); const q = swag(a, b, y0, sag, (i + 0.5) / 7 + 0.001);
      const ang = Math.atan2(q.y - p.y, q.x - p.x); ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(ang);
      ctx.fillStyle = colors[(i + row) % 4]; ctx.beginPath(); ctx.moveTo(-34, 0); ctx.lineTo(34, 0); ctx.lineTo(0, 92); ctx.closePath(); ctx.fill();
      dot(ctx, 0, 26, 7, "#FBF1E1", 0.9); dot(ctx, 0, 50, 5, "#FBF1E1", 0.7); ctx.restore();
    }
  });
  inset(ctx, W, H, 34, "#2B2320", 3, 0.85); inset(ctx, W, H, 48, "#2B2320", 1.5, 0.5);
  sparkle(ctx, 120, 1180, 22, "#B02A52"); sparkle(ctx, 950, 1170, 28, "#E3A92F");
}

function lantern(ctx, x, top, len, w, h, color, glowColor) {
  ctx.strokeStyle = "rgba(251,243,228,0.6)"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, top + len); ctx.stroke();
  const cy = top + len + h / 2;
  const g = ctx.createRadialGradient(x, cy, 4, x, cy, h * 1.1); g.addColorStop(0, glowColor); g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.save(); ctx.globalAlpha = 0.5; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, cy, h * 1.1, 0, TAU); ctx.fill(); ctx.restore();
  ctx.fillStyle = "#E3BE6E"; ctx.fillRect(x - w * 0.22, top + len - 8, w * 0.44, 12); ctx.fillRect(x - w * 0.22, top + len + h - 4, w * 0.44, 12);
  ctx.fillStyle = color; ctx.beginPath(); ctx.ellipse(x, cy, w / 2, h / 2, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = "rgba(255,240,200,0.55)"; ctx.lineWidth = 2.5;
  [-0.55, -0.2, 0.2, 0.55].forEach((k) => { ctx.beginPath(); ctx.ellipse(x, cy, (w / 2) * Math.abs(k) * 1.3 + 2, h / 2, 0, 0, TAU); ctx.stroke(); });
  ctx.strokeStyle = "#E3BE6E"; ctx.lineWidth = 3; for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(x + i * 10, top + len + h + 8); ctx.lineTo(x + i * 14, top + len + h + 54); ctx.stroke(); }
}
function drawLanterns(ctx, W, H, rand) {
  vgrad(ctx, W, H, [[0, "#3B1330"], [1, "#5B2142"]]);
  for (let i = 0; i < 40; i++) { const x = rand() * W, y = rand() * H; if (x > SAFE.x - 20 && x < SAFE.x + SAFE.w + 20 && y > SAFE.y && y < SAFE.y + SAFE.h) continue; sparkle(ctx, x, y, 5 + rand() * 7, "#FBE7B5", 0.3 + rand() * 0.5); }
  lantern(ctx, 150, 0, 40, 130, 150, "#D9482F", "#FFB36B");
  lantern(ctx, 540, 0, 34, 120, 134, "#E58A2B", "#FFD27A");
  lantern(ctx, 930, 0, 60, 136, 156, "#C2346B", "#FF9AB8");
  // Ground: soft rolling band with a row of warm dots.
  ctx.fillStyle = "#2A0D23"; ctx.beginPath(); ctx.moveTo(0, H); ctx.lineTo(0, 1230); ctx.quadraticCurveTo(300, 1180, 540, 1235); ctx.quadraticCurveTo(800, 1290, W, 1210); ctx.lineTo(W, H); ctx.fill();
  for (let i = 0; i < 9; i++) dot(ctx, 90 + i * 112, 1280 + Math.sin(i * 1.3) * 12, 6, "#FFD27A", 0.9);
  inset(ctx, W, H, 36, "#E3BE6E", 2, 0.65);
}

function sprig(ctx, x, y, len, ang, leaf, berry) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
  ctx.strokeStyle = leaf[0]; ctx.lineWidth = 5; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(len * 0.1, -len * 0.5, 0, -len); ctx.stroke();
  const n = 7;
  for (let i = 1; i <= n; i++) {
    const t = i / (n + 1), py = -len * t, side = i % 2 ? 1 : -1, size = 64 - i * 4.5;
    ctx.fillStyle = leaf[i % leaf.length]; ctx.beginPath(); ctx.ellipse(side * size * 0.55, py, size * 0.55, size * 0.2, side * -0.5, 0, TAU); ctx.fill();
  }
  dot(ctx, 0, -len - 4, 15, berry); dot(ctx, 20, -len + 14, 12, berry); dot(ctx, -18, -len + 20, 11, berry);
  ctx.restore();
}
function drawEvergreen(ctx, W, H) {
  vgrad(ctx, W, H, [[0, "#16392B"], [1, "#1F4D3A"]]);
  const leaf = ["#6FA383", "#4F8A68", "#8DBB9B"];
  sprig(ctx, 90, 1290, 330, 0.28, leaf, "#F28B82"); sprig(ctx, 190, 1320, 250, -0.12, leaf, "#F2C879");
  sprig(ctx, 990, 1290, 330, -0.28, leaf, "#F28B82"); sprig(ctx, 890, 1320, 250, 0.12, leaf, "#F2C879");
  sprig(ctx, 70, 330, 190, Math.PI - 0.5, leaf, "#F2C879"); sprig(ctx, 1010, 330, 190, Math.PI + 0.5, leaf, "#F2C879");
  sparkle(ctx, 540, 150, 30, "#F2C879"); sparkle(ctx, 400, 190, 14, "#F2C879", 0.8); sparkle(ctx, 680, 190, 14, "#F2C879", 0.8);
  inset(ctx, W, H, 34, "#E3BE6E", 3, 0.9); inset(ctx, W, H, 48, "#E3BE6E", 1.5, 0.55);
}

// text: headline and message colour, soft: signature colour, accent: divider; bg: every colour behind text (for contrast checks).
export const TEMPLATES = [
  { id: "starlight", name: "Starlight", note: "Night sky and string lights", seed: 11, draw: drawStarlight, palette: { text: "#FBF3E4", soft: "#E8DCC4", accent: "#F2C879", bg: ["#12213F", "#27336A"] } },
  { id: "garland", name: "Paper Garland", note: "Cream paper and bunting", seed: 23, draw: drawGarland, palette: { text: "#2B2320", soft: "#5A4B42", accent: "#B02A52", bg: ["#FBF1E1"] } },
  { id: "lanterns", name: "Lanterns", note: "Glowing lanterns at dusk", seed: 37, draw: drawLanterns, palette: { text: "#FFF4E0", soft: "#F1DDB8", accent: "#E3BE6E", bg: ["#3B1330", "#5B2142"] } },
  { id: "evergreen", name: "Evergreen", note: "Sprigs and berries", seed: 41, draw: drawEvergreen, palette: { text: "#F6F1E4", soft: "#DCE7D6", accent: "#E3BE6E", bg: ["#16392B", "#1F4D3A"] } },
];
export const TEMPLATE_IDS = TEMPLATES.map((t) => t.id);
export const getTemplate = (id) => TEMPLATES.find((t) => t.id === id) || TEMPLATES[0];
export function drawArt(ctx, template, W = CARD_W, H = CARD_H) { template.draw(ctx, W, H, seeded(template.seed)); }
