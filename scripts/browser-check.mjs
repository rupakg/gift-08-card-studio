// Optional local browser check (not run in CI): drives headless Chrome over the DevTools protocol.
// Usage: node --experimental-websocket scripts/browser-check.mjs [outDir]
// Checks layout at 320/375/414/768/1100, footer/badge/hub link, 8 templates drawn, text fit on worst-case input, PNG download (real file),
// share-sheet path (stubbed), press-and-hold image, print to PDF on A4 and Letter (1 page), keyboard, XSS text, reduced motion and same-origin requests.
// Screenshots and the downloaded PNG/PDFs go to outDir.
import http from "node:http";
import { readFileSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { extname, join, normalize } from "node:path";
import { spawn, spawnSync } from "node:child_process";

const CONFIG = JSON.parse(readFileSync("series-config.json", "utf8"));
const CHROME = process.env.CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const out = process.argv[2] || join(process.env.TMPDIR || "/tmp", "cs-out");
mkdirSync(out, { recursive: true });
const MIME = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png", ".svg": "image/svg+xml" };
const root = process.cwd();
const requests = [];
const server = http.createServer((req, res) => {
  requests.push(req.url);
  const p = normalize(decodeURIComponent(req.url.split("?")[0])).replace(/^(\.\.[/\\])+/, "");
  const file = join(root, p === "/" ? "index.html" : p);
  if (!file.startsWith(root) || !existsSync(file)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { "content-type": MIME[extname(file)] || "application/octet-stream" }); res.end(readFileSync(file));
}).listen(0);
const BASE = `http://localhost:${server.address().port}/`;
const chrome = spawn(CHROME, ["--headless=new", "--remote-debugging-port=9338", "--no-first-run", "--user-data-dir=" + join(process.env.TMPDIR || "/tmp", "cs-chrome-" + Date.now()), "about:blank"], { stdio: "ignore" });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let tab;
for (let i = 0; i < 50 && !tab; i++) { try { tab = (await (await fetch("http://localhost:9338/json")).json()).find((t) => t.type === "page"); } catch { await sleep(200); } }
const ws = new WebSocket(tab.webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0; const pending = new Map();
const pageErrors = [];
ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.method === "Runtime.exceptionThrown") pageErrors.push(d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text); if (d.id && pending.has(d.id)) { pending.get(d.id)(d); pending.delete(d.id); } };
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (expr) => { const r = await send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true }); if (r.result.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails.exception?.description || r.result.exceptionDetails)); return r.result.result.value; };
const open = async (url) => { await send("Page.navigate", { url: "about:blank" }); await sleep(100); await send("Page.navigate", { url }); await sleep(700); };
const size = (w, h = 800, mobile = w < 600) => send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 2, mobile });
const shot = async (name, full = false) => { await ev("window.scrollTo(0,0)"); await sleep(150); const r = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: full }); writeFileSync(join(out, name + ".png"), Buffer.from(r.result.data, "base64")); };
await send("Page.enable"); await send("Runtime.enable");
let fails = 0;
const check = (ok, msg) => { console.log((ok ? "ok   " : "FAIL ") + msg); if (!ok) fails++; };

import { readdirSync, rmSync } from "node:fs";
const NOHSCROLL = `document.documentElement.scrollWidth <= window.innerWidth`;
const SMALLTAPS = `[...document.querySelectorAll("button:not([hidden]), summary, input:not(.sr-only):not([hidden]), textarea, .tpl, .seg-opt, .chip")].filter(e => e.offsetParent && e.getBoundingClientRect().height > 0 && e.getBoundingClientRect().height < 43.5).map(e => e.id || e.className || e.tagName)`;
const setv = (id, v) => ev(`(() => { const e = document.getElementById(${JSON.stringify(id)}); e.value = ${JSON.stringify(v)}; e.dispatchEvent(new Event("input", { bubbles: true })); })()`);
const settle = () => sleep(250);
const pngSize = (buf) => ({ w: buf.readUInt32BE(16), h: buf.readUInt32BE(20), sig: buf.subarray(0, 8).toString("hex") });
// A fixed probe of the card: how many pixels differ from the top-left background colour inside the text safe area.
const INK = `(() => { const c = document.getElementById("card-canvas"); const d = c.getContext("2d").getImageData(130, 250, 820, 850).data; const bg = [d[0], d[1], d[2]]; let n = 0; for (let i = 0; i < d.length; i += 16) if (Math.abs(d[i] - bg[0]) + Math.abs(d[i + 1] - bg[1]) + Math.abs(d[i + 2] - bg[2]) > 120) n++; return n; })()`;

