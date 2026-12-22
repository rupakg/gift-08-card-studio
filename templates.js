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
  // Silhouettes on the hills: a snug cabin with lit windows and a few pines, all below the text area.
  const pine = (x, h, w) => { ctx.fillStyle = "#0C1733"; for (let k = 0; k < 3; k++) { const top = 1290 - h + k * (h * 0.22), bot = 1290 - h * 0.45 + k * (h * 0.22), half = w * (0.5 + k * 0.25); ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x + half, bot); ctx.lineTo(x - half, bot); ctx.closePath(); ctx.fill(); } ctx.fillRect(x - 4, 1270, 8, 30); };
  pine(170, 170, 34); pine(250, 120, 26); pine(905, 130, 28); pine(985, 175, 36);
  ctx.fillStyle = "#0C1733"; ctx.fillRect(690, 1215, 110, 80); ctx.beginPath(); ctx.moveTo(676, 1217); ctx.lineTo(745, 1170); ctx.lineTo(814, 1217); ctx.closePath(); ctx.fill(); ctx.fillRect(775, 1160, 14, 34);
  ctx.fillStyle = "#F2C879"; ctx.fillRect(710, 1238, 22, 24); ctx.fillRect(758, 1238, 22, 24);
  const wg = ctx.createRadialGradient(745, 1250, 4, 745, 1250, 90); wg.addColorStop(0, "rgba(242,200,121,0.35)"); wg.addColorStop(1, "rgba(242,200,121,0)"); ctx.fillStyle = wg; ctx.fillRect(650, 1170, 190, 160);
  sparkle(ctx, 745, 1150, 10, "#F2C879", 0.9);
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
  // A row of small lanterns glowing on the ground, below the text area.
  [[230, 54, 70, "#D9482F", "#FFB36B"], [385, 62, 80, "#E58A2B", "#FFD27A"], [540, 70, 92, "#C2346B", "#FF9AB8"], [695, 62, 80, "#E58A2B", "#FFD27A"], [850, 54, 70, "#D9482F", "#FFB36B"]].forEach(([x, w, h, color, glow]) => {
    const base = 1296, cy = base - 8 - h / 2;
    const g = ctx.createRadialGradient(x, cy, 4, x, cy, h * 1.1); g.addColorStop(0, glow); g.addColorStop(1, "rgba(255,180,107,0)");
    ctx.save(); ctx.globalAlpha = 0.5; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, cy, h * 1.1, 0, TAU); ctx.fill(); ctx.restore();
    ctx.fillStyle = "#E3BE6E"; ctx.fillRect(x - w * 0.24, base - 8, w * 0.48, 8); ctx.fillRect(x - w * 0.24, base - 8 - h - 2, w * 0.48, 8);
    ctx.fillStyle = color; ctx.beginPath(); ctx.ellipse(x, cy, w / 2, h / 2, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = "rgba(255,240,200,0.55)"; ctx.lineWidth = 2; [-0.5, 0, 0.5].forEach((k) => { ctx.beginPath(); ctx.ellipse(x, cy, (w / 2) * Math.abs(k) + 1, h / 2, 0, 0, TAU); ctx.stroke(); });
  });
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
function drawChristmas(ctx, W, H, rand) {
  vgrad(ctx, W, H, [[0, "#16392B"], [1, "#1F4D3A"]]);
  for (let i = 0; i < 60; i++) { // snow, kept out of the text area
    const x = rand() * W, y = rand() * H; if (x > SAFE.x - 20 && x < SAFE.x + SAFE.w + 20 && y > SAFE.y && y < SAFE.y + SAFE.h) continue;
    dot(ctx, x, y, 2 + rand() * 3.5, "#F6F1E4", 0.35 + rand() * 0.5);
  }
  const leaf = ["#6FA383", "#4F8A68", "#8DBB9B"];
  sprig(ctx, 90, 1290, 330, 0.28, leaf, "#E0483F"); sprig(ctx, 990, 1290, 330, -0.28, leaf, "#E0483F");
  sprig(ctx, 70, 330, 190, Math.PI - 0.5, leaf, "#E0483F"); sprig(ctx, 1010, 330, 190, Math.PI + 0.5, leaf, "#E0483F");
  sparkle(ctx, 540, 150, 30, "#F2C879"); sparkle(ctx, 400, 190, 14, "#F2C879", 0.8); sparkle(ctx, 680, 190, 14, "#F2C879", 0.8);
  // A decorated tree and two gifts along the bottom, below the text area.
  const tier = (top, bot, half, color) => { ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(540, top); ctx.lineTo(540 + half, bot); ctx.lineTo(540 - half, bot); ctx.closePath(); ctx.fill(); };
  ctx.fillStyle = "#7A4B2A"; ctx.fillRect(540 - 17, 1272, 34, 30);
  tier(1205, 1276, 118, "#3F9C68"); tier(1165, 1232, 88, "#4DB07A"); tier(1125, 1188, 58, "#5BC088");
  sparkle(ctx, 540, 1116, 22, "#F2C879");
  [[520, 1160, "#E0483F"], [566, 1180, "#F2C879"], [500, 1215, "#F2C879"], [580, 1224, "#E0483F"], [535, 1252, "#E0483F"], [470, 1260, "#F2C879"], [610, 1262, "#7FD1E8"], [545, 1210, "#7FD1E8"]].forEach(([x, y, c]) => dot(ctx, x, y, 7, c));
  const gift = (x, y, w, h, box, ribbon) => { ctx.fillStyle = box; ctx.fillRect(x, y, w, h); ctx.fillStyle = ribbon; ctx.fillRect(x + w / 2 - 5, y, 10, h); ctx.fillRect(x, y + h * 0.3, w, 9); ctx.beginPath(); ctx.ellipse(x + w / 2 - 12, y - 6, 12, 8, -0.4, 0, TAU); ctx.ellipse(x + w / 2 + 12, y - 6, 12, 8, 0.4, 0, TAU); ctx.fill(); };
  gift(370, 1252, 56, 50, "#E0483F", "#F2C879"); gift(660, 1240, 66, 62, "#F2C879", "#E0483F");
  inset(ctx, W, H, 34, "#E3BE6E", 3, 0.9); inset(ctx, W, H, 48, "#E3BE6E", 1.5, 0.55);
}

