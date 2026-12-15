# Slayin Sylbo (id sylvo, b122; renamed b124)

Uploaded 2026-12-15 (attack sheet file name: Sylvia_Rogers-attack-sheet-solo-fed.png). First put on hold, then made playable the same day.

- sheet_A.png: punch / kick / special / ultra (4x4)
- sheet_B.png: idle / walk / jump / block (4x4)
- sheet_C.png: hit / knockdown / victory (3x4)
- portrait.png: select-screen portrait (white background)

Built with:

    build_fighter.py --id sylvo --a sheet_A.png --b sheet_B.png --c sheet_C.png --out out/

The automatic size check rebuilt it with `--sheet-scale A=0.938` (sheet A came out ~6% big). The second special frame's fire blast is cut straight in the source sheet.

Roster: proj hellfire, aura #ffb347, tour stage conservatory. Title and move names are placeholders.
sylvo_b122_lossless.webp + sylvo_b122.json are the lossless sheet and atlas; the game uses sheets/sylvo-7db62472.webp (q95).