await open(BASE); await sleep(300); if (pageErrors.length) { console.log(pageErrors); process.exit(1); }
for (const w of [320, 375, 414, 768, 1100]) {
  await size(w, 900); await open(BASE);
  check(await ev(NOHSCROLL), `${w}px: no horizontal scroll`);
  const small = await ev(SMALLTAPS); check(small.length === 0, `${w}px: tap targets >= 44px ${JSON.stringify(small)}`);
  await setv("headline", "A really very long headline that keeps going and going until sixty"); await setv("message", "x".repeat(10) + " " + "word ".repeat(55)); await setv("to", "Alexandria-Montgomery Featherstonehaugh"); await setv("from", "Bartholomew-Wellington Featherstone");
  await settle();
  check(await ev(NOHSCROLL), `${w}px: no horizontal scroll with worst-case text`);
  const fs = await ev(`Math.min(...[...document.querySelectorAll("input:not(.sr-only), select, textarea")].filter(e => e.offsetParent).map(t => parseFloat(getComputedStyle(t).fontSize)))`);
  check(fs >= 16, `${w}px: input font >= 16px (${fs})`);
  const box = await ev(`(() => { const r = document.getElementById("card-canvas").getBoundingClientRect(); return { w: r.width, h: r.height, inside: r.left >= 0 && r.right <= innerWidth }; })()`);
  check(box.inside && Math.abs(box.h / box.w - 1.25) < 0.01, `${w}px: preview inside the screen, 4:5 (${Math.round(box.w)} x ${Math.round(box.h)})`);
  await shot(`w${w}`, true);
}
await size(375, 800); await open(BASE);
check(await ev(`document.querySelector(".site-footer").textContent.includes(${JSON.stringify(CONFIG.disclaimer)})`), "footer shows the disclaimer constant");
check(await ev(`!!document.querySelector(".site-footer a[href*='opensource.org']") && document.querySelector(".badge").textContent === "Gift 8" && [...document.querySelectorAll(".site-footer a")].some(a => a.textContent === "All the gifts" && a.href === ${JSON.stringify(CONFIG.hubUrl)})`), "footer: MIT link, Gift 8 badge (no total), hub link");
check(await ev(`[...document.querySelectorAll(".site-footer a")].every(a => a.target === "_blank" && a.rel.includes("noopener"))`), "footer links open in a new tab with noopener");
check(await ev(`document.title.includes("Card Studio") && document.getElementById("app-title").textContent === "Card Studio"`), "title");
check(await ev(`[...document.querySelectorAll("input, textarea")].filter(e => e.offsetParent || e.classList.contains("sr-only")).every(e => (e.labels && e.labels.length) || e.getAttribute("aria-label"))`), "every input has a label");
check(await ev(`document.querySelectorAll("#tpl-grid input").length === 8 && document.querySelectorAll("#type-seg input").length === 3 && document.querySelectorAll(".chip").length >= 5`), "8 designs, 3 type styles, headline chips");
const c0 = await ev(`(() => { const c = document.getElementById("card-canvas"); return [c.width, c.height]; })()`);
check(c0[0] === 1080 && c0[1] === 1350, "canvas is 1080 x 1350");

// Each template draws something different and the text is drawn on top of it.
const sums = [];
for (const id of ["starlight", "garland", "lanterns", "christmas", "hanukkah", "fireworks", "kwanzaa", "diwali"]) {
  await ev(`document.querySelector('input[name="template"][value="${id}"]').click()`); await settle();
  const sum = await ev(`document.getElementById("card-canvas").toDataURL().length`); sums.push(sum);
  const ink = await ev(INK); check(ink > 200, `${id}: text drawn in the safe area (${ink} ink samples)`);
  const artInk = await ev(`(async () => { const { renderCard } = await import("./render.js"); const c = document.createElement("canvas"); renderCard(c, { template: "${id}", type: "serif" }, { textOn: false }); const d = c.getContext("2d").getImageData(130, 250, 820, 850).data; const bg = [d[0], d[1], d[2]]; let n = 0; for (let i = 0; i < d.length; i += 16) if (Math.abs(d[i] - bg[0]) + Math.abs(d[i + 1] - bg[1]) + Math.abs(d[i + 2] - bg[2]) > 120) n++; return n; })()`);
  check(!["starlight", "lanterns", "hanukkah", "fireworks", "kwanzaa", "diwali"].includes("${id}") || artInk < 20, `${id}: art stays out of the text safe area (${artInk} stray samples)`);
  const chipTxt = await ev(`[...document.querySelectorAll("#chips .chip:not([hidden])")].map((c) => c.textContent)`);
  check((id !== "diwali" || chipTxt.includes("Shubh Deepavali")) && (["starlight", "garland", "lanterns"].includes(id) ? chipTxt.length === 6 : chipTxt.length === 9), `${id}: headline chips ${JSON.stringify(chipTxt.length)}`);
  const w = await ev(`document.getElementById("card-canvas").toDataURL("image/png").split(",")[1]`); writeFileSync(join(out, `card-${id}.png`), Buffer.from(w, "base64"));
}
check(new Set(sums).size === 8, "the eight templates produce eight different images");

