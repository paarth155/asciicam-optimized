# AGENTS.md — ASCIIcam Architecture

## Project: ASCIIcam
Single-page, fully client-side ASCII art live camera web app.  
Stack: Vanilla HTML + CSS + JavaScript. No bundler, no framework. All dependencies from CDN.

---

## 1. INPUT LAYER
- Request webcam via `navigator.mediaDevices.getUserMedia({ video: true })`
- Pipe stream into a hidden `<video>` element
- Show permission splash screen until access is granted
- Display fallback message if permission denied

## 2. FRAME CAPTURE
- `requestAnimationFrame` loop targeting ~30 fps
- `drawImage(video)` onto an offscreen `<canvas>` sized to match character grid
- Read pixel data with `getImageData()`

## 3. ASCII CONVERTER
- Downsample pixel grid to `columns × rows` based on density slider (default: 80 cols)
- Brightness per cell: `(r*0.299 + g*0.587 + b*0.114)`
- Character ramps:
  - **Classic**: ` .:-=+*#%@`
  - **Blocks**: `  ░▒▓█`
  - **Matrix**: ` .:+*#@01`
  - **Braille**: subset of braille characters
- **Invert toggle**: flip brightness→character mapping
- **Edge detect toggle**: Sobel filter pass before ASCII mapping
- **Color mode**: preserve dominant hue per cell via CSS `color` on `<span>`

## 4. OUTPUT RENDERER
- Render to a `<pre>` tag for monochrome mode
- In color mode, each character = `<span style="color: hsl(h,s%,l%)">`
- **Download TXT**: plain-text dump of current frame
- **Download PNG**: `html2canvas` (CDN) snapshots the `<pre>` and triggers download

## 5. UI LAYOUT
- **Splash screen**: camera permission request with ASCII noise preview
- **Status bar** (top): SYS status, FPS counter, clock
- **Nav bar**: ASCIICAM brand + LIVE_FEED link
- **Main viewport**: `<pre id="asciiOutput">` fills the viewport area
- **Side panel** (desktop): CHAR_RAMP radio group, density slider, processing toggles
- **Floating toolbar** (bottom): density slider, color/invert toggles, PNG/TXT buttons
- **Mobile bottom nav**: condensed controls

### Controls
| Control | Type | Range/Options | Default |
|---------|------|---------------|---------|
| Density | Slider | 40–160 | 80 |
| Color | Toggle | on/off | off |
| Invert | Toggle | on/off | off |
| Ramp | Radio | classic/blocks/matrix/braille | classic |
| Edge Detect | Toggle | on/off | off |
| Download PNG | Button | — | — |
| Download TXT | Button | — | — |

## 6. CDN DEPENDENCIES
- Google Fonts: Space Grotesk, Material Symbols Outlined
- html2canvas: `https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js`

## 7. CONSTRAINTS
- All CDN imports via cdnjs.cloudflare.com, cdn.jsdelivr.net, or esm.sh only
- No API keys, no backend, fully client-side
- Must work in Chrome (primary) and Firefox
- Target 30 fps, degrade gracefully on slow devices
- 0px border-radius everywhere (terminal aesthetic)
- Design system: "The Kinetic Terminal" — see `stitch_asciicam_live_studio/terminal_velocity/DESIGN.md`

## 8. FILE STRUCTURE
```
ascii/
├── index.html          # Single-page app entry
├── style.css           # Vanilla CSS (converted from Stitch Tailwind)
├── app.js              # All application logic
├── AGENTS.md           # This file
└── stitch_asciicam_live_studio/   # Original Stitch exports (reference only)
```
