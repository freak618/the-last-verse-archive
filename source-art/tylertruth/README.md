# Tyler Truth (Coming Soon, b119)

portrait_original.png is the user's portrait (Tyler_Truth.png). The game uses it trimmed and fitted to 1300 px as assets/soon_tylertruth.webp and to 640 px as soon_tylertruth-s.webp (q95), stored in packs soon-b and soon-s (originals in pack-src/assets/).

Title, stats and move names are placeholders chosen at add time.


## Playable (b126)

Sheets uploaded 2026-12-16 (their file names were mixed up with other fighters; matched by the art): sheet_A.png (punch/kick/special/ultra), sheet_B.png (idle/walk/jump/block), sheet_C.png (hit/knockdown/victory).

    build_fighter.py --id tylertruth --a sheet_A.png --b sheet_B.png --c sheet_C.png --out out/   (auto size fix: --sheet-scale C=0.865)

Then rescale_poses.py --scale victory=1.14. Portrait: portrait_original.png. Tour stage: cabin.

tylertruth_b126_lossless.webp + tylertruth_b126.json are the final lossless sheet and atlas. Name, title, stats and moves kept from the Coming Soon entry.