// Every suggested headline and message fits every design's text area in every type style without clipping.
const sugFit = await ev(`(async () => { const { planText } = await import("./render.js"); const { TEMPLATES } = await import("./templates.js"); const { HEADLINE_PRESETS } = await import("./layout.js"); const ctx = document.createElement("canvas").getContext("2d");
  const all = [...HEADLINE_PRESETS, ...TEMPLATES.flatMap((t) => t.suggestions || [])]; const bad = [];
  for (const sug of all) for (const type of ["serif", "sans", "italic"]) { const plan = planText(ctx, { type, ...sug, to: "A friendly name", from: "Another name" }); if (plan.head.clipped || plan.body.clipped || plan.total > 850) bad.push(sug.headline + "/" + type); }
  return { n: all.length, bad }; })()`);
check(sugFit.bad.length === 0, `all ${sugFit.n} suggested headline + message pairs fit unclipped in every type style ` + JSON.stringify(sugFit.bad));
// Picking a design fills in its headline and message; typed words are left alone; chips fill both fields.
await ev(`document.querySelector('input[name="template"][value="starlight"]').click()`); await settle();
await ev(`document.querySelector('input[name="template"][value="diwali"]').click()`); await settle();
check(await ev(`document.getElementById("headline").value`) === "Happy Diwali" && (await ev(`document.getElementById("message").value`)).startsWith("May the festival of lights"), "choosing Diwali Diyas fills its headline and message");
await ev(`[...document.querySelectorAll(".chip")].find((c) => c.textContent === "Shubh Deepavali").click()`); await settle();
check((await ev(`document.getElementById("message").value`)).includes("Deepavali"), "a design chip fills its matching message too");
await ev(`(() => { const m = document.getElementById("message"); m.value = "My own words."; m.dispatchEvent(new Event("input", { bubbles: true })); })()`);
await ev(`document.querySelector('input[name="template"][value="hanukkah"]').click()`); await settle();
check(await ev(`document.getElementById("message").value`) === "My own words.", "switching design keeps words the user typed");
await ev(`[...document.querySelectorAll(".chip")].find((c) => c.textContent === "Thank You").click()`); await settle();
check((await ev(`document.getElementById("message").value`)).startsWith("Thank you for your kindness"), "a generic chip fills headline and message");
await ev(`document.querySelector('input[name="template"][value="starlight"]').click()`); await settle();
check(await ev(`document.getElementById("headline").value`) === "Thank You", "after a chip, switching design keeps the chosen words (not overwritten)");

// Worst-case text stays inside the safe area and does not clip.
const worst = await ev(`(async () => { const { planText } = await import("./render.js"); const { SAFE } = await import("./templates.js"); const ctx = document.createElement("canvas").getContext("2d");
  const out = [];
  for (const type of ["serif", "sans", "italic"]) { const plan = planText(ctx, { type, headline: "WARM WISHES WONDERFUL WINTER WEEKEND WALKS WITH WILLOW WOODS", message: ("Wonderful Wishes Whenever ".repeat(20)).trim().slice(0, 280), to: "T".repeat(40), from: "F".repeat(40) }); out.push([type, plan.total <= SAFE.h, plan.head.clipped, plan.body.clipped, Math.round(plan.total), plan.head.size, plan.body.size]); }
  return out; })()`);
