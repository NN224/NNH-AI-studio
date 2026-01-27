# Module Interfaces: Photo Album Organization

**Date**: 2026-01-27  
**Feature**: Photo Album Organization  
**Type**: JavaScript Module Contracts (Client-Side Only)

## Overview

This application is client-side only with no server API. Contracts define JavaScript module interfaces for internal application communication.

---

## Database Service (`services/database.js`)

### `initializeDatabase(): Promise<Database>`

Initializes SQLite database, creates schema if needed, returns database instance.

**Returns**: `Promise<Database>` - sql.js Database instance

**Errors**:

- `DatabaseError`: Database initialization failed

**Side Effects**: Creates database file in IndexedDB if first run

---

### `getDatabase(): Database | null`

Returns current database instance (null if not initialized).

**Returns**: `Database | null`

---

## Album Service (`services/album-service.js`)

### `createAlbum(name: string, date?: string): Promise<Album>`

Creates a new album.

**Parameters**:

- `name: string` - Album name (required, non-empty)
- `date?: string` - ISO 8601 date string (optional, defaults to current date)

**Returns**: `Promise<Album>` - Created album object

**Album Object**:

```typescript
{
  id: number;
  name: string;
  date: string; // ISO 8601
  created_at: string;
  updated_at: string;
  custom_order: number | null;
}
```

**Errors**:

- `ValidationError`: Invalid name or date format
- `DatabaseError`: Database operation failed

---

### `getAlbums(): Promise<Album[]>`

Gets all albums, ordered by custom order (if set) or date.

**Returns**: `Promise<Album[]>` - Array of albums

**Ordering**:

1. Albums with `custom_order` (ascending)
2. Albums without `custom_order` (by date descending, then created_at)

---

### `getAlbumById(id: number): Promise<Album | null>`

Gets album by ID.

**Parameters**:

- `id: number` - Album ID

**Returns**: `Promise<Album | null>` - Album or null if not found

---

### `updateAlbum(id: number, updates: { name?: string, date?: string }): Promise<Album>`

Updates album name and/or date.

**Parameters**:

- `id: number` - Album ID
- `updates: { name?: string, date?: string }` - Fields to update

**Returns**: `Promise<Album>` - Updated album

**Errors**:

- `NotFoundError`: Album not found
- `ValidationError`: Invalid name or date format

---

### `deleteAlbum(id: number): Promise<void>`

Deletes album and all associated album_photos entries (cascade).

**Parameters**:

- `id: number` - Album ID

**Returns**: `Promise<void>`

**Errors**:

- `NotFoundError`: Album not found
- `DatabaseError`: Deletion failed

---

### `reorderAlbums(albumIds: number[]): Promise<void>`

Updates custom_order for albums based on provided order.

**Parameters**:

- `albumIds: number[]` - Array of album IDs in desired order

**Returns**: `Promise<void>`

**Behavior**:

- Sets `custom_order` to array index for each album
- Albums not in array have `custom_order` set to NULL

**Errors**:

- `ValidationError`: Invalid album IDs
- `DatabaseError`: Update failed

---

## Photo Service (`services/photo-service.js`)

### `addPhoto(file: File): Promise<Photo>`

Adds photo metadata to database from File object.

**Parameters**:

- `file: File` - File object from File API

**Returns**: `Promise<Photo>` - Created photo object

**Photo Object**:

```typescript
{
  id: number;
  file_name: string;
  file_size: number;
  file_type: string;
  file_last_modified: number;
  date_taken: string | null;
  width: number | null;
  height: number | null;
  thumbnail_key: string | null;
  created_at: string;
}
```

**Side Effects**:

- Generates thumbnail and stores in IndexedDB
- Extracts EXIF date if available

**Errors**:

- `ValidationError`: Invalid file type (not an image)
- `DatabaseError`: Database operation failed
- `ThumbnailError`: Thumbnail generation failed

---

### `getPhotoById(id: number): Promise<Photo | null>`

Gets photo by ID.

**Parameters**:

- `id: number` - Photo ID

**Returns**: `Promise<Photo | null>` - Photo or null if not found

---

### `getPhotosInAlbum(albumId: number): Promise<Photo[]>`

Gets all photos in an album, ordered by display_order or added_at.

**Parameters**:

- `albumId: number` - Album ID

**Returns**: `Promise<Photo[]>` - Array of photos

**Ordering**:

1. Photos with `display_order` (ascending)
2. Photos without `display_order` (by `added_at` ascending)

---

### `addPhotoToAlbum(albumId: number, photoId: number): Promise<void>`

Adds existing photo to album.

**Parameters**:

- `albumId: number` - Album ID
- `photoId: number` - Photo ID

**Returns**: `Promise<void>`

**Errors**:

- `NotFoundError`: Album or photo not found
- `DuplicateError`: Photo already in album
- `DatabaseError`: Operation failed

