---
description: "Task list for Photo Album Organization feature implementation"
---

# Tasks: Photo Album Organization

**Input**: Design documents from `/specs/001-photo-albums/`  
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/

**Tests**: Test tasks included per plan (Vitest + Playwright, TDD approach).

**Organization**: Tasks grouped by user story to enable independent implementation and testing.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: User story (US1, US2, US3)
- Include exact file paths in descriptions

## Path Conventions

- **Single project**: `src/`, `tests/` at repository root (per plan.md)

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Project initialization and basic structure

- [ ] T001 Create project structure: directories src/models, src/services, src/ui, src/utils, src/styles and files index.html, src/app.js per specs/001-photo-albums/plan.md
- [ ] T002 Initialize JavaScript project: add package.json with dependencies sql.js, vitest, jsdom, playwright per specs/001-photo-albums/research.md
- [ ] T003 [P] Configure ESLint and formatting (e.g. .eslintrc) for vanilla JS with strict rules per constitution

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core infrastructure that MUST be complete before ANY user story

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [ ] T004 Implement database service: initialize sql.js, run schema from specs/001-photo-albums/data-model.md, persist to IndexedDB in src/services/database.js
- [ ] T005 [P] Implement date grouping and formatting (e.g. "January 2026", ISO parse/format) in src/utils/date-utils.js
- [ ] T006 Implement album-service read operations getAlbums(), getAlbumById() in src/services/album-service.js (depends on T004)
- [ ] T007 Implement photo-service read operations getPhotosInAlbum(), getPhotoById(), getPhotoThumbnail() in src/services/photo-service.js (depends on T004)

**Checkpoint**: Foundation ready — user story implementation can begin

---

## Phase 3: User Story 1 - View Albums and Photos (Priority: P1) 🎯 MVP

**Goal**: Users see albums grouped by date on the main page; clicking an album shows photos in a tile grid; back returns to album list.

**Independent Test**: Open app with pre-seeded albums → main page shows albums grouped by date → click album → photos in tile grid → back shows list again.

### Tests for User Story 1

> **NOTE: Write these tests FIRST, ensure they FAIL before implementation**

- [ ] T008 [P] [US1] Integration test: open app, see albums by date, click album see photos, back in tests/integration/album-workflow.test.js
- [ ] T009 [P] [US1] Unit test getAlbums, getAlbumById in tests/unit/album-service.test.js
- [ ] T010 [P] [US1] Unit test date grouping and formatting in tests/unit/date-utils.test.js

### Implementation for User Story 1

- [ ] T011 [US1] Implement album-list component: render albums grouped by date using src/utils/date-utils.js in src/ui/album-list.js
- [ ] T012 [US1] Implement photo-tile component: single tile with thumbnail or placeholder in src/ui/photo-tile.js
- [ ] T013 [US1] Implement album-view component: album header, photo grid (using photo-tile), back button in src/ui/album-view.js
- [ ] T014 [US1] Wire app entry: init database, render album list, handle album click → album view and back → list in src/app.js
- [ ] T015 [US1] Add layout styles: main page and album grid, responsive in src/styles/main.css and src/styles/components.css
- [ ] T016 [US1] Add index.html shell: root container, script modules for app in index.html

**Checkpoint**: User Story 1 is fully functional and independently testable

---

## Phase 4: User Story 2 - Create Albums and Add Photos (Priority: P2)

**Goal**: Users create albums (name, optional date), add photos via file picker; photos appear in album tile view.

**Independent Test**: Create album → add photos via file picker → photos show in album grid; add more photos to existing album → new photos appear.

### Tests for User Story 2

- [ ] T017 [P] [US2] Unit test createAlbum, updateAlbum in tests/unit/album-service.test.js
- [ ] T018 [P] [US2] Unit test addPhoto, addPhotoToAlbum in tests/unit/photo-service.test.js

### Implementation for User Story 2

- [ ] T019 [US2] Implement file validation and image-type checks in src/utils/file-utils.js
- [ ] T020 [US2] Implement album-service createAlbum(name, date?) and updateAlbum in src/services/album-service.js
- [ ] T021 [US2] Implement photo-service addPhoto(file), addPhotoToAlbum(albumId, photoId), thumbnail generation and IndexedDB cache in src/services/photo-service.js
- [ ] T022 [US2] Implement album-form component: name, date, create button in src/ui/album-form.js
- [ ] T023 [US2] Wire "Create Album" on main page: show form, on submit create album and refresh list in src/app.js and src/ui/album-list.js
- [ ] T024 [US2] Wire "Add Photos" in album view: file input (multiple), addPhoto + addPhotoToAlbum, refresh grid in src/ui/album-view.js and src/app.js

