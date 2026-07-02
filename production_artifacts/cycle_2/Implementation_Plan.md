# Request Editor & Sidebar Improvements Plan

This plan expands on the previous outline to address the remaining UI bugs and feature requests.

## Background & Problem
1. **Import Request Modal** is too small and appears in the project bar area, limiting usability.
2. `ProjectSettingsModal.jsx` imports a non‑existent `ProjectSettingsModal.css`, causing a Vite build error.
3. **Keystroke bug** – each key press in Params/Headers editors creates a new empty row.
4. **Delete button** does not correctly remove a parameter/header.
5. Need ability to **disable** a parameter/header without deleting it.
6. **Body editor** lacks a format/pretty‑print button for JSON & XML.
7. Changing the HTTP method does not instantly refresh the sidebar request badge.
8. **Drag‑and‑drop** to move requests/folders is missing.

## Open Questions
> [!WARNING]
> **ProjectSettingsModal styling**: Should we create a simple CSS file (`ProjectSettingsModal.css`) with basic styles, or use CSS Modules (`ProjectSettingsModal.module.css`) / CSS‑in‑JS? (Recommended: create a plain CSS file to keep consistency with other modal CSS files.)

> **Import Request Modal size**: Desired dimensions – full‑screen, half‑screen, or custom width/height? (Recommended: 70% width, max‑height 80vh, centered.)

> **Schema migration strategy**: We've agreed on dynamic parsing for backward compatibility. Confirm that we should implement this in `normalizer.js` as the single source of truth.

> **Drag‑and‑drop implementation**: Use native HTML5 DnD API (simpler, no extra dependencies) or integrate a library like `react-beautiful-dnd`? (Recommended: native HTML5 DnD to avoid extra bundles.)

## Proposed Changes
---
### 1. UI/Styling Fixes
#### 1.1 `ProjectSettingsModal.jsx`
- **[MODIFY]** `ProjectSettingsModal.jsx` – change import to `./ProjectSettingsModal.css` (create the file).
- **[NEW]** `ProjectSettingsModal.css` – basic modal styles (mirroring `ImportRequestModal.css`).

#### 1.2 `ImportRequestModal.jsx`
- Adjust modal container styles to use a larger, centered layout (70% width, max‑height 80vh).
- Add CSS class `.import-modal` in `ImportRequestModal.css` to reflect new dimensions.
- Ensure the overlay covers the full screen and prevents interaction with the underlying sidebar.

#### 1.3 `ImportRequestModal.css`
- Extend with `.import-modal` and improve spacing, scrollbar styling.

---
### 2. Params & Headers Editor Bug Fixes (in `ParamsEditor.jsx` & `HeadersEditor.jsx`)
- Refactor state to store entries as an array of objects `{ name, value, disabled }`.
- Add a checkbox to toggle `disabled`.
- Update **onChange** handlers to **only** push a new empty row when the last row has a non‑empty `name` **or** `value`.
- Implement **delete** button that removes the specific entry from the array.
- Ensure the store (`useRequestStore`) persists the new array schema.

---
### 3. Body Formatter
- **[MODIFY]** `BodyEditor.jsx`
  - Add a "Format" button next to the content‑type selector.
  - Implement `formatJSON` using `JSON.stringify(JSON.parse(content), null, 2)` with error handling.
  - Implement `formatXML` using a simple regex‑based pretty printer.
  - Update UI to show a success/error toast.

---
### 4. Sidebar Refresh on Method Change
- **[MODIFY]** `UrlBar.jsx`
  - After method change, call `saveRequest()` which triggers `refreshProject()` in the workspace store.
- **[MODIFY]** `useRequestStore.js`
  - Ensure `saveRequest` emits an event or directly invokes `window.monkeyApi.fs.refreshProject()`.

---
### 5. Drag‑and‑Drop Move Items
- **[MODIFY]** `TreeItem.jsx`
  - Add `draggable` attribute, `onDragStart`, `onDragOver`, `onDrop` handlers.
  - Use `dataTransfer.setData('text/plain', draggedPath)`.
  - On drop, call `window.monkeyApi.fs.moveItem(sourcePath, targetDir)` (new IPC method).
- **[MODIFY]** `fileManager.js` (backend) – implement `moveItem(sourcePath, targetDir)` using `fs.renameSync`.
- **[MODIFY]** `preload.js` – expose `fs:moveItem` to renderer.
- Refresh the sidebar after move.

---
### 6. Schema Migration (Dynamic Parsing)
- **[MODIFY]** `normalizer.js`
  - When reading a saved request, detect if `headers`/`params` are objects; convert to array format on‑the‑fly.
  - Export helper `toArray(schemaObj)`.
- Update `toMonkeyRequest` to accept both formats.

## Verification Plan
1. **Manual UI testing**:
   - Open Import Request modal, verify size and scroll behavior.
   - Add/edit/disable params and headers, ensure no ghost rows.
   - Delete a param/header and confirm removal.
   - Use Format button on JSON and XML bodies.
   - Change request method and see immediate badge update in sidebar.
   - Drag a request into a folder; confirm file moves on disk and UI refreshes.
2. **Automated sanity checks** (if test suite exists): run `npm run lint` and `npm run build` to ensure no compile errors.
3. **Runtime**: Run `npm run dev` and interact with the app to verify no console errors.

---
*Please review the open questions and confirm the proposed approach so we can proceed with implementation.*
