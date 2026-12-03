<div align="center">
  <img src="public/banner.svg" alt="DotShade Banner" width="100%" />

  <p align="center">
    <a href="https://nextjs.org"><img src="https://img.shields.io/badge/Next.js_16-000000?style=flat-square&logo=next.js&logoColor=white" alt="Next.js 16" /></a>
    <a href="https://react.dev"><img src="https://img.shields.io/badge/React_19-20232a?style=flat-square&logo=react&logoColor=61dafb" alt="React 19" /></a>
    <a href="https://www.typescriptlang.org"><img src="https://img.shields.io/badge/TypeScript_7-3178c6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" /></a>
    <a href="https://www.khronos.org/webgl/"><img src="https://img.shields.io/badge/WebGL_2.0-GLSL-990000?style=flat-square" alt="WebGL 2.0" /></a>
    <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-3f3f46?style=flat-square" alt="License" /></a>
  </p>

  <p align="center">
    Browser-based dithering for images, video, webcams, and procedural patterns.
  </p>
</div>

## Dither methods

| Method | Implementation | Target |
| :--- | :--- | :--- |
| **Ordered** | WebGL2, GLSL ES 3.00 fragment shader | Bayer, halftone, crosshatch and noise patterns on images, video, webcam and procedural sources, hardware accelerated on every modern browser |
| **Diffusion** | Web Worker, 2D canvas `ImageData` | Error diffusion (Atkinson, Floyd-Steinberg, etc.) on still images |

### One grid, any resolution

The dither grid is defined relative to the output, not to screen pixels: a given **Pixel Size** always produces the same number of cells across the long side of the image. A phone preview, a 4K monitor, a 4× export and the Diffusion method all show the same grid, so a shared style link looks the same on every machine.

### Exports

- **Image** (PNG / WebP / JPEG) at 1×, 2× or 4× the source resolution, rendered offscreen. Larger sizes add detail; they never change the look.
- **Video** (MP4 / WebM). Uploaded clips are re-rendered frame by frame with their audio kept, and don't need to play back. Procedural patterns are rendered at exact time steps. Webcam is captured live as WebM.
- **GIF** from procedural patterns, uploaded clips (from the playhead) or the webcam.

Exports can be cancelled, and closing the dialog cancels them too.

---

## Algorithms

### Ordered Dithering & Screening
- **Bayer Matrices**: `2x2`, `4x4`, `8x8`, `16x16` threshold arrays
- **Halftone Dot Screen**: Rotatable dot-screen raster with angle (`0°-360°`) and frequency controls
- **Crosshatch**: Dual diagonal etching lines
- **Clustered Dot**: Coarse newsprint-style matrix
- **Noise**: High-frequency white noise dither

### Error Diffusion
- **Floyd-Steinberg (1976)**: 4-neighbor spatial error distribution
- **Atkinson (1984)**: Bill Atkinson's 6-neighbor 3/4 diffusion used in MacPaint
- **Sierra-3 & Sierra Lite**: 3-line and 2-line balanced diffusion filters
- **Burkes**: 7-neighbor filter with smooth tonal transitions
- **Stucki**: 12-neighbor filter tuned for edge preservation
- **Jarvis-Judice-Ninke**: 12-neighbor smoothing matrix

---

## Getting Started

### Requirements
- Node.js 20+
- pnpm (recommended) or npm / yarn

### Installation

```bash
git clone https://github.com/SoulDev07/DotShade.git
cd DotShade
pnpm install
```

### Development

```bash
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

Tooling uses [Biome](https://biomejs.dev) for formatting and linting:

```bash
pnpm lint        # Biome check (lint + format check)
pnpm lint:fix    # apply Biome safe fixes
pnpm format      # Biome format check
pnpm format:fix  # apply Biome formatting
pnpm typecheck   # tsc --noEmit
```

### Build

```bash
pnpm build
pnpm start
```

---

## Tech Stack

- **Framework**: Next.js 16
- **UI**: React 19, Tailwind CSS v4
- **Rendering**: WebGL2 (GLSL), Canvas 2D in a Web Worker
- **Video**: [`mediabunny`](https://mediabunny.dev) (WebCodecs)
- **Icons**: Phosphor Icons

---

## License

This project is licensed under the [MIT License](LICENSE).

