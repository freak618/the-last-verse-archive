#!/usr/bin/env python3
"""Pack many small game files into a few .zip packs (the Claude artifact caps a version at 512 files,
and takes zips as uploaded assets).

Every file is stored uncompressed (ZIP_STORED), so each file inside is byte-for-byte the original:
nothing is re-encoded and nothing changes in quality. The game does not parse the zip: this script
prints, for each pack, where every file's bytes start and how long they are, and that table goes
into index.html as PACK_LIST.

Usage: build_packs.py <source root> <groups.json> [<out root>]
  groups.json: {"sfx-core": ["sfx/whoosh.mp3", ...], ...}   (paths relative to <source root>)
Writes <out root>/packs/<group>-<hash8>.zip (out root defaults to the source root) and prints
PACK_LIST JSON: {"packs/<file>.zip": {"<path>": [offset, length], ...}, ...}
"""
import hashlib, io, json, os, sys, zipfile

def build(src, groups, out=None):
    out = out or src
    os.makedirs(os.path.join(out, 'packs'), exist_ok=True)
    res = {}
    for name, paths in groups.items():
        buf = io.BytesIO()
        with zipfile.ZipFile(buf, 'w', zipfile.ZIP_STORED) as z:
            for p in paths:
                zi = zipfile.ZipInfo(p, date_time=(2026, 1, 1, 0, 0, 0))  # fixed date: same files, same zip
                zi.compress_type = zipfile.ZIP_STORED
                z.writestr(zi, open(os.path.join(src, p), 'rb').read())
        data = buf.getvalue()
        idx = {}
        with zipfile.ZipFile(io.BytesIO(data)) as z:
            assert z.testzip() is None
            for zi in z.infolist():
                h = zi.header_offset
                nlen = int.from_bytes(data[h + 26:h + 28], 'little'); xlen = int.from_bytes(data[h + 28:h + 30], 'little')
                idx[zi.filename] = [h + 30 + nlen + xlen, zi.file_size]
        fn = f'packs/{name}-{hashlib.sha256(data).hexdigest()[:8]}.zip'
        open(os.path.join(out, fn), 'wb').write(data)
        res[fn] = idx
    return res

def check(out, packlist, src):
    """Confirm every file's bytes inside each pack match the original file exactly."""
    for fn, idx in packlist.items():
        d = open(os.path.join(out, fn), 'rb').read()
        for p, (o, l) in idx.items():
            assert d[o:o + l] == open(os.path.join(src, p), 'rb').read(), p
    return True

if __name__ == '__main__':
    src, gj = sys.argv[1], sys.argv[2]
    out = sys.argv[3] if len(sys.argv) > 3 else src
    pl = build(src, json.load(open(gj)), out)
    check(out, pl, src)
    print(json.dumps(pl, separators=(',', ':')))
