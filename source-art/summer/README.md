# Summer (b147)
Rainbow hair (has real green), clown paint, red/black stripes. Built as id `clowngirl`, renamed to `summer` (atlas keys sed-rewritten).
- Two builds, same scales, `--sheet-scale A=0.944 --sheet-scale C=1.05 --no-auto-size` (effective A 0.966, C 0.933):
  normal, and `--green-art --key 20,35`. Auto check found no head matches on C and left it ~5% small (victory_0 447 vs idle 463); C=1.05 gives victory_0 469 (1.013x idle).
- green_merge.py: frames differ in size between the builds, so the green-art frame is placed by anchor offset. Plantman colour rule plus g<=200 and g-max(r,b)<=80; special frames only take pixels in the top 28% (hair), so the blast keeps no green.
- Portrait: user's second PNG (portrait.png, 864x1152, already transparent) via cut_portrait.py. portrait_first.png was the first one sent.
- Known: special_2 blast ends in a straight edge, as drawn.
- Roster: proj hellfire, aura #ff5a3c, tour stage sunsetbeach (Sonava Beach). Moves/title/line are Claude placeholders.
