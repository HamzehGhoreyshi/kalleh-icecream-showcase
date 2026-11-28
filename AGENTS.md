First read ~/Desktop/AI/ai-os/AGENTS.md

# AGENTS.md — kalleh-products-landing-concept

Project summary: `~/Desktop/AI/ai-os/10_context/projects/kalleh-products-landing-concept.md`. Local folder renamed 2026-11-28; GitHub repo, Vercel project and live URL still use `kalleh-icecream-showcase`.

## This project
- What it is: Persian RTL immersive 3D showcase of Kalleh ice creams (experiment). Official names/copy/images from kalleh.com.
- Tech stack: Vite + vanilla JS, three, gsap, lenis, Ravi FaNum (public/fonts, commercial — owned by Hamzeh). `src/journey.js` = travelling 3D product; `src/three/packaging.js` = PNG → 3D pack; `src/data.js` = official product data.
- How to run it: `npm run dev` (port 5181).
- How to deploy it: `vercel deploy --prod --yes` in this folder (uploads local `public/fonts`; `.vercelignore` keeps them in). Repo: github.com/HamzehGhoreyshi/kalleh-icecream-showcase (public). Git auto-deploys are off (vercel.json) — a push alone never publishes.
- Record promo video: `npm run build && npx vite preview --port 5190` then `node tools/record.mjs master.mp4` (deterministic 60fps, 2160×1350, virtual clock). Exports made from master with ffmpeg.
- Rules: never invent product claims; keep the 'unofficial concept' note and the portfolio link in the footer; never commit `public/fonts/` (Ravi is commercial).
