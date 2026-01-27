# Data Model: Photo Album Organization

**Date**: 2026-01-27  
**Feature**: Photo Album Organization  
**Database**: SQLite (via sql.js)

## Entity Relationships

```
albums (1) ──< (many) album_photos (many) >── (1) photos
```

Albums and Photos have a many-to-many relationship (photos can belong to multiple albums).

## Tables

### albums

Stores album metadata and organization information.

| Column         | Type    | Constraints                        | Description                                        |
| -------------- | ------- | ---------------------------------- | -------------------------------------------------- |
| `id`           | INTEGER | PRIMARY KEY AUTOINCREMENT          | Unique album identifier                            |
| `name`         | TEXT    | NOT NULL                           | Album name (user-provided)                         |
| `date`         | TEXT    | NOT NULL                           | ISO 8601 date string (YYYY-MM-DD) for grouping     |
| `created_at`   | TEXT    | NOT NULL DEFAULT CURRENT_TIMESTAMP | Creation timestamp (ISO 8601)                      |
| `updated_at`   | TEXT    | NOT NULL DEFAULT CURRENT_TIMESTAMP | Last update timestamp (ISO 8601)                   |
| `custom_order` | INTEGER | NULL                               | Custom sort order (NULL = use date-based ordering) |

**Indexes**:

- `idx_albums_date`: `(date)` - For date-based grouping queries
- `idx_albums_order`: `(custom_order)` - For custom ordering queries

**Validation Rules**:

- `name` must be non-empty string (trimmed, min 1 char, max 255 chars)
- `date` must be valid ISO 8601 date string
- `custom_order` must be positive integer or NULL

**State Transitions**:

- **Created**: New album with `custom_order = NULL`
- **Reordered**: `custom_order` set to integer value
- **Updated**: `updated_at` timestamp updated on name/date changes

---

### photos

Stores photo file metadata (photos themselves are stored as local file references).

| Column               | Type    | Constraints                        | Description                                |
| -------------------- | ------- | ---------------------------------- | ------------------------------------------ |
| `id`                 | INTEGER | PRIMARY KEY AUTOINCREMENT          | Unique photo identifier                    |
| `file_name`          | TEXT    | NOT NULL                           | Original file name                         |
| `file_size`          | INTEGER | NOT NULL                           | File size in bytes                         |
| `file_type`          | TEXT    | NOT NULL                           | MIME type (e.g., "image/jpeg")             |
| `file_last_modified` | INTEGER | NOT NULL                           | File lastModified timestamp (milliseconds) |
| `date_taken`         | TEXT    | NULL                               | EXIF date taken (ISO 8601) if available    |
| `width`              | INTEGER | NULL                               | Image width in pixels (if available)       |
| `height`             | INTEGER | NULL                               | Image height in pixels (if available)      |
| `thumbnail_key`      | TEXT    | NULL                               | IndexedDB key for cached thumbnail         |
| `created_at`         | TEXT    | NOT NULL DEFAULT CURRENT_TIMESTAMP | Creation timestamp (ISO 8601)              |

**Indexes**:

- `idx_photos_file_name`: `(file_name)` - For file lookup
- `idx_photos_date_taken`: `(date_taken)` - For date-based queries

**Validation Rules**:

- `file_name` must be non-empty string
- `file_type` must start with "image/"
- `file_size` must be positive integer
- `file_last_modified` must be positive integer (timestamp)
- `date_taken` must be valid ISO 8601 date string or NULL
- `width` and `height` must be positive integers or NULL

**Notes**:

- Photos are not stored in database, only metadata
- Actual file references maintained via File API
- Thumbnails cached in IndexedDB (referenced by `thumbnail_key`)

---

### album_photos

Junction table for many-to-many relationship between albums and photos.

| Column          | Type    | Constraints                                          | Description                                              |
| --------------- | ------- | ---------------------------------------------------- | -------------------------------------------------------- |
| `album_id`      | INTEGER | NOT NULL, FOREIGN KEY → albums(id) ON DELETE CASCADE | Album identifier                                         |
| `photo_id`      | INTEGER | NOT NULL, FOREIGN KEY → photos(id) ON DELETE CASCADE | Photo identifier                                         |
| `added_at`      | TEXT    | NOT NULL DEFAULT CURRENT_TIMESTAMP                   | When photo was added to album (ISO 8601)                 |
| `display_order` | INTEGER | NULL                                                 | Custom display order within album (NULL = chronological) |

**Primary Key**: `(album_id, photo_id)` - Prevents duplicate photo entries in same album

**Indexes**:

- `idx_album_photos_album`: `(album_id)` - For album photo queries
- `idx_album_photos_photo`: `(photo_id)` - For photo album queries
- `idx_album_photos_order`: `(album_id, display_order)` - For ordered photo queries

**Validation Rules**:

