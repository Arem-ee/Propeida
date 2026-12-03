# Propeida ad compositions

Isolated Remotion package for marketing videos. Nothing here is imported by the Next.js app.

## Frame

- **16:10, 2560 × 1600, 30 fps** — MacBook Air M1 native aspect, landscape, for all platforms.
- `Awareness` composition: 300 frames (10 seconds), three copy-driven scenes with burned-in captions.

## Commands

```bash
cd ads
npm install
npm run studio   # visual editor
npm run render   # writes out/awareness.mp4
```

Remotion tries to download its own headless Chrome, which this machine cannot reach. Pass the installed Chrome explicitly:

```bash
npx remotion render src/index.ts Awareness out/awareness-16x10.mp4 \
  --browser-executable="C:\Program Files\Google\Chrome\Application\chrome.exe"
```

Use the same flag for `remotion still`.

## Editing copy

Edit `awarenessProps` in `src/Awareness.tsx`, or pass props to the composition. Fields: `hook`, `turn`, `promise`, `cta`, `url`.

## Assets

`public/fonts/` and `public/mascot/` are copies from the main app. The mascot SVGs have their full-canvas cream background path removed so they sit cleanly on the paper background. Re-strip that path if you recopy them from `public/mascot/`.

`out/` and `node_modules/` are gitignored.
