# Implementation Plan: Photo Album Organization

**Branch**: `001-photo-albums` | **Date**: 2026-01-27 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/001-photo-albums/spec.md`

**Note**: This template is filled in by the `/speckit.plan` command. See `.specify/templates/commands/plan.md` for the execution workflow.

## Summary

Build a photo album organization application using vanilla HTML, CSS, and JavaScript. Users can create albums, organize photos into albums, and reorder albums via drag-and-drop. Photos are stored locally (not uploaded), and album metadata is stored in a local SQLite database using sql.js (WebAssembly). The application provides a tile-based interface for viewing photos within albums, with albums grouped by date on the main page.

**Technical Approach**:

- **Database**: sql.js (SQLite compiled to WebAssembly) for local metadata storage
- **File Handling**: File API for photo selection, IndexedDB for thumbnail caching
- **UI**: Vanilla DOM manipulation with CSS Grid/Flexbox layouts
- **Drag-and-Drop**: Native HTML5 Drag and Drop API
- **Testing**: Vitest + jsdom for unit tests, Playwright for E2E tests
- **Performance**: Virtual scrolling for large photo sets, thumbnail caching, optimized database queries

## Technical Context

<!--
  ACTION REQUIRED: Replace the content in this section with the technical details
  for the project. The structure here is presented in advisory capacity to guide
  the iteration process.
-->

**Language/Version**: JavaScript (ES6+), HTML5, CSS3  
**Primary Dependencies**: SQLite (via sql.js or similar for browser-based SQLite), minimal drag-and-drop library (or native HTML5 drag-and-drop API)  
**Storage**: SQLite database (local, browser-based) for metadata; photos stored as local file references (File API)  
**Testing**: Vitest + jsdom (unit tests), Playwright (E2E/integration tests)  
**Target Platform**: Modern web browsers (Chrome, Firefox, Safari, Edge - latest 2 versions)  
**Project Type**: Single-page web application  
**Performance Goals**: Albums load within 2 seconds (SC-001), create album + add 10 photos in under 1 minute (SC-002), smooth scrolling for 100 photos (SC-005)  
**Constraints**: Client-side only (no server), photos never uploaded (local file references only), minimal external dependencies, must work offline after initial load  
**Scale/Scope**: Single user, thousands of photos, hundreds of albums, desktop and tablet browsers

## Constitution Check

_GATE: Must pass before Phase 0 research. Re-check after Phase 1 design._

### Pre-Research Check

**Code Quality (Principle I)**:

- ⚠️ **VIOLATION**: Constitution requires TypeScript strict mode, but user specified vanilla JavaScript
  - **Justification**: This is a standalone photo album application, not part of the main NNH AI Studio codebase. Vanilla JavaScript is appropriate for a simple, client-side-only application with minimal dependencies.
  - **Mitigation**: Use JSDoc type annotations and strict ESLint rules to maintain code quality without TypeScript

**Testing Standards (Principle II)**:

- ✅ **COMPLIANT**: Will implement TDD approach with comprehensive tests
- ✅ **COMPLIANT**: Integration tests required for user workflows (view albums, create albums, drag-and-drop)
- ✅ **COMPLIANT**: Unit tests for business logic and validation

**User Experience Consistency (Principle III)**:

- ⚠️ **PARTIAL**: Constitution references Shadcn/ui, but this app uses vanilla HTML/CSS
  - **Justification**: Standalone application with minimal dependencies. Will implement accessible, responsive design manually.
  - **Mitigation**: Follow WCAG 2.1 AA guidelines, ensure responsive design, provide clear feedback

**Performance Requirements (Principle IV)**:

- ✅ **COMPLIANT**: Must meet success criteria (2s load time, 1min for album creation, smooth scrolling)
- ✅ **COMPLIANT**: Optimize database queries, use lazy loading for photos

**Quality Gates**:

- ⚠️ **ADJUSTED**: TypeScript compilation not applicable (using JavaScript)
  - **Mitigation**: ESLint with strict rules, JSDoc for type documentation
- ✅ **COMPLIANT**: ESLint, testing, performance, security, accessibility checks still apply

### Post-Design Re-check

**Code Quality (Principle I)**:

- ✅ **COMPLIANT**: Database schema includes validation constraints and checks
- ✅ **COMPLIANT**: Module interfaces defined with clear contracts
- ✅ **COMPLIANT**: JSDoc annotations will be used for type documentation
- ✅ **COMPLIANT**: ESLint with strict rules will enforce code quality

**Testing Standards (Principle II)**:

- ✅ **COMPLIANT**: Testing framework selected (Vitest + Playwright)
- ✅ **COMPLIANT**: Test structure defined (unit + integration)
- ✅ **COMPLIANT**: TDD approach will be followed

**User Experience Consistency (Principle III)**:

- ✅ **COMPLIANT**: UI component interfaces defined
- ✅ **COMPLIANT**: Accessibility considerations documented (WCAG 2.1 AA)
- ✅ **COMPLIANT**: Responsive design will be implemented
- ✅ **COMPLIANT**: Visual feedback patterns defined (drag-and-drop)

**Performance Requirements (Principle IV)**:

- ✅ **COMPLIANT**: Database indexes defined for performance
- ✅ **COMPLIANT**: Virtual scrolling strategy for large photo sets
- ✅ **COMPLIANT**: Thumbnail caching strategy defined
- ✅ **COMPLIANT**: Query optimization patterns established

**Quality Gates**:

- ✅ **COMPLIANT**: All gates addressed with appropriate alternatives for vanilla JS stack

## Project Structure

### Documentation (this feature)

```text
specs/[###-feature]/
├── plan.md              # This file (/speckit.plan command output)
├── research.md          # Phase 0 output (/speckit.plan command)
├── data-model.md        # Phase 1 output (/speckit.plan command)
├── quickstart.md        # Phase 1 output (/speckit.plan command)
├── contracts/           # Phase 1 output (/speckit.plan command)
└── tasks.md             # Phase 2 output (/speckit.tasks command - NOT created by /speckit.plan)
```

### Source Code (repository root)

<!--
  ACTION REQUIRED: Replace the placeholder tree below with the concrete layout
  for this feature. Delete unused options and expand the chosen structure with
  real paths (e.g., apps/admin, packages/something). The delivered plan must
  not include Option labels.
-->

```text
src/
├── models/
│   ├── album.js          # Album data model
│   ├── photo.js          # Photo data model
│   └── album-order.js    # Album ordering/persistence
├── services/
│   ├── database.js       # SQLite database operations
│   ├── album-service.js  # Album CRUD operations
│   ├── photo-service.js  # Photo management
│   └── drag-drop.js     # Drag-and-drop functionality
├── ui/
│   ├── album-list.js     # Main page album list component
│   ├── album-view.js     # Individual album photo grid
│   ├── album-form.js     # Create/edit album form
│   └── photo-tile.js     # Photo preview tile component
├── utils/
│   ├── date-utils.js     # Date grouping and formatting
│   └── file-utils.js     # File handling utilities
├── styles/
│   ├── main.css          # Main stylesheet
│   └── components.css    # Component-specific styles
└── app.js                # Application entry point

index.html                # Main HTML file

tests/
├── integration/
│   ├── album-workflow.test.js    # End-to-end user workflows
│   └── drag-drop.test.js         # Drag-and-drop integration tests
└── unit/
    ├── album-service.test.js     # Album service unit tests
    ├── photo-service.test.js     # Photo service unit tests
    └── date-utils.test.js        # Date utility tests
```

**Structure Decision**: Single-page web application structure. All code in `src/` organized by concern (models, services, UI components, utilities). Tests mirror source structure. HTML entry point at root level. This structure supports vanilla JavaScript development with clear separation of concerns while maintaining simplicity.

## Complexity Tracking

> **Fill ONLY if Constitution Check has violations that must be justified**

| Violation                                    | Why Needed                                                     | Simpler Alternative Rejected Because                                                                                                                                    |
| -------------------------------------------- | -------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Vanilla JavaScript instead of TypeScript     | User requirement: minimal dependencies, standalone application | TypeScript would add build step and complexity. Vanilla JS with JSDoc provides type documentation without tooling overhead.                                             |
| Manual CSS/HTML instead of component library | User requirement: minimal libraries, vanilla approach          | Component libraries (e.g., Shadcn/ui) would require build tools and dependencies. Manual implementation maintains simplicity while still achieving accessibility goals. |
