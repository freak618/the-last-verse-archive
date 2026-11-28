# The Last Verse: archive

Old, replaced and unused files from **The Last Verse**, kept here so the game repo stays lean. Nothing in this repo is loaded by the game.

- Game: [freak618/the-last-verse](https://github.com/freak618/the-last-verse)
- Music: [freak618/the-last-verse-music](https://github.com/freak618/the-last-verse-music). The songs are not copied here because they already live in the music repo.

## What's in here

| Folder | What it holds |
|---|---|
| `old-assets/sheets/` | Every replaced version of the character sheets |
| `old-assets/assets/`, `media/`, `stages/`, `sfx/`, `art/`, `refs/` | Replaced or removed pictures, cut-ins, videos, stage art, sounds and reference images, including the deleted Steele sprite atlas |
| `old-code/game/` | Old versions of the game's `index.html` |
| `old-code/` (other folders) | Old build tools, workflow files and settings files |
| `source-art/` | Source files used to build stage art (the ring layers and the kill room). The game uses the finished pictures, not these |
| `backups/session-saves/` | Copies of the game code saved before each change during work sessions |

## How files are named

Old versions keep their original name, plus the day they were added and a short ID, so several versions of one file can sit side by side:

`old-assets/sheets/aliengirl-8d643850__2026-11-23__fd9c8f5.webp` is a version of `sheets/aliengirl-8d643850.webp` added on November 23, 2026.

Session backups start with the time they were saved: `2026-11-27_2051__index.preglitch.html`.

[MANIFEST.md](MANIFEST.md) lists every file with its original path, the day it was added, the day it was replaced and its size.

## Bringing something back

Copy the file into the game repo under its original path (the "Original path" column in the manifest) and remove the `__date__id` part of the name.