// ---- Hanukkah Lights: night blue, a stylised nine-light menorah along the bottom, six-pointed stars up top ----
function star6(ctx, x, y, r, color, width, alpha = 1) {
  ctx.save(); ctx.globalAlpha = alpha; ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineJoin = "round";
  [-Math.PI / 2, Math.PI / 2].forEach((a0) => { ctx.beginPath(); for (let i = 0; i < 3; i++) { const a = a0 + (i * TAU) / 3; i ? ctx.lineTo(x + r * Math.cos(a), y + r * Math.sin(a)) : ctx.moveTo(x + r * Math.cos(a), y + r * Math.sin(a)); } ctx.closePath(); ctx.stroke(); });
  ctx.restore();
}
function flame(ctx, x, baseY, h, glow) {
  const g = ctx.createRadialGradient(x, baseY - h * 0.5, 2, x, baseY - h * 0.5, h * 1.9); g.addColorStop(0, glow); g.addColorStop(1, glow.replace(/[\d.]+\)$/, "0)")); // fade to the same colour, not black, so it stays clean on light paper
  ctx.save(); ctx.globalAlpha = 0.5; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, baseY - h * 0.5, h * 1.9, 0, TAU); ctx.fill(); ctx.restore();
  ctx.fillStyle = "#FFB84D"; ctx.beginPath(); ctx.moveTo(x, baseY - h); ctx.quadraticCurveTo(x + h * 0.42, baseY - h * 0.3, x, baseY); ctx.quadraticCurveTo(x - h * 0.42, baseY - h * 0.3, x, baseY - h); ctx.fill();
  ctx.fillStyle = "#FFE9A8"; ctx.beginPath(); ctx.moveTo(x, baseY - h * 0.62); ctx.quadraticCurveTo(x + h * 0.18, baseY - h * 0.22, x, baseY - h * 0.04); ctx.quadraticCurveTo(x - h * 0.18, baseY - h * 0.22, x, baseY - h * 0.62); ctx.fill();
}
function drawHanukkah(ctx, W, H, rand) {
  vgrad(ctx, W, H, [[0, "#0F2457"], [1, "#1B3A8C"]]);
  for (let i = 0; i < 60; i++) { const x = rand() * W, y = rand() * H; if (x > SAFE.x - 20 && x < SAFE.x + SAFE.w + 20 && y > SAFE.y && y < SAFE.y + SAFE.h) continue; dot(ctx, x, y, 1.5 + rand() * 2.2, "#E6EEFF", 0.3 + rand() * 0.5); }
  star6(ctx, 540, 130, 56, "#E3BE6E", 4); star6(ctx, 190, 150, 30, "#E3BE6E", 3, 0.8); star6(ctx, 890, 150, 30, "#E3BE6E", 3, 0.8);
  sparkle(ctx, 330, 100, 14, "#E6EEFF", 0.9); sparkle(ctx, 750, 100, 14, "#E6EEFF", 0.9); sparkle(ctx, 80, 560, 14, "#E6EEFF", 0.7); sparkle(ctx, 1000, 640, 14, "#E6EEFF", 0.7);
  // Menorah: a gold bar on a stem and foot, eight candles at one height and a taller centre candle (the helper light).
  const gold = "#E3BE6E", cupY = 1262, step = 62;
  ctx.fillStyle = gold; ctx.beginPath(); ctx.roundRect(540 - 4 * step - 30, cupY, 8 * step + 60, 16, 8); ctx.fill();
  ctx.fillRect(540 - 9, cupY + 16, 18, 44); ctx.beginPath(); ctx.ellipse(540, cupY + 66, 90, 14, 0, 0, TAU); ctx.fill();
  for (let i = 0; i < 9; i++) {
    const x = 540 + (i - 4) * step, tall = i === 4, base = tall ? cupY - 36 : cupY, ch = 62;
    if (tall) ctx.fillRect(x - 5, base, 10, 36);
    ctx.fillStyle = gold; ctx.beginPath(); ctx.moveTo(x - 17, base); ctx.lineTo(x + 17, base); ctx.lineTo(x + 11, base - 9); ctx.lineTo(x - 11, base - 9); ctx.closePath(); ctx.fill();
    ctx.fillStyle = i % 2 ? "#FFFFFF" : "#BCD0F2"; ctx.fillRect(x - 10, base - 9 - ch, 20, ch);
    flame(ctx, x, base - 9 - ch - 4, 38, "rgba(255,184,77,0.9)");
  }
  inset(ctx, W, H, 36, "#E3BE6E", 2, 0.65);
}

