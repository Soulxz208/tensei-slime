RANGA - TENSEI SLIME CHIBI PIXEL ART ASSET PACK (32x32)
=======================================================
- Character: Ranga (Tempest Star Wolf)
- Base Frame Size: 32x32 px (1x) / 128x128 px (4x, Nearest Neighbor)
- Background: Transparent PNG (RGBA)
- Grid Layout: 4 columns x 9 rows

Row Index Map:
  Row 0: idle_side    (4 frames, 6 FPS, loop)
  Row 1: walk_side    (4 frames, 10 FPS, loop)
  Row 2: attack_side  (4 frames, 12 FPS, once - Black Lightning)
  Row 3: idle_front   (4 frames, 6 FPS, loop)
  Row 4: walk_front   (4 frames, 10 FPS, loop)
  Row 5: attack_front (4 frames, 12 FPS, once - Black Lightning)
  Row 6: idle_back    (4 frames, 6 FPS, loop)
  Row 7: walk_back    (4 frames, 10 FPS, loop)
  Row 8: attack_back  (4 frames, 12 FPS, once - Black Lightning)

Tips:
- Flip horizontally (scaleX = -1) on `*_side` animations for right-facing movement.
- Use `image-rendering: pixelated` (CSS) or `ctx.imageSmoothingEnabled = false` (HTML5 Canvas).
- Import `manifest.json` directly into your game loader or Claude code integration.
