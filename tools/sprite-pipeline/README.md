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
