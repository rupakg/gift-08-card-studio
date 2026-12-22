// Card Studio: pick a design, write words, save as PNG (download, share sheet or press-and-hold) or print.
import config from "./series-config.js";
import { getGift, renderHeader, renderFooter, applyGiftTheme } from "./shell.js";
import { initShare } from "./share.js";
import { sparkleSVG, confettiBurst, prefersReducedMotion } from "./tokens/graphics.js";
import { LIMITS, DEFAULT_CARD, HEADLINE_PRESETS, cleanCard, fileName } from "./layout.js";
import { TEMPLATES, TEMPLATE_IDS, TYPES, TYPE_IDS } from "./templates.js";
import { renderCard } from "./render.js";

const gift = getGift(document.documentElement.dataset.gift);
if (!gift) throw new Error("Set <html data-gift> to a gift number from series-config.json");

applyGiftTheme(gift);
renderHeader(document.getElementById("site-header"));
renderFooter(document.getElementById("site-footer"), gift);
initShare({
  button: document.getElementById("share-btn"),
  status: document.getElementById("share-status"),
  fallbackInput: document.getElementById("share-fallback"),
  title: `${gift.name} | ${config.seriesName}`,
});

const $ = (id) => document.getElementById(id);
const canvas = $("card-canvas");
const status = $("img-status");
const say = (msg) => { status.textContent = msg; };
// Decorative sparkles from the shared graphics helper (static markup, no user text), parsed rather than assigned as HTML.
const sparkleDoc = new DOMParser().parseFromString(`<div>${[0, 1, 2].map((i) => sparkleSVG({ size: 14 + i * 4, index: i })).join("")}</div>`, "text/html");
$("hero-sparkles").append(...[...sparkleDoc.body.firstElementChild.children].map((n) => document.importNode(n, true)));

// ---- State: one plain object, no storage, nothing leaves the device ----
let card = cleanCard(DEFAULT_CARD, TEMPLATE_IDS, TYPE_IDS);

// ---- Build the controls ----
const tplGrid = $("tpl-grid");
for (const t of TEMPLATES) {
  const label = document.createElement("label");
  label.className = "tpl";
  const input = Object.assign(document.createElement("input"), { type: "radio", name: "template", value: t.id, className: "sr-only" });
  const thumb = document.createElement("canvas");
  thumb.className = "tpl-thumb"; thumb.setAttribute("aria-hidden", "true");
  renderCard(thumb, { ...card, template: t.id }, { scale: 0.2, textOn: false });
  const name = Object.assign(document.createElement("span"), { className: "tpl-name", textContent: t.name });
  const note = Object.assign(document.createElement("span"), { className: "tpl-note", textContent: t.note });
  label.append(input, thumb, name, note);
  tplGrid.append(label);
}
const seg = $("type-seg");
for (const id of TYPE_IDS) {
  const label = document.createElement("label");
  label.className = "seg-opt";
  const input = Object.assign(document.createElement("input"), { type: "radio", name: "type", value: id, className: "sr-only" });
  const span = Object.assign(document.createElement("span"), { textContent: TYPES[id].name });
  span.style.fontFamily = id === "sans" ? "var(--font-sans)" : "var(--font-serif)";
  if (id === "italic") span.style.fontStyle = "italic";
  label.append(input, span);
  seg.append(label);
}
const chips = $("chips");
// Up to three extra suggestions that belong to the chosen design (for example "Happy Diwali"); hidden for designs without any.
// Every suggestion is a headline plus one matching message. Choosing it fills both fields, and both stay editable.
function applySuggestion(sug, note) {
  $("headline").value = sug.headline; $("message").value = sug.message;
  dirty = true; $("fill-note").textContent = note || ""; // an explicit choice: switching design afterwards will not replace it
  update({ animate: false });
}
const makeChip = (sug) => {
  const b = Object.assign(document.createElement("button"), { type: "button", className: "chip", hidden: true });
  b.addEventListener("click", () => applySuggestion(b._sug, "Headline and message filled in. Change either one however you like."));
  chips.append(b);
  return b;
};
const designChips = [0, 1, 2].map(makeChip);
for (const sug of HEADLINE_PRESETS) {
  const b = makeChip(); b.hidden = false; b.textContent = sug.headline; b._sug = sug;
}
$("headline").value = card.headline; $("message").value = card.message;
$("headline").maxLength = LIMITS.headline; $("message").maxLength = LIMITS.message; $("to").maxLength = LIMITS.to; $("from").maxLength = LIMITS.from;

