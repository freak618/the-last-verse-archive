# Midwest Suds (b96, 2026-12-11)

stage_generated.webp is the stage art (FLUX.1 Krea on Hugging Face, free), 1536x864 with a comic panel border; the game uses it trimmed inside the border and fitted to 2048x1156 (stages/midwestsuds.webp).

pigeons_original.jpg is the user's "My Kind of Chaos" picture. tophat.png, bandana.png and afro.png are the three pigeons cut from it at full size (cut.py, split.py: the text, branch, leaves and loose mud removed). stages/midwestsuds_pigeons.webp holds them at half size, with the top hat and afro birds' throwing wings and held mud as separate pieces (wings.py; the top hat bird's shoulder under the wing was filled with its own chest feathers), plus the thrown mud, the dropping and the splat cut from the same picture (atlas.py). The effect is ALIVE_FX.pigeons and PIGEON_FRONT in index.html.
