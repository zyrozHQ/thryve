# 16-01 — Lyfta → Catalog Converter

> **Status:** done — live-verified 2026-10-20 by the owner in the admin (Local) and on the iPhone; iOS tests 242/242 on the device.

## What was done
`dataset/scripts/build_lyfta_catalog.py` merges Lyfta's library (`dataset/lyfta/exercises.json`, 4,880 records from `download_lyfta.py`) onto the current catalog (`dataset/massaged_excersise.json`). It writes `dataset/catalog.json`, which the seed now reads. Every existing id is kept.

| | Before (visible) | After (visible) |
|---|---|---|
| Exercises | 4,216 | **4,618** (5,735 in all) |
| With image | 3,993 | **4,556** |
| With video | 2,383 | **2,563** |
| With instructions / tips | 0 | **3,972 / 3,992** |
| Lost an image or video | — | **0** (the script refuses to write if any would) |

**Matching**
- A current exercise matches Lyfta by the 4-digit Gymvisual number in its media URLs: 4,211 matched this way.
- Then by exact name: 1 more.
- Lyfta often lists one exercise twice under the same name and number (e.g. Push-up, ids 230 and 2113). Those copies are treated as the same exercise: visible exercises pair first, with the fullest copy.
- No ties are left ambiguous.

**What a matched exercise takes from Lyfta**
- equipment, body parts, type, instructions, tips, overview and related exercises (mapped to our ids)
- target and synergist muscles; Lyfta has none for ~2,000 records, so ours stay there
- It keeps our **name**: ours carry the variant tags Lyfta drops ("Pull-In (on stability ball)" vs Lyfta's "Pull-In").
- It keeps our **sortPriority**.

**Media**
- Lyfta's current URL when it loads. All 6,506 were HEAD-checked, cached in `dataset/lyfta/.media-check.json`, and every one loaded.
- Ours are always kept as `legacy_image_url` / `legacy_video_url`.
- Same resolution as ours, but Lyfta's S3 MP4s have ~3.7× the bitrate.

**Equipment**
- Lyfta names every bare equipment id: 5 EZ Barbell, 7 Sled machine, 14 Hammer, 17 Olympic barbell, 18 Power Sled, 26 Trap bar, 28 Wheel roller.
- These were added to `dataset/equipment.json`.
- The exercises 13-09 hid for `numeric-equipment` are reconsidered like new ones.

**Hidden** (1,117 in all)
- Existing hides stay.
- Lyfta-only records (610 new) go through 13-09's rules plus:
  - `duplicate` (repeats a visible exercise)
  - `no-media`
  - `no-body-part`: Lyfta's literal `"null"` body part. One is filled in from the target muscle when possible.
- Unknown muscle ids (`"1"`, 140×) are dropped.

## Affected files
- `dataset/scripts/build_lyfta_catalog.py` — new converter (`--dry-run`, `--no-check`, `--report`).
- `dataset/scripts/test_build_lyfta_catalog.py` — 32 unit tests.
- `dataset/catalog.json` — generated (15 MB). Re-running gives byte-identical output.
- `dataset/equipment.json` — the 7 named ids.
- `.gitignore` — `dataset/lyfta/exercises.json`, `dataset/lyfta/lyfta-catalog.csv`, and the media-check cache (`dataset/lyfta/.*`).

## Changelog
- Analysed the two sets: media-number keys, name differences, field differences, and Lyfta's empty muscle data.
- Wrote failing tests (match, ids, fields, media, hides, vocabulary, idempotence), then the converter.
- First real run hid 773 visible "not in Lyfta" exercises, most of them real and with media. **Decision:** only those with no media at all are hidden (171). Tests updated first.
- First run left 93 ambiguous because of Lyfta's duplicate copies. Added the fullest-copy rule, test first. Now 0.
- Added equipment-id naming from `equipment.json`, test first.
- Ran the full media check and wrote `catalog.json`.

## Tests
- Python: `73/73` (`python3 -m unittest discover dataset/scripts`), 32 of them new.

## Follow-ups
- **Review in the admin:**
  - the 616 visible exercises Lyfta doesn't have (`status: not-in-lyfta` in `dataset/lyfta/lyfta-catalog.csv`): our data, no instructions
  - the 480 visible new ones (610 new, 130 of them hidden by the cleanup rules)
- **Commit `dataset/catalog.json`?** It's committable, like `massaged_excersise.json`, because the seed, its tests and the production re-seed need it. It contains Lyfta's text, so keep the repo private. Git-ignore it if that's ever not the case.
- Some Lyfta instruction lists start mid-way (e.g. "Place your hands gently…"). That's how Lyfta has them; fix any in the admin.
