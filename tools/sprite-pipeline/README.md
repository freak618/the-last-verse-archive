# Sprite pipeline for The Last Verse

Turns a fighter's green-screen sheets into the game's sprite sheet and select-screen portrait, then puts them in the game.

Sheets (4 columns each): **A** punch / kick / special / ultra, **B** idle / walk / jump / block, **C** hit / knockdown / victory (3 rows).
Needs Python 3 with numpy, scipy and Pillow.

```
python3 build_fighter.py --id <id> --a A.jpg --b B.jpg --c C.jpg --out out/ [--green-art] [--special-from A2.jpg]
python3 cut_portrait.py portrait.jpg stand.png
python3 add_fighter.py --game <folder with index.html> --id <id> --sheet out/<id>_q95.webp --atlas out/<id>.json --stand stand.png [--row "<roster line>"] [--tour <stage id>]
```

- `--green-art`: the fighter has green in his art (slime, green skin), so green is only cleaned off edges.
- `--special-from`: a second A sheet; its special row and power-up frame are used.
- `--mirror knockdown:1,2`: flip frames drawn facing the wrong way (frames counted from 0). Check every row faces the same way, e.g. writing on a shirt reading backwards.
- `out/prev.png` shows every pose on the ground line; the build prints every pose's height so wrong sizes stand out.
- `add_fighter.py` replaces an existing fighter's sheet and portrait (keeps his roster line), or adds a new one (`--row` needed). It prints the old sheet and old portrait-atlas file names: delete those once nothing uses them, and remove the old sheet's `SHEET_STORE` line.
- The Claude version loads sheets as uploaded assets: upload `sheets/<id>-<hash>.webp` to the artifact and add it to `SHEET_STORE`.

## Size check (b114)
`head_check.py out/<id>.json out/<id>_lossless.webp` matches the head in every frame against idle and prints, per sheet (A punch/kick/special/ultra, B walk/jump/block, C hit/victory), the factor that would bring it to idle size, plus the `--sheet-scale` flags to rebuild with when A or C is more than 4% off B. Run it on every build: the grid-based C scale came out 4-12% small for every fighter built b111-b113.

build_fighter.py options added in b113-b114:
- `--sheet-scale A=1.08` / `C=1.08`: resize a whole sheet (its rows then skip the height-based row fix).
- `--rows B=jump,walk,block`: a sheet with a different row layout (e.g. only 3 rows).
- `--fill idle=jump:0,block:3,jump:3,block:3`: make a missing row from other frames of the same sheet. Rows not in the standard 11 are dropped after filling.

## Built-in checks (b114+)
build_fighter.py now checks two things by itself:
- **Row layout, before building.** For each sheet it tries cutting 2-5 even rows and scores how much art each cut slices through. If the expected row count cuts through figures and another count cuts cleanly (e.g. a 3-row B sheet), it stops with "ROW LAYOUT PROBLEM" and builds nothing. Fix with --rows/--fill, or get a proper sheet. --skip-row-check overrides.
- **Size, after building.** It runs head_check.py on the result. If sheet A or C is more than 4% off sheet B (with at least 2 matched frames), it rebuilds itself with the corrected --sheet-scale, up to twice, and prints "SIZE CHECK OK" or what to check by eye. --no-auto-size turns this off. Record the final --sheet-scale it prints in the fighter's source-art README.

## Fixing older fighters without their original sheets (b115)
`rescale_poses.py --game <game> --id <id> --out <dir> [--scale A=1.1|C=1.1|hit=1.1|victory=0.9 ...] [--frame <id>_victory_3=1.1 ...] [--auto] [--apply]` resizes off-size poses inside the game's own sheet (q97 output). `--scale` takes a sheet group (A or C) or a single move; `--frame` one frame. Enlarging softens those poses slightly; shrinking loses nothing. On older fighters the poses of one sheet often disagree, so fix per move, check before/after by eye (heads AND bodies: a frame drawn with a small head can't be matched on head alone without the body growing; split the difference), and skip low-resolution sheets (Dabbalette). `despill_frames.py` cleans green outline/tint from chosen moves.

