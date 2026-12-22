// Hand-verified tests for the pure card logic. Fake font: every character is 0.5 x font size wide.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { wrapLines, fitText, cleanCard, contrast, luminance, seeded, fileName, LIMITS, DEFAULT_CARD, HEADLINE_PRESETS } from "../layout.js";
import { TEMPLATES, TEMPLATE_IDS, TYPE_IDS, TYPES, fontString, swag, CARD_W, CARD_H, SAFE } from "../templates.js";

const fake = (text, size) => text.length * size * 0.5;

test("worked example 1: wrapLines breaks 'Hello brave new world' at 100px with 10px characters", () => {
  // width 100 = 10 chars. "Hello brave" is 11 chars (too wide), "brave new" is 9, "brave new world" is 15.
  assert.deepEqual(wrapLines("Hello brave new world", 100, 20, fake), ["Hello", "brave new", "world"]);
});

test("wrapLines keeps explicit line breaks and empty lines, and breaks a word wider than the box", () => {
  assert.deepEqual(wrapLines("ab\n\ncd", 100, 20, fake), ["ab", "", "cd"]);
  // 15-letter word, 10 chars fit: 10 + 5
  assert.deepEqual(wrapLines("abcdefghijklmno", 100, 20, fake), ["abcdefghij", "klmno"]);
  assert.deepEqual(wrapLines("", 100, 20, fake), [""]);
});

test("worked example 2: fitText picks 31px for 12 words of 'aaaa' in 300 x 120 (line height 1.2)", () => {
  // 4 words per line = 19 chars; fits 300px while 19 * 0.5 * s <= 300, i.e. s <= 31.57, so s = 31.
  // At 31: 3 lines * 37.2 = 111.6 <= 120. At 32: line of 4 words is 304 > 300, so 4 lines * 38.4 = 153.6 > 120.
  const text = Array(12).fill("aaaa").join(" ");
  const r = fitText(text, { maxWidth: 300, maxHeight: 120, maxSize: 40, minSize: 16, lineHeight: 1.2 }, fake);
  assert.equal(r.size, 31);
  assert.equal(r.lines.length, 3);
  assert.equal(r.clipped, false);
  assert.ok(Math.abs(r.height - 111.6) < 1e-9);
});

test("worked example 3: fitText keeps the max size when the text already fits, and clips at the min size", () => {
  const short = fitText("Hi", { maxWidth: 300, maxHeight: 120, maxSize: 40, minSize: 16, lineHeight: 1.2 }, fake);
  assert.equal(short.size, 40);
  // 100 'a' words at 16px: chars per line = floor(300 / 8) = 37 -> 7 words per line (34 chars), 15 lines; room for floor(60 / 19.2) = 3 lines
  const long = fitText(Array(100).fill("aaaa").join(" "), { maxWidth: 300, maxHeight: 60, maxSize: 40, minSize: 16, lineHeight: 1.2 }, fake);
  assert.equal(long.size, 16);
  assert.equal(long.lines.length, 3);
  assert.equal(long.clipped, true);
  assert.equal(fitText("   ", { maxWidth: 300, maxHeight: 60, maxSize: 40, minSize: 16 }, fake).lines.length, 0);
});

test("contrast: black on white is 21:1, same colour is 1:1", () => {
  assert.ok(Math.abs(contrast("#000000", "#FFFFFF") - 21) < 1e-9);
  assert.equal(contrast("#336699", "#336699"), 1);
  assert.ok(Math.abs(luminance("#FFFFFF") - 1) < 1e-12);
});

test("every template text colour has at least 4.5:1 against every background colour behind the text", () => {
  for (const t of TEMPLATES) {
    for (const bg of t.palette.bg) {
      assert.ok(contrast(t.palette.text, bg) >= 4.5, `${t.id} text on ${bg}`);
      assert.ok(contrast(t.palette.soft, bg) >= 4.5, `${t.id} soft on ${bg}`);
    }
  }
});

test("eight templates with unique ids, names and seeds; three type styles with a {s} size slot", () => {
  assert.equal(TEMPLATES.length, 8);
  assert.equal(new Set(TEMPLATE_IDS).size, 8);
  assert.equal(new Set(TEMPLATES.map((t) => t.name)).size, 8);
  assert.equal(new Set(TEMPLATES.map((t) => t.seed)).size, 8);
  assert.deepEqual(TYPE_IDS, ["serif", "sans", "italic"]);
  for (const id of TYPE_IDS) assert.match(fontString(id, "head", 40.4), /40px/);
  assert.ok(Object.values(TYPES).every((t) => t.head.includes("{s}") && t.body.includes("{s}")));
});

test("card size is 4:5 and the text safe area sits inside it", () => {
  assert.equal(CARD_W / CARD_H, 4 / 5);
  assert.ok(SAFE.x > 0 && SAFE.y > 0 && SAFE.x + SAFE.w < CARD_W && SAFE.y + SAFE.h < CARD_H);
});

