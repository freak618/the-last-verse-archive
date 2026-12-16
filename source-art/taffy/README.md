# Taffy

## Playable (b126)

Sheets uploaded 2026-12-16 (their file names were mixed up with other fighters; matched by the art): sheet_A.png (punch/kick/special/ultra), sheet_B.png (idle/walk/jump/block), sheet_C.png (hit/knockdown/victory).

    build_fighter.py --id taffy ... --green-art --sheet-scale A=0.984 --no-auto-size   (lime dreads need --green-art)

--green-art leaves a lime fringe on orange fire/aura, so a second build without it was made and its orange pixels were copied in where the green-art build was green-dominant and the plain build was strongly orange (r > 1.6 g, r - b > 110). Then rescale_poses.py --scale victory=1.06 on the merged sheet. Portrait: portrait_soon.webp (Coming Soon portrait). Tour stage: midway.

taffy_b126_lossless.webp + taffy_b126.json are the final lossless sheet and atlas. Name, title, stats and moves kept from the Coming Soon entry.
