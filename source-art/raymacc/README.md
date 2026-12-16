# raymacc (playable b127)

Sheets uploaded 2026-12-16: sheet_A.png (punch/kick/special/ultra), sheet_B.png (idle/walk/jump/block), sheet_C.png (hit/knockdown/victory). File names did not always match the fighter; matched by the art against portrait_soon.webp.

    build_fighter.py --id raymacc --a sheet_A --b sheet_B --c sheet_C --out out/   (auto size fix --sheet-scale C=0.950)

Then rescale_poses.py --scale victory=1.06.
Portrait: portrait_soon.webp (Coming Soon portrait). Tour stage: nu_studio. Projectile: energy (was bass).

raymacc_b127_lossless.webp + raymacc_b127.json are the final lossless sheet and atlas. Name, title, stats and moves kept from the Coming Soon entry.
