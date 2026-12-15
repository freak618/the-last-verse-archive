# Baked Spud (playable, b113)

The user sent two B sheets, each with only 3 rows:
- sheet_B1.jpg: jump-ish (stance, squat, squat, stance) / walk / block
- sheet_B2.jpg: idle (3 stances + a squat) / mixed (stride, stance, jump tuck, landing squat) / block

sheet_B_combined.png puts them in 4 rows: B2 idle, B1 walk, B2 mixed, B2 block. Built with
  build_fighter.py --b sheet_B_combined.png --rows B=idle,walk,mix,block --fill jump=idle:2,mix:2,mix:2,mix:3 --fill idle=idle:0,idle:1,idle:3,idle:1
bakedspud_lossless.webp is the built sheet; portrait_original.png is her portrait (Coming Soon since b108), stand.png its cut-out.

## b114 size fix

Rebuilt with the same command plus `--sheet-scale A=1.08 --sheet-scale C=0.869` (punch/kick sheet and hit/victory sheet matched to her idle head size).
