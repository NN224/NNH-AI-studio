# Quickstart Guide: Photo Album Organization

**Date**: 2026-01-27  
**Feature**: Photo Album Organization

## Prerequisites

- Modern web browser (Chrome, Firefox, Safari, Edge - latest 2 versions)
- No server or build tools required (vanilla JavaScript)

## Setup

1. **Clone or download the application**

   ```bash
   # Application files should be in a directory
   cd photo-album-app
   ```

2. **Install dependencies (optional - for development)**

   ```bash
   # If using Vite for dev server (optional)
   npm install -g vite
   ```

3. **Open the application**

   ```bash
   # Option 1: Open index.html directly in browser
   open index.html

   # Option 2: Use Vite dev server (optional)
   vite
   # Then open http://localhost:5173
   ```

## First Run

1. **Open the application** in your browser
2. **Database initialization**: On first load, the application will:
   - Create SQLite database in browser IndexedDB
   - Initialize schema (albums, photos, album_photos tables)
   - This happens automatically - no user action required

## Basic Usage

### Creating Your First Album

1. **Click "Create Album"** button on main page
2. **Enter album name** (e.g., "Summer 2026")
3. **Optionally set date** (defaults to today)
4. **Click "Create"**

### Adding Photos to Album

1. **Open an album** by clicking on it
2. **Click "Add Photos"** button
3. **Select photos** from your computer (multiple selection supported)
4. **Photos are added** - thumbnails appear in tile grid

**Note**: Photos are NOT uploaded. Only file references and metadata are stored locally.

### Viewing Albums

- **Main page**: Shows all albums grouped by date (month/year)
- **Album view**: Click any album to see photos in tile grid
- **Navigation**: Use "Back" button to return to main page

### Reordering Albums

1. **On main page**, drag an album card
2. **Drop it** in desired position
3. **Order is saved** automatically
4. **Custom order persists** across page refreshes

## Key Features

### Date Grouping

- Albums automatically grouped by month/year
- Example: "January 2026", "February 2026"
- Year headers shown when year changes

### Photo Management

- Photos can belong to multiple albums
- Thumbnails generated automatically
- Smooth scrolling for large photo sets (100+ photos)

### Drag-and-Drop

- Reorder albums on main page
- Visual feedback during drag
- Drop zones clearly indicated

## Data Storage

### What's Stored Locally

**In SQLite Database (IndexedDB)**:

- Album metadata (name, date, order)
- Photo metadata (file name, size, type, dimensions)
- Album-photo relationships

**In IndexedDB (Thumbnails)**:

- Generated photo thumbnails (150x150px)
- Cached for fast display

**NOT Stored**:

- Original photo files (only file references)
- Photos are never uploaded anywhere

### Data Persistence

- All data stored in browser IndexedDB
- Persists across browser sessions
- Cleared only if:
  - User clears browser data
  - User explicitly deletes data in app

## Troubleshooting

### Database Not Initializing

**Symptom**: App shows error on first load

**Solution**:

- Check browser console for errors
- Ensure browser supports IndexedDB
- Try clearing browser cache and reloading

### Photos Not Displaying

**Symptom**: Thumbnails don't appear

**Solution**:

- Check that selected files are valid images
- Verify browser supports File API
- Check browser console for errors

### Drag-and-Drop Not Working

**Symptom**: Can't reorder albums

**Solution**:

- Ensure JavaScript is enabled
- Check browser supports HTML5 Drag and Drop API
- Try refreshing the page

### Performance Issues

**Symptom**: Slow scrolling with many photos

**Solution**:

- Virtual scrolling handles 100+ photos
- If issues persist, check browser performance
- Consider reducing number of photos per album

## Browser Compatibility

### Supported Browsers

- ✅ Chrome 90+
- ✅ Firefox 88+
- ✅ Safari 14+
- ✅ Edge 90+

### Required Browser Features

- IndexedDB API
- File API
- HTML5 Drag and Drop API
- WebAssembly (for sql.js)
- ES6+ JavaScript

## Development

### Running Tests

```bash
# Unit tests (Vitest)
npm test

# E2E tests (Playwright)
npm run test:e2e
```

### Project Structure

```
src/
├── models/          # Data models
├── services/        # Business logic
├── ui/              # UI components
├── utils/           # Utilities
└── styles/          # CSS

tests/
├── integration/     # E2E tests
└── unit/            # Unit tests
```

## Next Steps

- Create multiple albums for different events
- Organize photos by date or theme
- Reorder albums to match your preferences
- Add photos to multiple albums as needed

## Support

For issues or questions:

1. Check browser console for errors
2. Verify browser compatibility
3. Review troubleshooting section above
