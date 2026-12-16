# Vile Omen (Coming Soon, b120)

portrait_original.png is the user's portrait (Vile_Omen.png). The game uses it trimmed and fitted to 1300 px as assets/soon_vileomen.webp and to 640 px as soon_vileomen-s.webp (q95), stored in packs soon-b and soon-s (originals in pack-src/assets/).

Title, stats and move names are placeholders chosen at add time.


## Playable (b125)

Sheets uploaded 2026-12-16: sheet_A.png (punch/kick/special/ultra), sheet_B.png (idle/walk/jump/block), sheet_C.png (hit/knockdown/victory).

    build_fighter.py --id vileomen --a sheet_A.png --b sheet_B.png --c sheet_C.png --out out/  (auto size fix: --sheet-scale A=1.040 C=0.960)

Then rescale_poses.py --scale victory=1.08 (victory poses drawn small). The olive shadow behind his arm in victory 1 is in the source art. Portrait: portrait_original.png. Tour stage: killroom.

vileomen_b125_lossless.webp + vileomen_b125.json are the final lossless sheet and atlas. Name, title, stats and moves kept from the Coming Soon entry.
