# Kalleh Ice Cream — Immersive 3D Showcase (concept)

An unofficial, Persian (RTL) interactive product experience for Kalleh's ice cream range, built with Three.js.
**Live:** https://kalleh-icecream-showcase.vercel.app

<img src="docs/demo.gif" width="100%">

**Not affiliated with Kalleh.** Product names, descriptions and packaging images come from [kalleh.com](https://kalleh.com/product-category/icecream/); the 3D models, floating ingredients and scene art are made for this project.

## What's inside
- **One travelling 3D product** — the selected pack leaves the hero carousel, flips through a pinned story, pulls its ingredients into a vortex and lands on its own product card.
- **Packaging → 3D** — each official PNG becomes real geometry: alpha → distance field → puffed wrapper / cylinder cup, and true six-sided cartons (`src/three/packaging.js`).
- **Procedural ingredients** — instanced almonds, chocolate, pistachio, mulberries, pineapple, citrus, ice… (`src/three/ingredients.js`).
- Pose of the 3D object is derived every frame from DOM anchors, so 3D and layout stay locked on any screen (`src/journey.js`).

## Run
```bash
npm install
npm run dev
```

## Font
The design uses **Ravi FaNum** (commercial, [fontiran.com](https://fontiran.com)). The font files are **not** included in this repo.
With a license, put `RaviFaNum-{Regular,Medium,Bold,Black,ExtraBlack}.woff2` in `public/fonts/`; otherwise the page falls back to Tahoma.

Design & development: [Hamzeh](https://hamzeh.framer.ai/?utm_source=kalleh-icecream-showcase&utm_medium=referral)