---

### `removePhotoFromAlbum(albumId: number, photoId: number): Promise<void>`

Removes photo from album (does not delete photo).

**Parameters**:

- `albumId: number` - Album ID
- `photoId: number` - Photo ID

**Returns**: `Promise<void>`

**Errors**:

- `NotFoundError`: Association not found
- `DatabaseError`: Operation failed

---

### `deletePhoto(id: number): Promise<void>`

Deletes photo and removes from all albums (cascade).

**Parameters**:

- `id: number` - Photo ID

**Returns**: `Promise<void>`

**Side Effects**:

- Removes thumbnail from IndexedDB
- Removes all album_photos entries

**Errors**:

- `NotFoundError`: Photo not found
- `DatabaseError`: Deletion failed

---

### `getPhotoThumbnail(photoId: number): Promise<Blob | null>`

Gets cached thumbnail for photo.

**Parameters**:

- `photoId: number` - Photo ID

**Returns**: `Promise<Blob | null>` - Thumbnail blob or null if not cached

---

## Drag and Drop Service (`services/drag-drop.js`)

### `enableDragDrop(element: HTMLElement, options: DragDropOptions): void`

Enables drag-and-drop on an element.

**Parameters**:

- `element: HTMLElement` - Element to make draggable
- `options: DragDropOptions` - Configuration

**DragDropOptions**:

```typescript
{
  onDragStart: (event: DragEvent) => void;
  onDragEnd: (event: DragEvent) => void;
  onDrop: (event: DragEvent, target: HTMLElement) => void;
  onDragOver?: (event: DragEvent) => void;
  dragData?: any;  // Data to attach to drag event
}
```

**Returns**: `void`

**Side Effects**: Adds event listeners to element

---

### `disableDragDrop(element: HTMLElement): void`

Disables drag-and-drop on an element.

**Parameters**:

- `element: HTMLElement` - Element to disable

**Returns**: `void`

---

## UI Components

### Album List Component (`ui/album-list.js`)

### `renderAlbumList(albums: Album[]): HTMLElement`

Renders album list grouped by date.

**Parameters**:

- `albums: Album[]` - Array of albums

**Returns**: `HTMLElement` - Root element containing album list

**Structure**:

```html
<div class="album-list">
  <div class="date-group" data-year="2026" data-month="01">
    <h2>January 2026</h2>
    <div class="albums-grid">
      <!-- Album cards -->
    </div>
  </div>
</div>
```

---

### Album View Component (`ui/album-view.js`)

### `renderAlbumView(album: Album, photos: Photo[]): HTMLElement`

Renders album with photo grid.

**Parameters**:

- `album: Album` - Album object
- `photos: Photo[]` - Array of photos

**Returns**: `HTMLElement` - Root element containing album view

**Structure**:

```html
<div class="album-view">
  <header>
    <h1>{album.name}</h1>
    <button class="back-button">Back</button>
  </header>
  <div class="photos-grid">
    <!-- Photo tiles -->
  </div>
</div>
```

---

### Photo Tile Component (`ui/photo-tile.js`)

### `renderPhotoTile(photo: Photo): HTMLElement`

Renders single photo tile.

**Parameters**:

- `photo: Photo` - Photo object

**Returns**: `HTMLElement` - Photo tile element

**Structure**:

```html
<div class="photo-tile" data-photo-id="{photo.id}">
  <img src="{thumbnail_url}" alt="{photo.file_name}" loading="lazy" />
</div>
```

---

## Event System

### Custom Events

Application uses CustomEvent API for component communication.

**Events**:

- `album:created` - Album created
- `album:updated` - Album updated
- `album:deleted` - Album deleted
- `album:reordered` - Albums reordered
- `photo:added` - Photo added to album
- `photo:removed` - Photo removed from album
- `view:changed` - View changed (main/album)

**Event Detail Structure**:

```typescript
{
  album?: Album;
  photo?: Photo;
  view?: 'main' | 'album';
  [key: string]: any;
}
```

---

## Error Types

### `ValidationError`

Thrown when input validation fails.

**Properties**:

- `message: string` - Error message
- `field?: string` - Field that failed validation

---

### `NotFoundError`

Thrown when resource not found.

**Properties**:

- `message: string` - Error message
- `resource: string` - Resource type ('album', 'photo')
- `id: number` - Resource ID

---

### `DatabaseError`

Thrown when database operation fails.

**Properties**:

- `message: string` - Error message
- `operation: string` - Operation that failed

---

### `DuplicateError`

Thrown when duplicate entry detected.

**Properties**:

- `message: string` - Error message
- `resource: string` - Resource type

---

### `ThumbnailError`

Thrown when thumbnail generation fails.

**Properties**:

- `message: string` - Error message
- `photoId: number` - Photo ID
