# Itty Bitty Immy (b146)
Built as id `newgirl`, then renamed to `immy` (atlas keys rewritten with sed; sheet unchanged).
- Build: `build_fighter.py --id newgirl --a A.jpg --b B.jpg --c C.jpg` (no extra flags). Auto size: A 0.989, C 0.877; SIZE CHECK OK (A 1.012, B 0.995, C 1.000). hit_3 445 vs idle 442.
- After build: despill.py (green outline -> neutral; olive glow rims on special/ultra_3 -> orange), then the semi-transparent ultra_3 / special_0-1 aura rim (alpha<220, warm) brightened so its brightest channel is 235.
- Portrait was on pure black: cut by flood-filling max(rgb)<=6 from the border (no hole removal: it punched the black jacket), alpha blurred 0.7.
- Known: special_2 blast ends in a straight edge, as drawn in the source sheet.
- Roster: proj hellfire, aura #e0442a, tour stage prisoncell (Cell Block 69).
