# Cutout defringe (b144)
`defringe.py` strips a thin light halo (sticker outline / leftover white background) from the outer 3 px of a
fighter cutout, only where it is clearly lighter than the figure just inside it, so white clothing survives.
`apply.py` ran it twice over every full/upper/lower frame in the cuts atlases (cutsMeta). Impeny also had a
white ground blob under his left shoe removed by hand. Originals are in old-assets/cuts-pre-b144/.

## b145: hair gaps
`pockets.py` removes pure-white gaps of leftover background trapped between hair strands near the edge.
It is NOT safe to run on everyone (it eats white shirt prints and face paint), so it was run only on
ashleywolf, evilinbloom, brklyn (strong settings: near=20,dark=150,ringfrac=.45,minmean=175,maxsat=30)
and lassolotus, symbioticj (defaults), on their full and upper frames, with each result checked by eye.