// ---- New Year Fireworks: near-black sky, a few simple bursts in the top and bottom bands ----
function burst(ctx, cx, cy, r, color, rand) {
  const n = 16; ctx.save(); ctx.lineCap = "round";
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU, long = i % 2 === 0, r0 = r * 0.28, r1 = r * (long ? 1 : 0.7);
    ctx.globalAlpha = 0.9; ctx.strokeStyle = color; ctx.lineWidth = long ? 5 : 3.5; ctx.beginPath(); ctx.moveTo(cx + r0 * Math.cos(a), cy + r0 * Math.sin(a)); ctx.lineTo(cx + r1 * Math.cos(a), cy + r1 * Math.sin(a)); ctx.stroke();
    dot(ctx, cx + (r1 + 14) * Math.cos(a), cy + (r1 + 14) * Math.sin(a), long ? 6 : 4, color, 0.95);
  }
  dot(ctx, cx, cy, 8, "#FFFFFF", 0.95); ctx.restore();
}
function drawFireworks(ctx, W, H, rand) {
  vgrad(ctx, W, H, [[0, "#06070F"], [1, "#141233"]]);
  const cols = ["#F2C879", "#F28BB0", "#7FD1E8", "#FFFFFF"];
  burst(ctx, 190, 120, 78, cols[0], rand); burst(ctx, 540, 100, 52, cols[2], rand); burst(ctx, 890, 125, 84, cols[1], rand);
  burst(ctx, 170, 1230, 86, cols[2], rand); burst(ctx, 540, 1255, 46, cols[1], rand); burst(ctx, 905, 1225, 92, cols[0], rand);
  for (let i = 0; i < 70; i++) { // confetti and tiny stars, kept out of the text area
    const x = rand() * W, y = rand() * H; if (x > SAFE.x - 20 && x < SAFE.x + SAFE.w + 20 && y > SAFE.y && y < SAFE.y + SAFE.h) continue;
    dot(ctx, x, y, 1.5 + rand() * 3, cols[i % 4], 0.3 + rand() * 0.5);
  }
  [[70, 620, 12], [1010, 520, 14], [60, 900, 10], [1020, 860, 12]].forEach(([x, y, r]) => sparkle(ctx, x, y, r, "#F2C879", 0.85));
  inset(ctx, W, H, 36, "#F2C879", 2, 0.6);
}

