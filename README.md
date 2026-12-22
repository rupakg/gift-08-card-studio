# Card Studio (Gift 8)

![Card Studio preview](og/og.png)

Pick one of eight original designs (each one fills in a suggested headline and message that you can change), write your own headline, a message and an optional To and From, then save the card as a 1080 x 1350 PNG or print it on one A4 or Letter page. Free, MIT licensed, provided as-is.

Part of the Playing Santa: Gifts Unwrapped series. Find every gift at the [Gifting Apps Hub](https://playing-santa-hub.vercel.app/).

Try it: [Card Studio](https://gift-08-card-studio.vercel.app/)

**Nothing you type is saved or sent anywhere.** No accounts, ads, tracking or network calls. The card is drawn in your browser with the Canvas API.

## How to use

1. Under **Step 1, Choose a design**, pick one of the eight designs: Starlight, Paper Garland, Lanterns, Christmas Tree, Hanukkah Lights, New Year Fireworks, Kwanzaa Candles or Diwali Diyas (arrow keys move between them). The headline and message fill in for the design; change them however you like.
2. Under **Step 2, Write your words**, type a **Headline** (or tap an idea such as "Warm Wishes"), a **Message** (up to 280 characters, line breaks allowed), and optionally **To** and **From**. Choose a **Type style**: Classic serif, Clean sans or Soft italic.
3. Watch the card in **Step 3, Preview and save**. If the text is too long for the design, a warning appears under the message.
4. Press **Download PNG** to save the picture. On an iPhone it lands in the Files app.
5. To put it in Photos on a phone, press **Share or save to Photos** (shown when your browser can share files) and choose Save Image. If that button is missing or fails, press **Show image**, then press and hold the picture and choose Save Image or Add to Photos.
6. Press **Print card** to print: only the card is printed, 190 mm wide, on one A4 or Letter page.

## Stack

Plain HTML, CSS and ES modules plus Canvas 2D. No dependencies, no build step, no backend, no third-party scripts, no API keys. System fonts only (nothing bundled, nothing downloaded). No storage: the card lives in memory.

## Run it

```
python3 -m http.server 9008   # then open http://localhost:9008 (ES modules need http, not file://)
npm test                      # text wrapping and fitting, limits, contrast, file names (node:test, Node 20+)
npm run lint
npm run build                 # repo check: LICENSE, README, disclaimer, no third-party scripts, key scan
node --experimental-websocket scripts/browser-check.mjs [outDir]   # optional: needs Google Chrome
```

## How it works

- `layout.js` is pure logic with no DOM: `wrapLines`, `fitText` (largest whole font size that fits a box), `cleanCard` (limits), WCAG `contrast`, a seeded random generator and `fileName`. Tests use a fake font where every character is half the font size wide, so wrapping and fitting are hand-checkable.
- `templates.js` draws each design with Canvas calls (gradients, paths, circles). A seeded random generator keeps stars and confetti in the same place every time. `SAFE` is the text area every design keeps mostly clear.
- `render.js` lays out and draws headline, divider, message and signature, shrinking text to fit.
- `app.js` wires the form, keeps the PNG ready for saving, and handles download, share sheet, press-and-hold and print.

## Real iPhone test (author step, not done by the builder)

Safari on an iPhone, on the deployed URL:
1. Pick each design, type a headline and message, check the preview matches what you typed.
2. Tap **Download PNG**: confirm the download prompt, open Files, Downloads, and confirm a 1080 x 1350 picture opens.
3. Tap **Share or save to Photos**: in the share sheet choose Save Image, confirm it appears in Photos.
4. Tap **Show image**, press and hold the picture, choose Add to Photos or Save Image, confirm it appears in Photos.
5. Rotate to landscape and back; confirm no sideways scrolling and that taps are easy.
6. Optional: Print card, choose a printer or Save as PDF, confirm one page.
Also try Android Chrome and one desktop browser.

## Open Graph

`og/og.png` is an original 1200 x 630 image (source `og/og.svg`, rendered with `rsvg-convert -w 1200 -h 630 og/og.svg -o og/og.png`). Its tags point at https://gift-08-card-studio.vercel.app/

## Attributions

- All artwork (the eight card designs: Starlight, Paper Garland, Lanterns, Christmas Tree, Hanukkah Lights, New Year Fireworks, Kwanzaa Candles and Diwali Diyas, hero sparkles, favicon, OG image) is original, drawn in code for this project and released under the MIT license with the app.
- Fonts: none bundled. The card and the page use fonts already on your device (system and common serif stacks such as Iowan Old Style, Palatino, Georgia, system-ui). The look varies a little by device.
- No third-party code, images, icons, characters, brands or music. The designs cover several holidays and occasions, and the artwork is original.

## Limits

The card is a picture of what your device draws; fonts differ between devices. Very long text shrinks to a minimum size and a warning shows when it still does not fit. The Share sheet needs a browser that can share files (iOS Safari and Android Chrome can; many desktop browsers cannot, and then the button is hidden). Not yet tested on a real phone.

## License

MIT, see `LICENSE`. Hosting: Vercel (`*.vercel.app`).