check(worst.every((r) => r[1] && !r[2] && !r[3]), "capital-heavy 60-char headline, 280-char message and 40-char names fit the safe area for every type style: " + JSON.stringify(worst));
// Absurd input (280 capital Ws) cannot fit at the smallest size: the layout must stay inside the safe area and the UI must warn.
await setv("headline", "W".repeat(60)); await setv("message", "W".repeat(280)); await settle();
check(await ev(`document.getElementById("msg-count").classList.contains("warn") && document.getElementById("msg-count").textContent.includes("Too long")`), "unfittable text shows a visible 'too long' warning");
await setv("headline", "Hi"); await setv("message", "Short."); await settle();
check(await ev(`!document.getElementById("msg-count").classList.contains("warn")`), "warning clears when the text fits");
const widest = await ev(`(async () => { const { planText, makeMeasure } = await import("./render.js"); const { SAFE } = await import("./templates.js"); const ctx = document.createElement("canvas").getContext("2d");
  const plan = planText(ctx, { type: "sans", headline: "Season's Greetings and a very happy new year", message: "Thank you for a wonderful year", to: "", from: "Sam" });
  const m = makeMeasure(ctx, "sans", "head"); return plan.head.lines.every((l) => m(l, plan.head.size) <= SAFE.w); })()`);
check(widest, "headline lines never wider than the safe area");

// Empty fields: no crash, blank headline and message give a clean art-only card.
await setv("headline", ""); await setv("message", ""); await setv("to", ""); await setv("from", ""); await settle();
check(await ev(`document.getElementById("msg-count").textContent.startsWith("0 of")`) && pageErrors.length === 0, "empty card renders without errors");

// Back to a normal card for saving.
await ev(`document.querySelector('input[name="template"][value="garland"]').click()`);
await setv("headline", "Season's Greetings"); await setv("message", "Thinking of you.\nWarmly,"); await setv("from", "Sam"); await settle();

// Real download into outDir.
await send("Browser.setDownloadBehavior", { behavior: "allow", downloadPath: out });
for (const f of readdirSync(out)) if (f.endsWith(".png") && f.startsWith("card-garland-")) rmSync(join(out, f));
await ev(`document.getElementById("download-btn").click()`); await sleep(1500);
const dl = readdirSync(out).filter((f) => /^card-garland-seasons-greetings.*\.png$/.test(f) && !f.endsWith(".crdownload"));
check(dl.length === 1, "Download PNG saves card-garland-seasons-greetings.png: " + JSON.stringify(dl));
if (dl.length) { const info = pngSize(readFileSync(join(out, dl[0]))); check(info.sig === "89504e470d0a1a0a" && info.w === 1080 && info.h === 1350, `downloaded file is a real PNG, ${info.w} x ${info.h}`); }
check((await ev(`document.getElementById("img-status").textContent`)).includes("Saved card-garland-seasons-greetings.png"), "status tells the person what happened");

// Press-and-hold fallback.
await ev(`document.getElementById("show-img-btn").click()`); await sleep(500);
const hold = await ev(`(() => { const i = document.getElementById("hold-img"); return { shown: !document.getElementById("hold-panel").hidden, w: i.naturalWidth, h: i.naturalHeight, exp: document.getElementById("show-img-btn").getAttribute("aria-expanded"), focus: document.activeElement.id }; })()`);
check(hold.shown && hold.w === 1080 && hold.h === 1350 && hold.exp === "true" && hold.focus === "hold-panel", "Show image: 1080 x 1350 image, expanded, focus moved " + JSON.stringify(hold));
await setv("headline", "Warm Wishes"); await sleep(600);
const holdUrl1 = await ev(`document.getElementById("hold-img").src`);
check(holdUrl1.startsWith("blob:"), "held image refreshes after an edit");
await shot("hold", true);
await ev(`document.getElementById("show-img-btn").click()`);
check(await ev(`document.getElementById("hold-panel").hidden`), "hold panel closes");

// Share sheet path (stubbed: a real iPhone must test the real sheet).
await send("Page.addScriptToEvaluateOnNewDocument", { source: `navigator.canShare = (d) => !!(d && d.files && d.files.length); navigator.share = async (d) => { window.__shared = { names: d.files.map((f) => f.name), types: d.files.map((f) => f.type), sizes: d.files.map((f) => f.size), title: d.title }; };` });
await open(BASE); await sleep(300);
check(await ev(`!document.getElementById("share-img-btn").hidden`), "Share or save to Photos button shows when the browser can share files");
await ev(`document.getElementById("share-img-btn").click()`); await sleep(800);
const shared = await ev(`window.__shared`);
check(shared && shared.types[0] === "image/png" && shared.sizes[0] > 5000 && /^card-starlight-happy-holidays\.png$/.test(shared.names[0]), "share sheet receives one PNG file: " + JSON.stringify(shared));

