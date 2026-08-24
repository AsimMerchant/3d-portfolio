# Asim Merchant — 3D portfolio

A production-focused portfolio built around one interaction idea: a field of independent timing elements that couple, phase-lock, briefly lose a group to an offline block, and recover — the synchronisation problem that runs through the work itself.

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
- A Kuramoto coupled-oscillator field of 416 instanced elements, integrated in its mean-field form so the per-frame cost is linear in element count; scroll drives coupling strength, and the live order parameter is shown on screen
- React Three Fiber / Three.js for the field, per-chapter camera stations, lighting, and post-processing
- The camera holds still inside each chapter and travels only between them, so element behaviour is never read against a moving viewpoint
- CSS-only device and receipt illustration for a lightweight, responsive flagship-project walkthrough
- Deferred WebGL bundle, capped device pixel ratio, off-screen render suspension, a reduced-motion mode that presents the locked field at rest, and a semantic SVG no-WebGL fallback

The field needs no authored asset — its geometry is instanced primitives and its behaviour is the simulation.

Design exploration, the selected design contract, and the copy-paste Variant brief live under [`design/`](design/).
