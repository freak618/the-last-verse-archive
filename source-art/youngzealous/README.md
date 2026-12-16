# Young Zealous (Coming Soon, b109)

portrait_original.png is the user's portrait. The game uses it trimmed and fitted to 1300 px as assets/soon_youngzealous.webp and soon_youngzealous-s.webp.


## Playable (b125)

Sheets uploaded 2026-12-16: sheet_A.png (punch/kick/special/ultra), sheet_B.png (idle/walk/jump/block), sheet_C.png (hit/knockdown/victory).

    build_fighter.py --id youngzealous --a sheet_A.png --b sheet_B.png --c sheet_C.png --out out/  (auto size fix: --sheet-scale C=0.877)

Then rescale_poses.py --scale victory=1.14. Portrait: portrait_original.png. Tour stage: club.

youngzealous_b125_lossless.webp + youngzealous_b125.json are the final lossless sheet and atlas. Name, title, stats and moves kept from the Coming Soon entry.
