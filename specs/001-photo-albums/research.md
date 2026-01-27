# Research: Photo Album Organization Application

**Date**: 2026-01-27  
**Feature**: Photo Album Organization  
**Purpose**: Resolve technical unknowns and establish implementation patterns

## Research Questions

### 1. Browser-Based SQLite Implementation

**Question**: How to implement SQLite database in browser for local metadata storage?

**Decision**: Use sql.js (SQLite compiled to WebAssembly)

**Rationale**:

- sql.js is the official SQLite port to JavaScript via WebAssembly
- Provides full SQLite functionality without server
- Supports persistent storage via IndexedDB
- Well-maintained and widely used
- Zero external runtime dependencies (WASM included)

**Alternatives Considered**:

- **IndexedDB directly**: More complex API, no SQL queries, would require custom query layer
- **localStorage**: Too limited (5-10MB), no relational queries, string-only storage
- **Dexie.js (IndexedDB wrapper)**: Good but adds dependency, still no SQL
- **PouchDB**: Overkill for single-user local app, adds significant bundle size

**Implementation Notes**:

- Initialize database on first load
- Store database binary in IndexedDB for persistence
- Use prepared statements for performance
- Handle database initialization errors gracefully

---

### 2. Testing Framework for Vanilla JavaScript

**Question**: What testing framework to use for browser-based vanilla JavaScript application?

**Decision**: Use Vitest with jsdom for unit tests, Playwright for integration/E2E tests

**Rationale**:

- **Vitest**: Fast, Vite-based, excellent ES module support, Jest-compatible API
- **jsdom**: Simulates browser DOM for unit tests without browser overhead
- **Playwright**: Best-in-class E2E testing, supports all browsers, excellent debugging
- Both support modern JavaScript without transpilation
- Can run tests in Node.js environment (faster CI/CD)

**Alternatives Considered**:

- **Jest**: More established but slower, requires more configuration
- **Mocha + Chai**: More flexible but requires more setup, no built-in mocking
- **Cypress**: Good but Playwright has better performance and multi-browser support
- **Browser-based testing only**: Too slow for unit tests, CI/CD complexity

**Implementation Notes**:

- Unit tests: Vitest + jsdom for fast feedback
- Integration tests: Playwright for real browser testing
- Test structure mirrors source structure
- Mock SQLite database for unit tests

---

### 3. Drag-and-Drop Implementation

**Question**: Native HTML5 drag-and-drop API vs. library?

**Decision**: Use native HTML5 Drag and Drop API with custom enhancements

**Rationale**:

- Native API is sufficient for basic drag-and-drop needs
- No external dependencies
- Good browser support (all modern browsers)
- Can add custom visual feedback and drop zones
- Lightweight compared to libraries

**Alternatives Considered**:

- **SortableJS**: Popular but adds 15KB+ dependency, overkill for simple reordering
- **Dragula**: Lightweight but unmaintained, limited features
- **react-dnd / vue-draggable**: Framework-specific, not applicable
- **Custom library**: Unnecessary complexity for this use case

**Implementation Notes**:

- Implement drag handlers for album cards
- Visual feedback during drag (opacity, cursor changes)
- Drop zone indicators
- Handle touch events for mobile (optional enhancement)
- Persist order changes immediately to database

---

### 4. Photo Storage and File Handling

**Question**: How to handle photos stored locally without uploading?

**Decision**: Use File API with IndexedDB for file references and thumbnails

**Rationale**:

- File API allows reading local files selected by user
- Store file references (name, path, lastModified) in SQLite
- Generate and cache thumbnails in IndexedDB for performance
- Photos remain on user's device (never uploaded)
- Can use FileReader API for preview generation

**Alternatives Considered**:

- **Store full images in IndexedDB**: Too large, limited storage (browser-dependent)
- **Base64 encoding in SQLite**: Inefficient, database bloat
- **File System Access API**: Limited browser support, requires user permission
- **Web Share API**: Not applicable for storage

**Implementation Notes**:

- Use `<input type="file" multiple>` for photo selection
- Store file metadata (name, size, type, lastModified) in database
- Generate thumbnails (150x150px) and store in IndexedDB
- Use object URLs for displaying photos
- Handle file deletion gracefully (orphaned references)

---

### 5. Date Grouping Strategy

**Question**: How to group albums by date (month vs. year)?

**Decision**: Group by month by default, with visual year separators

**Rationale**:

- Monthly grouping provides better granularity for organization
- Most users think in terms of months for photo organization
- Can visually separate years with headers
- Flexible enough to support future year-only view option

**Alternatives Considered**:

- **Year-only grouping**: Too coarse, many albums per year
- **Week grouping**: Too granular, complex UI
- **User-configurable**: Adds complexity, monthly is good default

**Implementation Notes**:

- Format: "January 2026", "February 2026"
- Sort albums within month by custom order (if set) or creation date
- Display year headers when year changes
- Store date as ISO string in database for easy sorting

---

### 6. Performance Optimization for Large Photo Sets

**Question**: How to handle albums with 100+ photos efficiently?

**Decision**: Implement virtual scrolling / lazy loading for photo grid

**Rationale**:

- Success criteria requires smooth scrolling for 100 photos
- Virtual scrolling renders only visible photos
- Reduces DOM nodes and memory usage
- Maintains 60fps scrolling performance

**Alternatives Considered**:

- **Render all photos**: Performance degrades with 100+ photos
- **Pagination**: Breaks user experience, not suitable for grid view
- **Infinite scroll**: Good but virtual scrolling is better for known total count

**Implementation Notes**:

- Calculate visible viewport
- Render only photos in viewport + buffer zone
- Update on scroll events (throttled)
- Maintain scroll position when navigating away/back

---

## Technology Stack Summary

| Component          | Technology                    | Rationale                                          |
| ------------------ | ----------------------------- | -------------------------------------------------- |
| **Language**       | JavaScript (ES6+)             | Vanilla JS, no transpilation needed                |
| **Database**       | sql.js (SQLite WASM)          | Full SQL support, persistent local storage         |
| **Storage**        | IndexedDB (via sql.js)        | Persistent database storage                        |
| **File Handling**  | File API + IndexedDB          | Local file references, thumbnail caching           |
| **Testing (Unit)** | Vitest + jsdom                | Fast unit tests with DOM simulation                |
| **Testing (E2E)**  | Playwright                    | Comprehensive browser testing                      |
| **Drag-and-Drop**  | HTML5 Native API              | No dependencies, sufficient functionality          |
| **Build Tool**     | None (or Vite for dev server) | Vanilla JS can run directly, Vite optional for dev |

---

## Architecture Decisions

### Database Schema Approach

- Use SQLite with proper schema (albums, photos, album_photos junction table)
- Foreign key constraints for data integrity
- Indexes on date and order columns for performance

### State Management

- Simple module-based state (no framework)
- Event-driven updates (CustomEvent API)
- Database as source of truth

### UI Rendering

- Vanilla DOM manipulation
- Template literals for HTML generation
- CSS Grid for photo tile layout
- CSS Flexbox for album list

---

## Open Questions Resolved

✅ **Testing framework**: Vitest + Playwright  
✅ **SQLite in browser**: sql.js  
✅ **Photo storage**: File API + IndexedDB thumbnails  
✅ **Drag-and-drop**: Native HTML5 API  
✅ **Date grouping**: Monthly with year separators  
✅ **Performance**: Virtual scrolling for large photo sets

---

## Next Steps

1. Design database schema (data-model.md)
2. Define API contracts (contracts/)
3. Create quickstart guide
4. Update agent context with technology choices