**Checkpoint**: User Stories 1 and 2 work independently

---

## Phase 5: User Story 3 - Reorder Albums via Drag-and-Drop (Priority: P3)

**Goal**: Users drag albums on main page to reorder; order persists after refresh.

**Independent Test**: Drag album to new position → order updates → refresh page → same custom order.

### Tests for User Story 3

- [ ] T025 [P] [US3] Integration test: drag album, verify order persists after refresh in tests/integration/drag-drop.test.js
- [ ] T026 [P] [US3] Unit test reorderAlbums(albumIds) in tests/unit/album-service.test.js

### Implementation for User Story 3

- [ ] T027 [US3] Implement drag-drop service: enableDragDrop, disableDragDrop using HTML5 Drag and Drop API in src/services/drag-drop.js
- [ ] T028 [US3] Implement album-service reorderAlbums(albumIds) and persist custom_order in src/services/album-service.js
- [ ] T029 [US3] Attach drag-drop to album cards in album-list, call reorderAlbums on drop, refresh list in src/ui/album-list.js
- [ ] T030 [US3] Add drag visual feedback: opacity, drop indicators in src/ui/album-list.js and src/styles/components.css

**Checkpoint**: All user stories independently functional

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Improvements that affect multiple user stories

- [ ] T031 [P] Implement virtual scrolling for photo grid (smooth scroll for 100+ photos) in src/ui/album-view.js or dedicated component per specs/001-photo-albums/research.md
- [ ] T032 [P] Add accessibility: ARIA labels, keyboard navigation, focus management per WCAG 2.1 AA in src/ui/\*.js and index.html
- [ ] T033 Handle edge cases: empty albums, single album drag, duplicate photo in album, future album date in src/services/_.js and src/ui/_.js
- [ ] T034 Run quickstart validation: follow specs/001-photo-albums/quickstart.md and verify setup, first run, create album, add photos, reorder
- [ ] T035 [P] Documentation: update README or quickstart if paths/commands changed

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies — start immediately
- **Foundational (Phase 2)**: Depends on Setup — BLOCKS all user stories
- **User Stories (Phase 3–5)**: Depend on Foundational
- **Polish (Phase 6)**: Depends on desired user stories complete

### User Story Dependencies

- **US1 (P1)**: After Foundational only — no other story required
- **US2 (P2)**: After Foundational — uses US1 UI (main page, album view) to add create/add flows
- **US3 (P3)**: After Foundational — uses US1 album-list to add drag-drop

### Within Each User Story

- Tests (T008–T010, T017–T018, T025–T026) written and failing before implementation
- Services/utils before UI components
- Wire-up and styles after components

### Parallel Opportunities

- Phase 1: T003 [P] with T001/T002 if structure and package.json exist
- Phase 2: T005 [P] can run with T004
- Phase 3: T008, T009, T010 [P] in parallel; T011, T012 [P] after tests
- Phase 4: T017, T018 [P]; T019 can run parallel to T020
- Phase 5: T025, T026 [P]; T027 independent of T028
- Phase 6: T031, T032, T035 [P]

---

## Parallel Example: User Story 1

```bash
# Run US1 tests in parallel:
# tests/integration/album-workflow.test.js
# tests/unit/album-service.test.js
# tests/unit/date-utils.test.js

# After tests, build US1 components in order:
# src/ui/album-list.js → src/ui/photo-tile.js → src/ui/album-view.js → src/app.js + styles + index.html
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup
2. Complete Phase 2: Foundational
3. Complete Phase 3: User Story 1 (tests first, then implementation)
4. **STOP and VALIDATE**: Manual test per Independent Test criteria
5. Demo/deploy if ready

### Incremental Delivery

1. Setup + Foundational → base ready
2. US1 → validate (MVP)
3. US2 → validate (create/add photos)
4. US3 → validate (drag-drop reorder)
5. Polish → quickstart and edge cases

### Parallel Team Strategy

- After Foundational: Dev A = US1, Dev B = US2, Dev C = US3 (each story testable alone)

---

## Notes

- [P] = parallelizable (different files, no blocking deps)
- [USn] = maps to spec.md user story for traceability
- Each task includes concrete file paths
- Commit after each task or coherent group
- Validate at each checkpoint before moving on
