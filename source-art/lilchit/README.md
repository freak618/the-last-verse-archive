# Lil Chit

## Playable (b125)

Sheets uploaded 2026-12-16: sheet_A.png (punch/kick/special/ultra), sheet_B.png (idle/walk/jump/block), sheet_C.png (hit/knockdown/victory).

    build_fighter.py --id lilchit --a sheet_A.png --b sheet_B.png --c sheet_C.png --out out/ --no-auto-size

The automatic size fix misfired (sheet C had 1 measurable head, and it shrank A twice); built with --no-auto-size, then checked by eye: A 0.985, B 1.03 of idle head size. A stray white mark under the last knockdown pose in sheet C was left out. Portrait: portrait_soon.webp (her Coming Soon portrait; no original uploaded). Added to FEM_IDS. Tour stage: alley.

lilchit_b125_lossless.webp + lilchit_b125.json are the final lossless sheet and atlas. Name, title, stats and moves kept from the Coming Soon entry.