// ---- Kwanzaa Candles: cream paper, a kinara with three red, one black and three green candles, woven-pattern band ----
function drawKwanzaa(ctx, W, H) {
  ctx.fillStyle = "#FAF0DC"; ctx.fillRect(0, 0, W, H);
  const red = "#B3202C", black = "#1B1B1B", green = "#1F7A3E", gold = "#D9A441";
  // Woven band: small diamonds in the three colours along the top.
  [[64, 0]].forEach(([y, k]) => {
    for (let i = 0; i < 17; i++) {
      const x = 60 + i * 60, c = [red, black, green][(i + k) % 3];
      ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(x, y - 20); ctx.lineTo(x + 20, y); ctx.lineTo(x, y + 20); ctx.lineTo(x - 20, y); ctx.closePath(); ctx.fill();
      if (i < 16) dot(ctx, x + 30, y, 5, gold);
    }
  });
  sparkle(ctx, 190, 170, 16, gold); sparkle(ctx, 890, 170, 16, gold);
  // Kinara: wooden bar, stem and foot; seven candles.
  const wood = "#7A4B2A", cupY = 1238, step = 74;
  ctx.fillStyle = wood; ctx.beginPath(); ctx.roundRect(540 - 3 * step - 40, cupY, 6 * step + 80, 16, 8); ctx.fill();
  ctx.fillRect(540 - 10, cupY + 16, 20, 30); ctx.beginPath(); ctx.roundRect(540 - 90, cupY + 44, 180, 14, 7); ctx.fill();
  const colors = [red, red, red, black, green, green, green];
  colors.forEach((c, i) => {
    const x = 540 + (i - 3) * step, ch = 76, base = cupY;
    ctx.fillStyle = wood; ctx.beginPath(); ctx.moveTo(x - 17, base); ctx.lineTo(x + 17, base); ctx.lineTo(x + 11, base - 9); ctx.lineTo(x - 11, base - 9); ctx.closePath(); ctx.fill();
    ctx.fillStyle = c; ctx.fillRect(x - 10, base - 9 - ch, 20, ch);
    flame(ctx, x, base - 9 - ch - 4, 36, "rgba(255,170,60,0.8)");
  });
  inset(ctx, W, H, 34, "#2B2320", 3, 0.85);
}

