# roggie (playable b127)

Sheets uploaded 2026-12-16: sheet_A.png (punch/kick/special/ultra), sheet_B.png (idle/walk/jump/block), sheet_C.png (hit/knockdown/victory). File names did not always match the fighter; matched by the art against portrait_soon.webp.

    build_fighter.py --id roggie --a sheet_A --b sheet_B --c sheet_C --out out/   (auto size fix --sheet-scale C=0.957)

Then rescale_poses.py --scale victory=1.10.
Portrait: portrait_soon.webp (Coming Soon portrait). Tour stage: marsh. Projectile: hellfire (was wisp).

roggie_b127_lossless.webp + roggie_b127.json are the final lossless sheet and atlas. Name, title, stats and moves kept from the Coming Soon entry.
