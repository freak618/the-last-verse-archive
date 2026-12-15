# Madcounty (b118 redraw)

Uploaded 2026-12-15 as a replacement for his original sprites. Same id, name, stats and lines.

- sheet_A.jpg: punch / kick / special / ultra (4x4)
- sheet_B.jpg: idle / walk / jump / block (4x4)
- sheet_C.jpg: hit / knockdown / victory (3x4)
- portrait.png: select-screen portrait (white background)

Built with:

    build_fighter.py --id madcounty --a sheet_A.jpg --b sheet_B.jpg --c sheet_C.jpg --out out/

The automatic size check rebuilt it with `--sheet-scale C=1.049` (sheet C came out ~5% small). Final head sizes vs idle: A 1.012, B 1.006, C 1.003.

The special projectile changed from `bass` to `hellfire` (orange) to match the fireball in the new art.

madcounty_b118_lossless.webp + madcounty_b118.json are the lossless sheet and atlas; the game uses sheets/madcounty-80789ae7.webp (q95).