// ---- Diwali Diyas: deep violet, a row of oil lamps along the bottom, rangoli flowers and a marigold garland ----
function rangoli(ctx, cx, cy, r, c1, c2) {
  ctx.save(); ctx.strokeStyle = c1; ctx.lineWidth = 3;
  for (let i = 0; i < 12; i++) { ctx.save(); ctx.translate(cx, cy); ctx.rotate((i / 12) * TAU); ctx.fillStyle = i % 2 ? c1 : c2; ctx.globalAlpha = 0.9; ctx.beginPath(); ctx.ellipse(0, -r * 0.62, r * 0.14, r * 0.34, 0, 0, TAU); ctx.fill(); ctx.restore(); }
  ctx.globalAlpha = 0.8; ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.stroke();
  for (let i = 0; i < 24; i++) dot(ctx, cx + (r + 12) * Math.cos((i / 24) * TAU), cy + (r + 12) * Math.sin((i / 24) * TAU), 3, c1, 0.9);
  dot(ctx, cx, cy, r * 0.16, "#FFF3DC"); ctx.restore();
}
function diya(ctx, x, y, w) {
  ctx.fillStyle = "#C8742E"; ctx.beginPath(); ctx.moveTo(x - w / 2, y); ctx.quadraticCurveTo(x - w / 2, y + w * 0.42, x, y + w * 0.42); ctx.quadraticCurveTo(x + w / 2, y + w * 0.42, x + w / 2, y); ctx.quadraticCurveTo(x, y + w * 0.12, x - w / 2, y); ctx.fill();
  ctx.strokeStyle = "#F5C26B"; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x - w * 0.4, y + w * 0.1); ctx.quadraticCurveTo(x, y + w * 0.34, x + w * 0.4, y + w * 0.1); ctx.stroke();
  [-0.2, 0, 0.2].forEach((k) => dot(ctx, x + k * w, y + w * 0.24, 4, "#F5C26B"));
  flame(ctx, x, y - 4, 54, "rgba(255,170,60,0.9)");
}
function drawDiwali(ctx, W, H, rand) {
  vgrad(ctx, W, H, [[0, "#26104F"], [1, "#431B73"]]);
  for (let i = 0; i < 40; i++) { const x = rand() * W, y = rand() * H; if (x > SAFE.x - 20 && x < SAFE.x + SAFE.w + 20 && y > SAFE.y && y < SAFE.y + SAFE.h) continue; sparkle(ctx, x, y, 4 + rand() * 6, "#FFE2A0", 0.3 + rand() * 0.5); }
  // Marigold garland across the top.
  ctx.strokeStyle = "rgba(255,226,160,0.5)"; ctx.lineWidth = 3; ctx.beginPath();
  for (let i = 0; i <= 40; i++) { const p = swag(-20, 1100, 30, 50, i / 40); i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y); } ctx.stroke();
  for (let i = 1; i < 14; i++) { const p = swag(-20, 1100, 30, 50, i / 14); [0, 1, 2, 3, 4, 5].forEach((k) => dot(ctx, p.x + 11 * Math.cos((k / 6) * TAU), p.y + 24 + 11 * Math.sin((k / 6) * TAU), 9, i % 2 ? "#F5A623" : "#F28B2E")); dot(ctx, p.x, p.y + 24, 7, "#FFD27A"); }
  rangoli(ctx, 150, 170, 62, "#F5A623", "#F28BB0"); rangoli(ctx, 930, 170, 62, "#F5A623", "#7FD1C7");
  // A row of diyas on the ground band.
  ctx.fillStyle = "#1A0A38"; ctx.beginPath(); ctx.moveTo(0, H); ctx.lineTo(0, 1250); ctx.quadraticCurveTo(540, 1215, W, 1250); ctx.lineTo(W, H); ctx.fill();
  [150, 345, 540, 735, 930].forEach((x, i) => diya(ctx, x, 1232 + (i % 2) * 14, 118));
  inset(ctx, W, H, 36, "#F5C26B", 2, 0.65);
}