// Keyboard: arrow keys move through the designs; chips work with Enter.
await ev(`document.querySelector('input[name="template"]:checked').focus()`);
const key = (k, code) => send("Input.dispatchKeyEvent", { type: "keyDown", text: k === "Enter" ? "\r" : undefined, key: k, code, windowsVirtualKeyCode: code === "ArrowRight" ? 39 : 13 }).then(() => send("Input.dispatchKeyEvent", { type: "keyUp", key: k, code, windowsVirtualKeyCode: code === "ArrowRight" ? 39 : 13 }));
await key("ArrowRight", "ArrowRight"); await sleep(200);
check(await ev(`document.querySelector('input[name="template"]:checked').value`) === "garland", "arrow key moves to the next design");
await ev(`[...document.querySelectorAll(".chip")].find((c) => c.textContent === "Happy New Year").focus()`); await key("Enter", "Enter"); await sleep(300);
check(await ev(`document.getElementById("headline").value`) === "Happy New Year", "headline chip works from the keyboard");
check(await ev(`(() => { document.querySelector('input[name="template"]:checked').focus(); const l = document.querySelector(".tpl:has(input:checked)"); return getComputedStyle(l).outlineStyle !== "none" || getComputedStyle(l).outlineWidth !== "0px"; })()`), "focused design shows a visible focus ring");

// XSS: markup typed into a field is drawn as text, never parsed.
await setv("headline", `<img src=x onerror="window.__pwn=1">`); await setv("message", `<script>window.__pwn=1<\/script>`); await settle();
check(await ev(`!window.__pwn && !document.querySelector("img[src='x']")`), "markup in fields is not executed");

// Print: one page on A4 and Letter.
await setv("headline", "Happy Holidays"); await setv("message", "Wishing you warmth, rest and good company this season."); await setv("from", "Sam"); await settle();
await size(1100, 900);
await send("Emulation.setEmulatedMedia", { media: "print" });
for (const [name, w, h] of [["a4", 8.27, 11.69], ["letter", 8.5, 11]]) {
  const r = await send("Page.printToPDF", { paperWidth: w, paperHeight: h, marginTop: 0.47, marginBottom: 0.47, marginLeft: 0.47, marginRight: 0.47, printBackground: true });
  const pdf = Buffer.from(r.result.data, "base64"); writeFileSync(join(out, `print-${name}.pdf`), pdf);
  const pages = (pdf.toString("latin1").match(/\/Type\s*\/Page[^s]/g) || []).length;
  check(pages === 1 && pdf.length > 20000, `print ${name}: one page, ${Math.round(pdf.length / 1024)} KB`);
}
const printVis = await ev(`({ header: getComputedStyle(document.querySelector(".site-header")).display, controls: getComputedStyle(document.querySelector(".studio-controls")).display, actions: getComputedStyle(document.querySelector(".actions")).display, canvasW: Math.round(document.getElementById("card-canvas").getBoundingClientRect().width / 96 * 25.4) })`);
check(printVis.header === "none" && printVis.controls === "none" && printVis.actions === "none" && printVis.canvasW === 190, "print view shows only the card (190 mm wide): " + JSON.stringify(printVis));
await send("Emulation.setEmulatedMedia", { media: "" });

// Reduced motion: no running animations, no confetti, still fully usable.
await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] }); await open(BASE); await sleep(300);
await ev(`document.querySelector('input[name="template"][value="lanterns"]').click(); document.getElementById("download-btn").click()`); await sleep(1200);
check(await ev(`document.getAnimations().filter(a => a.playState === "running" && a.effect && a.effect.getComputedTiming().iterations !== 1).length === 0 && document.querySelectorAll(".fx-confetti-piece").length === 0`), "reduced motion: no looping animations, no confetti");
await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "no-preference" }] });
// Normal motion: confetti appears after a download (capped) and only uses transform/opacity animations.
await open(BASE); await sleep(300);
await ev(`document.getElementById("download-btn").click()`); await sleep(400);
const pieces = await ev(`document.querySelectorAll(".fx-confetti-piece").length`); check(pieces > 0 && pieces <= 60, "confetti after saving, capped at 60: " + pieces);
await sleep(2800); check(await ev(`document.querySelectorAll(".fx-confetti-piece").length`) === 0, "confetti removed afterwards");

await size(1100, 900); await open(BASE); await shot("desktop");
check(await ev(`performance.getEntriesByType("resource").every((e) => e.name.startsWith(location.origin))`), "all resources are same-origin");
check(pageErrors.length === 0, "no page errors " + JSON.stringify(pageErrors));
check(requests.every((u) => u.startsWith("/")), "only same-origin requests: " + requests.length);
console.log(fails ? `${fails} FAILED` : "all browser checks passed");
chrome.kill(); server.close(); process.exit(fails ? 1 : 0);
