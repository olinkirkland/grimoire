# Bold font report (#72)

**Status: code-only analysis. No browser measurements were done** (the browser pane was not approved for this run).
The causes below are therefore hypotheses ranked by likelihood, not confirmed findings. Section 5 lists the exact
checks that would confirm or reject them. No code, styles, fonts or config were changed.

## 1. Symptom

At some browser zoom levels, bold text (`<strong>`, `font-weight: bold` headings and labels) looks larger than the
regular text next to it, although both have the same CSS font size.

## 2. How fonts are set up (identical in `client/` and `legacy/client/`)

- **Loading:** `client/src/assets/scss/variables.scss:2-4` pulls three families with `@import url(https://fonts.googleapis.com/css2?...&display=swap)`:
  Oleo Script Swash Caps (400, 700), Arvo (400/700, plus italics) and Alegreya SC (400, 700). There is no local
  `@font-face`, no bundled font file, no `font-synthesis`, no `font-size-adjust`, no `font-variation-settings`.
- **Families:** `--display: 'Oleo Script Swash Caps', serif` and `--body: 'Arvo', serif` (`variables.scss:7-8`).
  Alegreya SC is imported but used only by the legacy sheet (`legacy/client/src/components/sheet/CharacterSheet.vue:103`);
  the new client imports it and never uses it.
- **Weights:** Arvo is a static family with separate Regular and Bold files, not a variable font. Bold text uses the
  real Arvo 700 face when it has loaded. Oleo Script Swash Caps 400/700 are also separate static files.
- **Size:** `reset.scss:19` sets `html { font-size: 62.5% }` (1rem = 10px). `styles.scss:1-5` sets
  `* { font-family: var(--body); font-size: 1.6rem }`, so every element, `<strong>` included, gets exactly
  16px at 100% zoom. Headings are reset to 1.6rem (`styles.scss:19-28`); `h3` is 2.4rem and bold (`:30-35`).
- **Bold sources:** UA default for `<strong>` (`bolder`), plus explicit `font-weight: bold` in
  `CharacterCard.vue:132`, `CrucibleCard.vue:91`, `PlusMinusList.vue:97`, `CreationRail.vue:54`, `JsonInspector.vue:180`.
  None of them sets a font size different from its parent, so a size mismatch is not authored in CSS.
- `tailwind.css:12` clears Tailwind's `--font-weight-*`, so utilities do not change weights.

**Legacy:** same `variables.scss` imports, same `62.5%` root and the same `* { font-size: 1.6rem }`
(`legacy/client/src/assets/scss/reset.scss:19`, `styles.scss:3`). Legacy should therefore show the same effect;
unverified.

## 3. Likely causes

1. **Bold is a different font file with different metrics (most likely).** Arvo Bold has heavier strokes and wider
   advances than Arvo Regular, and its glyphs fill more of the em box (larger apparent x-height and cap height).
   At identical `font-size` a slab serif's bold face reads larger. This is by design of the typeface, but it is most
   visible at small sizes (this app uses 1.2rem labels and 1.6rem body) and with `text-transform: uppercase` on bold labels.
2. **Per-face glyph snapping at fractional zoom sizes.** `1.6rem` at 110% zoom is 17.6px, at 125% 20px, at 90% 14.4px.
   Renderers (especially Windows DirectWrite or GDI-style hinting and Chrome's font-size rounding for hinted
   text) may round hinted glyph heights to whole pixels per face. Regular and Bold are different files with different
   hinting, so one can round up while the other rounds down, which gives a one-pixel size jump on one face only,
   at specific zoom levels. This matches the "only at certain zoom levels" symptom best. The 62.5% root does not cause
   it by itself (10px at 100%), but it makes every rem size a fractional pixel value once zoom is not 100%.
3. **Web-font swap and subsetting.** `display=swap` shows the generic `serif` fallback until Arvo loads, and Google serves
   Arvo as per-weight, per-unicode-range files. If the Bold file loads later or a glyph falls outside the served
   subset, bold runs can render with a fallback serif (different x-height) while regular runs use Arvo. This would show
   at any zoom, so it is unlikely to explain a zoom-only symptom, but it can mix with cause 2.
4. **Faux bold: ruled out as the default case, still possible.** If the 700 face failed to load (blocked CDN, offline)
   the browser would synthesize bold by smearing the regular glyphs, which widens text and looks larger.
   `font-synthesis` is not set, so synthesis is allowed. The page also depends on the Google Fonts CDN being reachable.

## 4. Fix options (not applied)

| Option                               | What                                                                                                                                                                                                                       | Trade-offs                                                                                                                                                                             |
| ------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A. Self-host the fonts               | Bundle Arvo and Oleo as local `@font-face` (woff2, `font-display: swap`) via `@fontsource` or files in `client/src/assets`.                                                                                                | Removes CDN, subset and swap surprises (cause 3, 4) and works offline; adds files and a dependency (needs approval). Does not by itself fix per-face rounding (cause 2).               |
| B. Stop relying on bold for emphasis | Use Regular weight plus colour, small caps or a different family for emphasis, or a bold face designed to match (e.g. a variable font such as a family with a `wght` axis, so both weights share one hinting and metrics). | Removes the size jump at the source; changes the look (Arvo is only static) and needs a design decision. Best done in the design-system pass.                                          |
| C. Tune rendering                    | `font-synthesis: none` (never fake bold, so a missing face is visible), `text-rendering: geometricPrecision` or `optimizeLegibility`, and/or `font-size-adjust` on bold elements to cap its apparent size.                 | Cheap and reversible; `geometricPrecision` can reduce per-face snapping but is browser-dependent and can blur text; `font-size-adjust` support is uneven and has to be tuned per face. |

Suggested order: confirm with section 5, then A plus C's `font-synthesis: none`, and decide B with the restyle.

## 5. Checks still to do (needs a browser)

Use `npm run dev` in `client/` and note the browser, OS and display scale (the symptom may depend on them).
For zoom levels 80, 90, 100, 110, 125, 150 and 175%:

1. Put a regular span and a bold span of the same text side by side (e.g. in `CharacterCard`). Record
   `getComputedStyle().fontSize` and `fontWeight` for both (expect equal sizes), and `getBoundingClientRect()`
   height and width for both.
2. Check `document.fonts`: which Arvo faces are `loaded`, and `document.fonts.check('700 16px Arvo')`.
   Confirm in the Network tab that the Arvo Bold file was fetched and that bold text is not using `serif`.
3. Render canvas `measureText` for `16px Arvo` and `700 16px Arvo` (`actualBoundingBoxAscent`, `fontBoundingBoxAscent`)
   to compare the two faces' metrics directly, and again at the zoomed pixel sizes (14.4, 17.6, 20, 24px).
4. Screenshot a zoomed line with both weights; compare cap height in pixels.
5. Repeat once with the fonts blocked or offline to see the synthetic-bold look (cause 4).
6. Repeat in a second browser (Chrome vs Firefox) and in `legacy/client/` to confirm it is the same there.

Result reading: equal computed sizes with unequal rect heights at only some zooms means cause 2; unequal at every zoom
means cause 1; a `serif` or synthetic bold means cause 3 or 4.
