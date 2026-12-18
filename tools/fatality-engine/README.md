# Fatality engine source (rebuilt b140)

The fatality bundle in the game's index.html (between `/*FATAL-BEGIN*/` and `/*FATAL-END*/`) is built from these files.

- `src.js` — the engine and every finisher (edit this, never the bundle).
- `gore.json`, `props.json`, `rprops.json`, `xprops.json` — `{file, meta[, scale]}` for each art sheet. Gore pieces are stored at 1.5x display size (`scale`).
- `build.py <game>/index.html` — writes the bundle into the game (and the light2 test copies). `--check` prints identical/DIFFERENT.

## Audit (`audit/`)
Checks every finisher for doubled anatomy (two skulls, two ribcages…), a painted skull while his own head is still showing, and anything left floating.
- `inst.js` — canvas instrument loaded on the test page (`_a_index.html` = `_t_index.html` + `<script src="audit/inst.js">` before the first script). Tags gore pieces by sheet region and follows them through crops, rotations and chunking.
- `drv.js` + `run.py all|ids seeds outprefix [keep]` — drives each finisher on a 960x540 canvas (server on :8767). `NOMAG=1` skips painting his head magenta (for clean screenshots).
- `summ.py result.json flags.json` — lists flagged finishers.

## Anatomy rules in src.js (`PARTS1`, `PART_MAX`, Parts.prototype.add wrapper)
Each painted piece names the body parts it shows. One of each (eyes, arms, legs: two). Composites (skull+spine, burst skull = skull+brain+eye) replace loose singles. No painted skull or face while his own head is still on screen (HEADKEEP / standing-body check); HEADORG_OK lists moves that are about pulling out eyes, brain, jaw or tongue.

## Gore art
Sources in `source-art/gore/` (gore2, gore3, gore4: Gemini sheets, cut-outs and the cut scripts). `fatal_gore-076e46a8_lossless.png` is the lossless sheet before WebP encoding.
