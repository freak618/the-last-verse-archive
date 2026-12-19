# Cutout defringe (b144)
`defringe.py` strips a thin light halo (sticker outline / leftover white background) from the outer 3 px of a
fighter cutout, only where it is clearly lighter than the figure just inside it, so white clothing survives.
`apply.py` ran it twice over every full/upper/lower frame in the cuts atlases (cutsMeta). Impeny also had a
white ground blob under his left shoe removed by hand. Originals are in old-assets/cuts-pre-b144/.
