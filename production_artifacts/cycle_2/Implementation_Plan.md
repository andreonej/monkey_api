# Request Editor & Sidebar Improvements Plan

This plan addresses the bugs and UX enhancements requested for the Request Editor and Sidebar.

## Background & Problem
1. **Keystroke Bug**: `ParamsEditor` and `HeadersEditor` recreate their lists on every keystroke because saving triggers an update that cascades into a re-render and appends blank rows automatically.
2. **Missing Disable Option**: Currently, `headers`, `params.query`, and `params.path` are stored as JavaScript objects (`Record<string, string>`). Objects do not natively support metadata like a `disabled` state. We need to migrate the internal domain schema to an Array format: `[{ name: string, value: string, disabled: boolean }]`.
3. **Delete Bug**: The trash button doesn't correctly sync the state because of the same object-recreation loop.
4. **Body Formatting**: Missing a quick way to format raw JSON or XML.
5. **Sidebar Sync**: Changing the HTTP method updates the open tab but doesn't instantly refresh the project tree on the left.
6. **Drag and Drop**: Reorganizing folders and requests requires a filesystem `move` operation and React DnD logic in the sidebar.

## Open Questions
> [!WARNING]
> **Schema Migration Strategy**:
> Since existing saved requests (`.monkey.json`) have `headers` and `params` stored as objects (e.g. `"headers": { "Content-Type": "application/json" }`), we need to decide where the migration happens. I propose handling it dynamically inside `getActiveRequest()` or `normalizer.js` when reading from the file system, converting objects to arrays on-the-fly. Do you agree with backward-compatible dynamic parsing?

## Proposed Changes

### 1. Domain Schema Update (Applies to all files)
Change the state format of headers and params to arrays:
```json
"headers": [
  { "name": "Content-Type", "value": "application/json", "disabled": false }
]
```

### 2. File: `normalizer.js` (and Importers)
- **[MODIFY] normalizer.js**: Update `toMonkeyRequest` to map imported object headers/params into the new array schema.

### 3. File: `httpEngine.js`
- **[MODIFY] httpEngine.js**: When `sendRequest` is called, filter out `disabled === true` items and map the arrays back into standard objects that `axios` expects.

### 4. File: `ParamsEditor.jsx` & `HeadersEditor.jsx`
- **[MODIFY] ParamsEditor.jsx** and **HeadersEditor.jsx**: 
  - Stop using the `getKVList` translation. Bind directly to the array from the store.
  - Fix the keystroke bug by only appending a blank row when the last row is being typed in, and debouncing or handling the save to avoid infinite loops.
  - Add a Checkbox next to the Key input to toggle the `disabled` state.

### 5. File: `BodyEditor.jsx`
- **[MODIFY] BodyEditor.jsx**: Add a "Format" button next to the content-type selector.
  - For JSON: use `JSON.stringify(JSON.parse(content), null, 2)`
  - For XML: use a simple regex-based indenter to format the text.

### 6. File: `UrlBar.jsx` & `useRequestStore.js`
- **[MODIFY] UrlBar.jsx**: Update `handleMethodChange` to trigger a tree refresh (or ensure `saveRequest` does it) so the sidebar immediately shows the new method badge.
- **[MODIFY] useRequestStore.js**: Ensure `saveRequest` triggers `useWorkspaceStore.getState().refreshProject()` if the method changed.

### 7. File: `main.js`, `preload.js` & `fileManager.js` (Backend)
- **[MODIFY] fileManager.js**: Add a new IPC method `moveItem(sourcePath, targetDir)` that uses `fs.renameSync` to move a file/folder.
- **[MODIFY] main.js** & **preload.js**: Expose `fs:moveItem` to the frontend.

### 8. File: `Sidebar.jsx` & `TreeItem.jsx` (Frontend)
- **[MODIFY] TreeItem.jsx**: Implement HTML5 Drag and Drop (`draggable`, `onDragStart`, `onDragOver`, `onDrop`).
  - Drop logic: call `window.monkeyApi.fs.moveItem(draggedPath, dropTargetDir)` and then `refreshProject()`.

## Verification Plan

### Automated Tests
- Since we don't have a test suite context, all verification will be manual.

### Manual Verification
1. Create a new request, type in the Params tab. Ensure keystrokes do NOT create ghost rows.
2. Click the trash icon on a param. Ensure it deletes cleanly.
3. Uncheck a param, send the request, and check the timeline/server to ensure it wasn't sent.
4. Type minified JSON in the body, click Format, ensure it expands.
5. Drag a request file and drop it into a folder in the sidebar. Verify it moves.
6. Change a request's method to POST, save it, and verify the Sidebar instantly reflects POST.
