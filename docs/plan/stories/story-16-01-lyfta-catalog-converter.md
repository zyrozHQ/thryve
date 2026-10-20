# User Story: Lyfta → Catalog Converter

**Story ID:** STORY-16-01
**Epic:** [EPIC-16 — Lyfta Catalog Rebuild](../epics/epic-16-lyfta-catalog-rebuild.md)
**Added:** 2026-10-18

**As the** owner of Thryve, **I want** a script that turns the Lyfta download into the seed file while keeping our exercise ids, **so that** the catalog gets Lyfta's data without breaking anything that stores an exercise id.

---

### **Overview & Context**

Input:
- `dataset/lyfta/exercises.json` (4,880 records, from `download_lyfta.py`)
- the current seed file `dataset/massaged_excersise.json` (5,125 records, 909 hidden by 13-09)

Every Gymvisual media file is named by an 8-digit number whose first 4 digits identify the exercise (`NNNN1101` image, `NNNN1201` video); both files carry these in their media URLs.

* **Depends On:** Story 13-09 (`clean_catalog.py`, `hidden`/`hidden_reason` in the seed file)

---

### **Acceptance Criteria**

- [x] **Criterion 1:** `dataset/scripts/build_lyfta_catalog.py` writes `dataset/catalog.json` in the seed file's existing snake_case format. It never edits `massaged_excersise.json`. `--dry-run` reports only. A CSV lists every match, new exercise, unmatched exercise and ambiguity. Re-running gives byte-identical output.
- [x] **Criterion 2 — matching:**
  - A current exercise matches a Lyfta record by its 4-digit media number, then by exact normalized name.
  - Each Lyfta record matches at most one current exercise. When several share a number, the same name and equipment win. Remaining ties go to the CSV as ambiguous and stay unmatched.
  - Expected: about 3,449 visible matches.
- [x] **Criterion 3 — ids:**
  - A matched exercise keeps its current `id`.
  - A Lyfta-only exercise gets a stable id derived from its `lyftaId` (the first 24 hex characters of a hash of `lyfta:<id>`), so re-runs never mint new ids.
  - Every record stores `lyfta_id` (null when unmatched).
- [x] **Criterion 4 — fields:**
  - A matched exercise takes from Lyfta: name, equipment, body parts, exercise type, target/synergist muscles, instructions, tips, overview.
  - Related exercises come from Lyfta's `relatedLyftaIds`, mapped to our ids and dropping any that don't resolve.
  - `sortPriority` keeps the current value.
- [x] **Criterion 5 — media:**
  - `image_url`/`video_url` are Lyfta's derived URL when Lyfta has one, otherwise the current URL.
  - The current URLs are always kept as `legacy_image_url`/`legacy_video_url`.
  - No exercise ends with less media than it has today (the 702 videos stay).
- [x] **Criterion 6 — hidden:**
  - A current exercise that is hidden stays hidden, with its `hidden_reason`.
  - A current exercise with no Lyfta match is kept and marked hidden (`"not-in-lyfta"`), so existing planner entries still resolve.
  - Lyfta-only exercises go through `clean_catalog.py`'s rules (anatomy, form-tip, articulation, duplicate, female-variant), plus `"no-media"` for records with neither image nor video.
- [x] **Criterion 7 — vocabulary:**
  - A `"null"` body part is replaced by the body part its target muscle most often has across the catalog. With no target muscle, the record is hidden (`"no-body-part"`).
  - Unknown muscle ids (e.g. `"1"`) are dropped and counted in the report.
- [x] **Criterion 8:** The summary prints, for both visible and hidden exercises:
  - kept / new / not-in-lyfta counts
  - images and videos before vs after
  - instructions coverage

Story is only "Done" when every criterion above is true **on the live app** — not just tests passing in isolation (here: the generated file reviewed by the owner in the dataset explorer or admin after 16-02).

---

### **Technical Notes & Dependencies**

* **API Endpoints:** none.
* **Reuse:** `clean_catalog.py`'s `plan()`/hide rules and `match_missing_images.py`'s `normalize()`; Python 3.9, stdlib only, like the other `dataset/scripts`.
* **Licensing:** `dataset/catalog.json` contains Lyfta text. It is committed only if the owner agrees (personal-use terms); otherwise git-ignore it and seed from a local copy.

---

### **Tasks**

- [x] **Data Task:** `build_lyfta_catalog.py` (match, ids, fields, media, hidden, vocabulary, CSV, summary).
- [x] **Testing Task:** `dataset/scripts/test_build_lyfta_catalog.py`, covering:
  - match by number, then by name; ambiguous ties
  - stable new ids; related-id mapping
  - media fallback and legacy fields
  - hidden carry-over, not-in-lyfta, no-media
  - `"null"` body part; unknown muscle id; idempotence
- [x] **Data Task:** run it; review the CSV with the owner (especially ambiguous and not-in-lyfta rows).

---

### **Implementation Decisions**

- 2026-10-19 — an unmatched exercise **with media stays visible** (616 of them); only those with no media are hidden `not-in-lyfta` (171). Hiding all 773 would have removed real exercises.
- 2026-10-19 — matched exercises keep **our name** (it has the variant tags Lyfta drops) and keep our muscles when Lyfta has none (~2,000 records).
- 2026-10-19 — Lyfta's duplicate copies (same name and number) pair with the fullest copy; bare equipment ids are named from `dataset/equipment.json` (Lyfta names all seven).

---

### **Out of Scope**

- Changing the seed or schema (16-02).
- Checking every derived media URL over the network (a sample was verified 2026-10-18; 16-06 spot-checks again).
