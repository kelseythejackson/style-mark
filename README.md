# Brand Gradient

Make a flowing gradient from 3–5 brand colors, check it behind your real text, then export it as PNGs or drop-in code.

```bash
npm install
npm run dev      # http://localhost:5180
npm run build
```

## The app: one stage, three views

The live art runs edge to edge. Panels are glass on top of it; the art never moves when you switch views.

- **Black text safe** (on by default, switch in the Light column): the renderer lifts anything too dark, brightening in the same hue first, so dark text (#1B1E2B) gets at least 4.5 : 1 (WCAG AA) anywhere on the art. It applies to the live preview, PNG exports and exported code alike.
- **Edit**: the bench. Palette as a spectrum rail, plus Shape, Light and Motion settings. The style picker sits with Shape:
  - **Ribbon**: twisting bands of light over a background.
  - **Mesh**: soft, full-bleed color fields.
  - **Flow**: a moving liquid surface (swells, chop, tilt toward a hazy horizon).
  - **Ripple**: rings spreading from one to three drops.
  - **Particles**: shiny beads orbiting a tilted ring, packed into a clump on one side and thinning out on the other. Density, Bead size and Scatter shape the ring, Tilt leans it back, and it draws over its own background color.

  Flow and Ripple color the surface from troughs (first color) to crests, and the last color is the horizon haze. The lightly veiled area outside the frame is not exported.
- **In context**: the frame becomes a placement (website hero, social card, square post, story) with your brand text on the live art. Each text layer gets a WCAG contrast reading, taken from the pixels behind it and reported as its lowest over the last 10 s of motion. Large text (24 px and up at full export size) needs 3 : 1, other text 4.5 : 1. **Fix automatically** (the default) keeps every layer passing: for each layer it keeps your text color if it reads, else tries a stronger one (black or white), then the opposite color. When the art behind a layer is both too dark for black and too light for white, the layer switches between black and white across the text, following the art behind each part of it live, so every part passes. It never adds a background. **Check only** shows the raw readings with manual fixes (a scrim, or the other text color).
- **Outputs**: live previews of each export crop, downloads (single PNGs or a .zip with 4K), embed code, and a share link.
- **Hide panels** leaves only the art, with a small pill to bring the panels back.

## How rendering works

One WebGL2 fragment shader draws over a full-screen triangle (see `src/engine/runtime.js`). The renderer composes around a frame (`setFrame`), so the framed part of the full-bleed stage matches an export at that aspect ratio exactly, and the art simply continues outside it.

`runtime.js` is plain JS with no dependencies. The app imports it, and the code exporter inlines the same file (`?raw`), so exported code matches the preview.

## Layout

```
src/
  engine/       runtime.js (+ .d.ts), types.ts (params, placements, brand text), contrast.ts, color.ts, thumbnail.ts
  store/        Zustand store, persisted to localStorage (look, presets, framing, placement, brand text)
  components/
    Stage/      GradientCanvas (full-bleed renderer), TopBar (glass, view switch), ArtPill
    Bench/      EditBench, SpectrumRail, NeedleSlider, ParameterColumns, StartFrom
    Context/    ContextView (placement preview, contrast pins, text-layer list, text editor), layers.ts
    Export/     OutputsSheet, PNG + zip export, codegen for React / Web Component / CSS
    Presets/    share links (#p=… base64 params)
```

## Built in

- Respects `prefers-reduced-motion` (a still frame) and `prefers-reduced-transparency` (solid panels instead of glass).
- Caps frame rate at 30 fps and device pixel ratio at 1; pauses when the tab is hidden or the canvas is off-screen.
- Falls back to a CSS gradient when WebGL2 is unavailable (in the app and in exported code).
- Validates share links and localStorage before use.
