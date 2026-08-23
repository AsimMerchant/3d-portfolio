# Asim Merchant — 3D portfolio

A production-focused portfolio built around one interaction metaphor: a reference pulse moving from embedded timing through coordinated systems, application software, and AI-assisted engineering.

## Run locally

```bash
npm install
npm run dev
```

Create the production build with:

```bash
npm run build
```

## Architecture

- React + Vite for the semantic site and interactive MRP case study
- Blender-authored Master Clock asset with named mechanical assemblies and a reproducible generation script
- React Three Fiber / Three.js for scroll choreography, camera splines, mechanism motion, lighting, and post-processing
- CSS-only device and receipt illustration for a lightweight, responsive flagship-project walkthrough
- Deferred WebGL bundle, capped device pixel ratio, off-screen render suspension, reduced-motion mode, and a semantic SVG no-WebGL fallback

Rebuild the web-ready GLB after installing Blender with:

```bash
blender --background --python scripts/build-master-clock.py
```

Design exploration, the selected design contract, and the copy-paste Variant brief live under [`design/`](design/).
