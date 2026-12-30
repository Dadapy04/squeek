# Squeek Extract visual upgrade

## Starting point

At `793a8b9`, `index.html` loads `src/extract/boot.ts` and `extract.css`. The
delve uses Canvas 2D in `view.ts`, cached rooms in `tilesets.ts`, and the
hamster rig in `pose.ts`. The other Vite entries have separate renderers.
Keep the 60 Hz simulation in `sim.ts` and `clock.ts`, the save schema, input
coordinates, wheel feed, and ranked run rules independent of graphic quality.

## Review sequence

| Stage | Change | What to check |
| --- | --- | --- |
| 1 | Bound high-DPI rendering and share the quality budget with effects. Offer a local battery saver. | A 3× phone stays within a one-megapixel field buffer. A short spike cannot trigger repeated reallocations. |
| 2 | Bake distinct stone, timber, roots, spores, hive, metal, silk and ember detail into the rooms. | No seams while scrolling. Doorways, enemies and ore stand out on all seven floors. |
| 3 | Light the floor around the player and active sources. Ground actors and loot with shadows. | The light follows movement. Attack warnings, hazards, and extraction markers remain legible. |
| 4 | Smooth motion between ticks and time particles independently of display refresh. | Compare 30, 60 and 120 Hz. Crossing a door clears trails. Reduced motion suppresses shake. |
| 5a | Frame the title with an illustrated mine and a persistent start action. | Check tap, Enter, language, fullscreen, and the first frame with reduced motion. |
| 5b | Put character gear and stash choices ahead of account controls at base. | Inspect equipment, confirm a sale, visit the workshop, and start a guest run. |
| 5c | Present floor objectives, carried loot, boss health and extraction progress during play. | Check the information against run state. Keep the map, joystick, attack and pickup targets accessible. |

## Release checks

Use Node 22, `npm ci`, `npm test`, and `npm run build`. Compare the main entry
and loaded assets against the starting build. Exercise both languages at
667×320, 844×390, 932×430 and desktop size. Check portrait rotation and safe
areas. Compare the built-in `window.__npcsExtract.frameWork()` after 240 active
frames in the same room. It measures JavaScript work only. Check frame pacing,
heat and touch response on real phones before shipping.