// text: headline and message colour, soft: signature colour, accent: divider; bg: every colour behind text (for contrast checks).
export const TEMPLATES = [
  { id: "starlight", name: "Starlight", note: "Night sky and string lights", seed: 11, draw: drawStarlight, palette: { text: "#FBF3E4", soft: "#E8DCC4", accent: "#F2C879", bg: ["#12213F", "#27336A"] } },
  { id: "garland", name: "Paper Garland", note: "Cream paper and bunting", seed: 23, draw: drawGarland, palette: { text: "#2B2320", soft: "#5A4B42", accent: "#B02A52", bg: ["#FBF1E1"] } },
  { id: "lanterns", name: "Lanterns", note: "Glowing lanterns at dusk", seed: 37, draw: drawLanterns, palette: { text: "#FFF4E0", soft: "#F1DDB8", accent: "#E3BE6E", bg: ["#3B1330", "#5B2142"] } },
  { id: "christmas", suggestions: [{ headline: "Merry Christmas", message: "Wishing you a warm, cozy Christmas full of love and laughter." }, { headline: "Merry and Bright", message: "May your holidays be merry, bright and surrounded by the people you love." }, { headline: "Joy to the World", message: "Sending you joy, peace and a heart full of good cheer this Christmas." }], name: "Christmas Tree", note: "Tree, gifts and snow", seed: 41, draw: drawChristmas, palette: { text: "#F6F1E4", soft: "#DCE7D6", accent: "#E3BE6E", bg: ["#16392B", "#1F4D3A"] } },
  { id: "hanukkah", suggestions: [{ headline: "Happy Hanukkah", message: "Wishing you eight nights of light, warmth and time together." }, { headline: "Festival of Lights", message: "May the lights you kindle bring joy to your home and to everyone you love." }, { headline: "Chag Urim Sameach", message: "Wishing you a bright and joyful Festival of Lights." }], name: "Hanukkah Lights", note: "Menorah and stars", seed: 53, draw: drawHanukkah, palette: { text: "#F4F8FF", soft: "#D5E1F7", accent: "#E3BE6E", bg: ["#0F2457", "#1B3A8C"] } },
  { id: "fireworks", suggestions: [{ headline: "Cheers to a New Year", message: "Here's to new chapters, good company and every bright moment ahead." }, { headline: "Here's to New Beginnings", message: "May the new year bring fresh starts, good health and plenty to celebrate." }, { headline: "Hello, New Year", message: "Welcome in the year with hope, laughter and the people you love." }], name: "New Year Fireworks", note: "Bursts in a midnight sky", seed: 59, draw: drawFireworks, palette: { text: "#FFF6E5", soft: "#E3DCEE", accent: "#F2C879", bg: ["#06070F", "#141233"] } },
  { id: "kwanzaa", suggestions: [{ headline: "Joyous Kwanzaa", message: "Wishing you a week of reflection, community and joy as the candles are lit." }, { headline: "Heri za Kwanzaa", message: "Happy Kwanzaa! May these days bring togetherness, reflection and joy to your home." }, { headline: "Heritage and Community", message: "Celebrating family, heritage and the community that holds us together." }], name: "Kwanzaa Candles", note: "Kinara and woven band", seed: 61, draw: drawKwanzaa, palette: { text: "#2B2320", soft: "#5A4B42", accent: "#1F7A3E", bg: ["#FAF0DC"] } },
  { id: "diwali", suggestions: [{ headline: "Happy Diwali", message: "May the festival of lights fill your home with joy, warmth and good company." }, { headline: "Festival of Lights", message: "Wishing you a bright Diwali, with light in every corner and sweetness in every day." }, { headline: "Shubh Deepavali", message: "Wishing you a joyful Deepavali filled with light, family and good food." }], name: "Diwali Diyas", note: "Oil lamps and rangoli", seed: 67, draw: drawDiwali, palette: { text: "#FFF3DC", soft: "#F1D9B0", accent: "#F5A623", bg: ["#26104F", "#431B73"] } },
];
export const TEMPLATE_IDS = TEMPLATES.map((t) => t.id);
export const getTemplate = (id) => TEMPLATES.find((t) => t.id === id) || TEMPLATES[0];
export function drawArt(ctx, template, W = CARD_W, H = CARD_H) { template.draw(ctx, W, H, seeded(template.seed)); }