- `album_id` must reference existing album
- `photo_id` must reference existing photo
- `display_order` must be positive integer or NULL

**Cascade Behavior**:

- Deleting album removes all `album_photos` entries for that album
- Deleting photo removes all `album_photos` entries for that photo

---

## Database Schema SQL

```sql
-- Albums table
CREATE TABLE albums (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    date TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now')),
    custom_order INTEGER NULL,
    CHECK (length(trim(name)) > 0 AND length(name) <= 255),
    CHECK (date GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
    CHECK (custom_order IS NULL OR custom_order > 0)
);

CREATE INDEX idx_albums_date ON albums(date);
CREATE INDEX idx_albums_order ON albums(custom_order);

-- Photos table
CREATE TABLE photos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    file_name TEXT NOT NULL,
    file_size INTEGER NOT NULL,
    file_type TEXT NOT NULL,
    file_last_modified INTEGER NOT NULL,
    date_taken TEXT NULL,
    width INTEGER NULL,
    height INTEGER NULL,
    thumbnail_key TEXT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    CHECK (length(trim(file_name)) > 0),
    CHECK (file_type LIKE 'image/%'),
    CHECK (file_size > 0),
    CHECK (file_last_modified > 0),
    CHECK (date_taken IS NULL OR date_taken GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]*'),
    CHECK (width IS NULL OR width > 0),
    CHECK (height IS NULL OR height > 0)
);

CREATE INDEX idx_photos_file_name ON photos(file_name);
CREATE INDEX idx_photos_date_taken ON photos(date_taken);

-- Album-Photo junction table
CREATE TABLE album_photos (
    album_id INTEGER NOT NULL,
    photo_id INTEGER NOT NULL,
    added_at TEXT NOT NULL DEFAULT (datetime('now')),
    display_order INTEGER NULL,
    PRIMARY KEY (album_id, photo_id),
    FOREIGN KEY (album_id) REFERENCES albums(id) ON DELETE CASCADE,
    FOREIGN KEY (photo_id) REFERENCES photos(id) ON DELETE CASCADE,
    CHECK (display_order IS NULL OR display_order > 0)
);

CREATE INDEX idx_album_photos_album ON album_photos(album_id);
CREATE INDEX idx_album_photos_photo ON album_photos(photo_id);
CREATE INDEX idx_album_photos_order ON album_photos(album_id, display_order);
```

---

## Data Access Patterns

### Query: Get albums grouped by date

```sql
SELECT * FROM albums
ORDER BY
    CASE WHEN custom_order IS NOT NULL THEN 0 ELSE 1 END,
    custom_order,
    date DESC,
    created_at DESC;
```

### Query: Get photos in album (ordered)

```sql
SELECT p.*, ap.display_order, ap.added_at
FROM photos p
JOIN album_photos ap ON p.id = ap.photo_id
WHERE ap.album_id = ?
ORDER BY
    CASE WHEN ap.display_order IS NOT NULL THEN 0 ELSE 1 END,
    ap.display_order,
    ap.added_at ASC;
```

### Query: Check if photo exists in album

```sql
SELECT 1 FROM album_photos
WHERE album_id = ? AND photo_id = ?
LIMIT 1;
```

### Query: Get album count for photo

```sql
SELECT COUNT(*) FROM album_photos
WHERE photo_id = ?;
```

---

## IndexedDB Storage (Thumbnails)

**Store Name**: `photo_thumbnails`

**Key Path**: `photo_id` (INTEGER)

**Value Structure**:

```javascript
{
    photo_id: 123,
    thumbnail_data: ArrayBuffer,  // 150x150px JPEG thumbnail
    created_at: "2026-01-27T10:00:00Z"
}
```

**Purpose**: Cache generated thumbnails for fast photo grid rendering

**Lifecycle**:

- Created when photo is first added
- Updated if photo file changes (detected via `file_last_modified`)
- Deleted when photo is removed from all albums

---

## Migration Strategy

**Initial Version**: v1.0.0

**Future Migrations**:

- Version tracking in `schema_version` table
- Migration scripts for schema changes
- Data validation on upgrade

---

## Data Integrity Rules

1. **Album names**: Must be unique per user (single-user app, so globally unique)
2. **Photo references**: Must reference valid file (checked on access, not stored)
3. **Date consistency**: Album date can differ from photo dates (user choice)
4. **Order consistency**: `custom_order` values should be sequential (gaps allowed for flexibility)
5. **Orphan prevention**: Cascade deletes prevent orphaned `album_photos` entries

---

## Performance Considerations

1. **Indexes**: All foreign keys and frequently queried columns indexed
2. **Lazy loading**: Photos loaded on-demand when viewing album
3. **Thumbnail caching**: Thumbnails cached in IndexedDB to avoid regeneration
4. **Batch operations**: Multiple photo additions done in transaction
5. **Query optimization**: Use prepared statements for repeated queries
