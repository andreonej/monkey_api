# Request Editor & Sidebar Improvements Tasks

## 1. Domain Schema Update
- [ ] Update `normalizer.js` to convert object headers/params to array schema during load/import.
- [ ] Update `httpEngine.js` to handle array schemas (filtering out disabled items).

## 2. Fix Editor Components
- [ ] Refactor `ParamsEditor.jsx` to use arrays directly. Fix keystroke re‑render bug. Add checkbox for disabling.
- [ ] Refactor `HeadersEditor.jsx` to use arrays directly. Fix keystroke re‑render bug. Add checkbox for disabling.

## 3. Body Formatter
- [ ] Add "Format" button to `BodyEditor.jsx` for JSON/XML pretty‑print.

## 4. Sidebar Sync
- [ ] Update `UrlBar.jsx` / request store so changing the method updates the sidebar badge immediately.

## 5. Drag‑and‑Drop
- [ ] Add `fs:moveItem` IPC handler in `fileManager.js`, `main.js`, `preload.js`.
- [ ] Implement React drag‑and‑drop logic in `TreeItem.jsx`.
