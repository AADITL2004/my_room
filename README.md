# A little world of mine

An isometric pixel-art diorama of my room, built with Next.js, React Three Fiber and three.js.

Finished: a welcome screen, the room to explore, cards for every object, poster, book and record, time of day, light switches, sound, a found-things counter, and a text list of everything for keyboards, screen readers and devices without 3D.

**Adding your words:** fill in `src/config/captions.ts` (every object and poster is already listed by id; books and records use ids like `book-paper-towns` and `record-folklore`), then rebuild.

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # static site in ./out, ready for Vercel or any static host
```

`node tools/preview-export.mjs` copies `./out` to `./preview` with no file names starting with `_` (needed by some hosts). Build with `RELATIVE_ASSETS=1 npm run build` first so the assets load from any folder.

## Controls

- Drag to turn the room; walls facing you hide themselves.
- Scroll or pinch to zoom; ← → turn a quarter; + − zoom; R resets.
- Hover anything to see its name; click it to open its card (Esc closes).
- **List** opens a text list of everything; **Reset** returns to the first view.

## Where things live

| What | File |
| --- | --- |
| Room size, colours, every object's position, the camera, the book list | `src/config/room.config.ts` |
| Poster positions and sizes (made by `tools/cut_posters.py` from the wall photo) | `src/config/posters.json`, textures in `public/posters/` |
| Pixel look (low-res render) | `src/hooks/usePixelRatio.ts`, `src/app/globals.css` |
| Stepped "toon" shading and pixel textures | `src/materials/toon.ts` |
| Walls hiding when they face you | `src/objects/WallGroup.tsx` |
| Camera, zoom, keyboard | `src/components/RoomCamera/RoomCamera.tsx` |
| Hover labels | `src/components/InteractiveObject`, `src/components/ObjectTooltip` |
| Objects | `src/objects/*` (listed in `src/objects/registry.tsx`) |
| Books and records | `src/config/collection.ts` |
| Your words on each card | `src/config/captions.ts` |
| Outlines and pixel render | `src/components/RoomScene/PixelPipeline.tsx` |
| Mirror reflection | `src/objects/Mirror.tsx` |
| Cards and their action buttons | `src/components/ObjectDetailPanel/ObjectDetailPanel.tsx` |
| Time-of-day light presets | `src/lighting/timeOfDay.ts`, `src/components/RoomScene/Lights.tsx` |
| Sounds (all synthesised, no files) | `src/audio/sound.ts` |