test("swag: ends on the line, middle sags by the full amount", () => {
  assert.deepEqual(swag(0, 100, 10, 40, 0), { x: 0, y: 10 });
  assert.deepEqual(swag(0, 100, 10, 40, 1), { x: 100, y: 10 });
  assert.deepEqual(swag(0, 100, 10, 40, 0.5), { x: 50, y: 50 });
});

test("cleanCard enforces limits, strips control characters from one-line fields and falls back on bad ids", () => {
  const c = cleanCard({ template: "nope", type: "wild", headline: "  Happy\n  Holidays \t", message: "x".repeat(500), to: "A".repeat(99), from: "  Sam  " }, TEMPLATE_IDS, TYPE_IDS);
  assert.equal(c.template, "starlight");
  assert.equal(c.type, "serif");
  assert.equal(c.headline, "Happy Holidays");
  assert.equal(c.message.length, LIMITS.message);
  assert.equal(c.to.length, LIMITS.to);
  assert.equal(c.from, "Sam");
  assert.equal(cleanCard({ message: "a\r\nb\n\n\n\n\nc\n\n" }, TEMPLATE_IDS, TYPE_IDS).message, "a\nb\n\nc"); // CRLF fixed, blank runs collapse, ends trimmed
  assert.equal(cleanCard({ message: "1\n2\n3\n4\n5\n6\n7\n8\n9\n10" }, TEMPLATE_IDS, TYPE_IDS).message, "1\n2\n3\n4\n5\n6\n7"); // at most 7 lines
  assert.equal(cleanCard(null, TEMPLATE_IDS, TYPE_IDS).headline, "");
});

test("defaults and presets obey the limits and use only neutral wording", () => {
  assert.ok(DEFAULT_CARD.headline.length <= LIMITS.headline && DEFAULT_CARD.message.length <= LIMITS.message);
  assert.ok(HEADLINE_PRESETS.length >= 5 && HEADLINE_PRESETS.every((h) => h.headline.length <= LIMITS.headline && h.message.length > 0 && h.message.length <= LIMITS.message));
  assert.deepEqual(HEADLINE_PRESETS[0], { headline: DEFAULT_CARD.headline, message: DEFAULT_CARD.message }); // default card = first suggestion
  assert.ok(!/christmas|hanukkah|diwali|kwanzaa|easter/i.test(HEADLINE_PRESETS.map((h) => h.headline + " " + h.message).join(" "))); // generic chips stay neutral; holiday headlines belong to their design
});

test("seeded random is repeatable, different per seed and inside [0, 1)", () => {
  const a = seeded(11), b = seeded(11), c = seeded(12);
  const sa = [a(), a(), a()], sb = [b(), b(), b()], sc = [c(), c(), c()];
  assert.deepEqual(sa, sb);
  assert.notDeepEqual(sa, sc);
  assert.ok(sa.every((v) => v >= 0 && v < 1));
});

test("fileName: ASCII slug, apostrophes dropped, empty headline handled", () => {
  assert.equal(fileName({ template: "garland", headline: "Season's Greetings!" }), "card-garland-seasons-greetings.png");
  assert.equal(fileName({ template: "evergreen", headline: "" }), "card-evergreen.png");
  assert.ok(fileName({ template: "lanterns", headline: "x".repeat(200) }).length <= 5 + 8 + 1 + 40 + 4);
});

test("config: gift 8 is Card Studio, warm skin, accent #B02A52", () => {
  const cfg = JSON.parse(readFileSync(new URL("../series-config.json", import.meta.url), "utf8"));
  const g = cfg.gifts.find((x) => x.n === 8);
  assert.equal(g.slug, "card-studio");
  assert.equal(g.skin, "warm");
  assert.equal(g.accent, "#B02A52");
});

test("the app source has no network calls, no remote fonts and no innerHTML on user text", () => {
  for (const f of ["app.js", "render.js", "layout.js", "templates.js"]) {
    const src = readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
    assert.ok(!/fetch\(|XMLHttpRequest|sendBeacon|@font-face|https?:\/\/(?!www\.w3\.org)/.test(src.replace(/\/\/.*$/gm, "")), `${f} makes a network request or loads a remote font`);
    assert.ok(!/innerHTML\s*=/.test(src), `${f} uses innerHTML`);
  }
});

test("designs that suggest headlines: one message each, unique, within limits, at most three", () => {
  for (const t of TEMPLATES) if (t.suggestions) {
    assert.ok(t.suggestions.length >= 1 && t.suggestions.length <= 3, t.id);
    assert.equal(new Set(t.suggestions.map((x) => x.headline)).size, t.suggestions.length, t.id);
    for (const x of t.suggestions) {
      assert.ok(x.headline.length <= LIMITS.headline && !HEADLINE_PRESETS.some((p) => p.headline === x.headline), `${t.id} ${x.headline}`);
      assert.ok(x.message.length > 0 && x.message.length <= LIMITS.message, `${t.id} ${x.headline} message`);
    }
  }
  assert.deepEqual(TEMPLATES.filter((t) => t.suggestions).map((t) => t.id), ["christmas", "hanukkah", "fireworks", "kwanzaa", "diwali"]);
});