## Size check fix (b126)
The automatic size check now brings sheets A and C to idle head size (factor 1.00). It used to aim for sheet B's average (walk/jump/block), which overshot by 4-10% whenever those read off idle (Lil Chit, Taffy). When the build reports 'too little evidence' on sheet C, compare the victory/hit heights against idle by eye: verified fighters stand about 1.01-1.05x idle height in victory_0.

## Tight key for art close to screen green (b127)
`--key LO,SPAN` sets the colour distance from the screen green where the art starts to show (LO) and how far until it is solid (SPAN); the default is 55,70. A pure green hat like KC Luigi's sits only ~84 from the screen colour, so the default keys it half-transparent and it comes out grey. `--green-art --key 20,35` keeps it solid. The cost: glows drawn blending into the screen keep a green tint, so check the special/ultra frames and tell the user.

## add_fighter roster check (b127)
A Coming Soon line converted to playable keeps its original indent; add_fighter now finds the roster line at any indent and checks for it before writing the sheet or cuts2 file (it used to write both, then stop).

## Green hair or clothing with glowing effects (b129)
When a fighter has real green (braids, stripes) and also glows or blasts, build twice at the same sheet scales: once normally and once with --green-art (pass the normal build's --sheet-scale values with --no-auto-size so frames line up). green_merge_example.py takes green-dominant, fully opaque pixels from the green-art build only where the normal build is opaque and not bright, so the green clothing/hair survives and the glows stay clean. Change `i=` and the output folder for each fighter.

## Sheet C over-shrink on 2048x1536 reaction sheets (b130)
On three fighters (Choirboy Dank, BygByrd, and nearly Kaptain Kush) the automatic head check matched too few frames on sheet C and shrank it 12-14%, so the hit stance came out ~10% shorter than idle. Always compare hit_3 (the stance frame) with idle_0: if C was scaled well under 1.0 and hit_3 is clearly shorter than idle, rebuild with `--sheet-scale C=1.0 --no-auto-size` (keep any A factor) and check heads by eye.

## Green merge variants (b130)
- Small green item (KingSabre's wrist wrap) that the normal build turned grey: take green-art pixels where g > max(r,b)+30 and g >= 110, normal alpha >= 150. Dark green screen showing through hair strands: where lum < 100 and g > max(r,b)+6, set g = max(r,b).
- Teal art next to green (Chill Will's lettering) that the normal key leaves partly see-through: take green-art pixels inside the green-art build's solid area (alpha>=230 eroded 3px) with normal alpha >= 60, g > r+20, max channel < 215.
- Shrunken preview thumbnails make glows and outlines look green; always judge at 100%.

## Pink-screen sheets: `--pink` (b131)
For fighters whose own art has screen green in it (TriXter's shirt), have the sheets drawn on a flat pink/magenta screen and build with `--pink` (TriXter used `--pink --key 20,35`; the pink is very even, so a tight key keeps purple/pink-lit art solid). The pink key (cutter.key_green with KEYCFG screen='pink'):
- measures the screen colour, keys on distance from it;
- un-mixes the screen out of see-through pixels: fg = (c - (1-a)*screen)/a;
- warm glows near the outline (r>170, r>g+30) can't have more blue than 0.85*green, so orange auras don't come out salmon;
- outline pixels where black ink blends into pink are re-read as ink over pink (no pink rim).
The green edge clean-up pass in build_fighter.py is skipped for pink builds.

## Olive in dark holes (b131)
Green screen seen through a small enclosed hole in dark art (Bearded Zeus's coat-belt loop) comes out dark olive and partly see-through. Fix: see-through pixels with g >= r and g > b+12 -> transparent; solid dark olive (|r-g|<=6, g>b+7, lum<110) -> neutral grey. Only for fighters with no green or yellow-green in their art.

## Green clothes with warm/cyan glows (b135)
When the normal key leaves green clothes see-through (alpha 150-200) the old merge rule (normal alpha>=230) never fires. Build the green-art copy with `--key 20,35` and merge by colour alone: clothing green keeps blue >= 0.21*green, while glow blended into the screen has blue < 0.18*green; cap blue <= 0.7*green to keep cyan auras out. See source-art/plantman/README.md for the full rule. Also: the auto size check misfires on fighters in green clothes; check hit/victory heads by eye.
