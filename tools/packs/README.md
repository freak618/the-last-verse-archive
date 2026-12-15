
## Stage packs (b116, Claude artifact only)
The artifact caps a version at 512 files, so its 290 stage images live there as 23 stored zips (stg-00..19, stg-fatal, stg-fxcommon, stg-thumbs), uploaded as assets and listed in index.html's PACK_LIST/PACK_STORE. Only on a hostname containing "claude" does index.html redirect `<img>.src = 'stages/...'` to the pack (patched HTMLImageElement src setter, next to fileURL); every other host loads stages/ files directly and never touches these packs, so they are NOT in the game repo's packs/ folder.
Rebuild (byte-identical, fixed zip dates): `python3 tools/packs/build_packs.py <game repo> tools/packs/stage_groups.json /tmp/stp`, upload /tmp/stp/packs/*.zip with upload_asset, update PACK_LIST (printed JSON) and PACK_STORE. When a stage file is added or changed: add it to a group in stage_groups.json (or a new stg-NN group), rebuild only that pack, upload it, swap its PACK_LIST/PACK_STORE entries, and delete the old pack asset. Don't publish stages/ files to the artifact.

## Art packs (b117, Claude artifact only)

Everything in `assets/` and `media/` except `assets/cuts2-*.webp` is served on the Claude artifact from 5 stored-zip assets (groups in `art_groups.json`): art-cuts, art-cutsios, art-oldstages, art-ui, art-video. The zips are not in the game repo; GitHub Pages, itch and Cloudflare load the loose files as before.

On the artifact, `HTMLImageElement`/`HTMLMediaElement` `src` is patched (pack runtime at the top of the main script): a packed `stages|assets|media/` path becomes a blob URL from its pack. `artSrc(el)` re-routes images set through innerHTML.

If you change any file in one of these groups: rebuild that pack with `build_packs.py`, upload the zip with upload_asset, swap its entries in `/*PACKS*/` and `/*PACKSTORE*/`, and delete the old blob. `cuts2` stays a normal page file so adding fighters is unchanged.