// ---- Rendering ----
let raf = 0, blobVersion = 0, cached = null;
function readForm() {
  return cleanCard({
    template: document.querySelector('input[name="template"]:checked')?.value,
    type: document.querySelector('input[name="type"]:checked')?.value,
    headline: $("headline").value, message: $("message").value, to: $("to").value, from: $("from").value,
  }, TEMPLATE_IDS, TYPE_IDS);
}
function syncControls() {
  document.querySelector(`input[name="template"][value="${card.template}"]`).checked = true;
  document.querySelector(`input[name="type"][value="${card.type}"]`).checked = true;
}
function update({ animate = false } = {}) {
  card = readForm();
  cancelAnimationFrame(raf);
  raf = requestAnimationFrame(() => {
    const plan = renderCard(canvas, card);
    const tooLong = plan.head.clipped || plan.body.clipped;
    $("msg-count").textContent = `${[...$("message").value].length} of ${LIMITS.message} characters${tooLong ? ". Too long for this design: shorten the headline or message." : ""}`;
    $("msg-count").classList.toggle("warn", tooLong);
    canvas.setAttribute("aria-label", `Your card: ${card.headline || "no headline"}${card.message ? ". " + card.message : ""}`);
    if (animate && !prefersReducedMotion() && canvas.animate) {
      canvas.animate([{ opacity: 0.2, transform: "translateY(10px) scale(0.985)" }, { opacity: 1, transform: "none" }], { duration: 520, easing: "cubic-bezier(0.32, 0.72, 0, 1)" });
    }
    blobVersion++; cached = null;
    if (!$("hold-panel").hidden) refreshHold();
  });
  $("msg-count").textContent = `${[...$("message").value].length} of ${LIMITS.message} characters`;
  const suggested = TEMPLATES.find((t) => t.id === card.template)?.suggestions || [];
  designChips.forEach((b, i) => { b.hidden = !suggested[i]; if (suggested[i]) { b.textContent = suggested[i].headline; b._sug = suggested[i]; } });
  chips.querySelectorAll(".chip").forEach((c) => c.setAttribute("aria-pressed", String(c.textContent === card.headline)));
}
// Picking a design fills in its first headline and message, unless the user has already typed their own words.
let dirty = false;
for (const id of ["headline", "message"]) $(id).addEventListener("input", () => { dirty = true; $("fill-note").textContent = ""; });
document.querySelectorAll('input[name="template"]').forEach((i) => i.addEventListener("change", () => {
  const t = TEMPLATES.find((x) => x.id === i.value);
  if (!dirty) {
    const sug = t?.suggestions?.[0] || HEADLINE_PRESETS[0];
    $("headline").value = sug.headline; $("message").value = sug.message;
    $("fill-note").textContent = t?.suggestions ? "Headline and message filled in for this design. Change either one however you like." : "";
  }
  update({ animate: true });
}));
document.querySelectorAll('input[name="type"]').forEach((i) => i.addEventListener("change", () => update()));
["headline", "message", "to", "from"].forEach((id) => $(id).addEventListener("input", () => update()));
syncControls(); update({ animate: false });

// ---- Saving ----
function getBlob() {
  if (cached && cached.version === blobVersion) return cached.promise;
  const version = blobVersion;
  const promise = new Promise((resolve) => canvas.toBlob((b) => resolve(b), "image/png"));
  cached = { version, promise };
  return promise;
}
function celebrate() { const spot = $("confetti-spot"); confettiBurst(spot); setTimeout(() => spot.replaceChildren(), 2600); }

$("download-btn").addEventListener("click", async () => {
  await rafDone();
  const blob = await getBlob();
  if (!blob) { say("Your browser could not make the picture. Try the Show image button."); return; }
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement("a"), { href: url, download: fileName(card) });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 15000);
  say(`Saved ${fileName(card)} to your downloads. On an iPhone it goes to the Files app; use Share or save to Photos, or the Show image button, to put it in Photos.`);
  celebrate();
});

const probe = typeof File === "function" ? new File([new Blob(["x"])], "card.png", { type: "image/png" }) : null;
const canShareFiles = !!(probe && navigator.canShare && navigator.canShare({ files: [probe] }));
if (canShareFiles) $("share-img-btn").hidden = false;
$("share-img-btn").addEventListener("click", async () => {
  await rafDone();
  const blob = await getBlob();
  if (!blob) { say("Your browser could not make the picture. Try the Show image button."); return; }
  const file = new File([blob], fileName(card), { type: "image/png" });
  try {
    await navigator.share({ files: [file], title: card.headline || "My card" });
    say("Shared. In the share sheet, choose Save Image to keep it in Photos.");
    celebrate();
  } catch (err) {
    if (err && err.name === "AbortError") return; // the person closed the sheet
    say("The share sheet did not open. Use the Show image button, or Download PNG.");
    showHold(true);
  }
});

let holdUrl = "";
async function refreshHold() {
  const blob = await getBlob();
  if (!blob) return;
  if (holdUrl) URL.revokeObjectURL(holdUrl);
  holdUrl = URL.createObjectURL(blob);
  $("hold-img").src = holdUrl;
}
async function showHold(open) {
  const panel = $("hold-panel"), btn = $("show-img-btn");
  panel.hidden = !open; btn.setAttribute("aria-expanded", String(open));
  btn.textContent = open ? "Hide the image" : "Show image";
  if (open) { await rafDone(); await refreshHold(); panel.focus({ preventScroll: true }); panel.scrollIntoView({ block: "nearest", behavior: prefersReducedMotion() ? "auto" : "smooth" }); }
}
$("show-img-btn").addEventListener("click", () => showHold($("hold-panel").hidden));
$("print-btn").addEventListener("click", () => { say("Opening the print dialog. Choose A4 or Letter; the card fits one page."); window.print(); });

function rafDone() { return new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); }
