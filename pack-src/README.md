# Pack sources

The original files inside the game's packs/*.zip (sound effects and Coming Soon portraits), byte-for-byte. To change a pack: edit tools/packs/groups.json, run

    python3 tools/packs/build_packs.py pack-src tools/packs/groups.json <game repo>

then paste the printed JSON between /*PACKS*/ and /*PACKS-END*/ in index.html, delete the old packs/*.zip, upload the new zips to the Claude artifact (upload_asset) and update PACK_STORE.
