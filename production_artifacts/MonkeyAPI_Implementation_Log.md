# MonkeyAPI Implementation Log

## Sprint 1: Stabilization

Started: 2026-07-01

Scope:
- Add automated tests for core import/path/http behavior.
- Remove duplicate request/response log listeners.
- Harden filesystem move/import path safety.
- Reduce git noise from generated artifacts.
- Verify with tests and production build.

Notes:
- Preserve all existing functionality.
- Do not revert unrelated existing workspace changes.
- Keep changes focused on `app_build/`, `.gitignore`, and production artifacts.

Completed changes:
- Added root and app-level `npm run test` scripts using Node's built-in test runner.
- Added automated tests for cURL import, request normalization, path utilities, HTTP interpolation/body handling, and filesystem moves.
- Removed duplicate request/response log listener from the console component; logs now flow through `requestStore`.
- Hardened import folder handling against traversal and unsafe path segments.
- Hardened `moveItem` against missing destinations and moving a folder into itself or a child.
- Added compatibility for `form-data`, `formdata`, `form`, and `urlencoded` body variants.
- Excluded `electron/**/*.test.js` from packaged Electron files.
- Added generated log files to `.gitignore`.

Verification:
- `npm run test`: passed, 12 tests.
- `npm run build`: passed.

Known remaining packaging warnings:
- `author` is missing in `app_build/package.json`.
- App icons are missing, so Electron uses the default icon.
- Code signing is not configured.

## Hotfix: Request Creation And Dev Console Noise

Started: 2026-07-01

Issue:
- `npm run dev` printed a Chromium DevTools Autofill protocol warning.
- `+ -> New Request` did not show a usable name field.
- The top `New Request` button opened an unsaved tab, but Save wrote to the temporary `new-*` id instead of creating a real request file, so the request never appeared in the project tree.

Completed changes:
- Made DevTools auto-open opt-in with `MONKEYAPI_OPEN_DEVTOOLS=1`, removing the Autofill warning from normal `npm run dev` output.
- Added a request name field to the URL bar so new/saved requests can be named clearly.
- Updated `saveRequest` to materialize unsaved `new-*` tabs into real `.monkey.json` files inside the active project, refresh the tree, and replace the tab id with the real file path.
- Updated tab metadata when request name or method changes.
- Reworked the sidebar `+ -> New Request/New Folder` inline form into a visible popover with Cancel/Create actions.
- Fixed `UrlBar` clone handling to use the active tab path and imported `useWorkspaceStore`.
- Added backend guard so `writeRequest` rejects temporary ids and only writes `.monkey.json` request files.

Verification:
- `npm run test`: passed, 13 tests.
- `npm run build`: passed.

## Sprint 2: UX Básica de Producto

Started: 2026-07-02

Scope:
- Reemplazar alert, confirm, prompt por modales/toasts consistentes.
- Agregar búsqueda global de requests.
- Agregar command palette.
- Agregar shortcuts básicos.

Completed changes:
- Created custom `ToastProvider.jsx` component for premium, non-blocking toast notifications.
- Created `ConfirmDialog.jsx` and `PromptDialog.jsx` shared UI components.
- Refactored `TreeItem.jsx` (delete request/folder, new request/folder) and `EnvironmentEditor.jsx` (delete/save environment) to use the new custom confirm/prompt dialogs, removing native browser alerts, confirms, and prompts completely.
- Added global dialog states (`confirmDialog`, `promptDialog`) and actions (`showConfirm`, `showPrompt`, `closeConfirm`, `closePrompt`) to `workspaceStore.js`.
- Created `QuickSearch.jsx` to search project requests globally by method, name, or path (opens via `Ctrl+P`).
- Created `CommandPalette.jsx` with shortcuts to common actions: Search Requests, New Request, New Folder, Save Request, Send Request, Clone Request (opens via `Ctrl+K`).
- Registered global keyboard shortcuts in `App.jsx` (`Ctrl+Enter` to send, `Ctrl+S` to save, `Ctrl+W` to close tab, `Ctrl+D` to clone request, `Ctrl+K` for command palette, `Ctrl+P` for quick search).
- Wrapped main layout inside `ToastProvider` and rendered the palette, search, and custom dialog overlays.
- Cleaned up leftover native `alert()` calls in `TreeItem.jsx`, `UrlBar.jsx`, and `BodyEditor.jsx` by refactoring them to use the premium `showToast(msg, 'error')` or `showToast(msg, 'success')` notifications.

Verification:
- `npm run test`: passed, 13 tests.
- `npm run build`: passed successfully.

## Sprint 3: Editor De Requests Profesional

Started: 2026-07-11
Completed: 2026-07-11

Scope:
- Agregar paneles redimensionables entre editor y response.
- Agregar raw request preview.
- Mejorar body `form-data` y `urlencoded` como tablas.
- Agregar detección de variables faltantes antes de enviar.
- Agregar save state claro y autoguardado opcional.
- Agregar historial local de responses por request.

Completed changes:
- Created custom resizable divider (`.app-resizer`) with hover/dragging highlights, resizing the editor and response panels using React standard pointer/mouse event listeners.
- Created `RawPreview.jsx` component that displays the raw HTTP representation of the request, resolving variables, headers, auth and body, and flags unresolved variables.
- Updated `httpEngine.js` `buildBody` and updated `BodyEditor.jsx` to support key-value tables for both `form-data` and `urlencoded` bodies, with back-and-forth parsing support for legacy structures.
- Added variable verification in the URL bar, showing a yellow triangle icon and listing any unresolved variables in a tooltip.
- Implemented optional auto-saving with debounce in `requestStore.js`, adding a toggle inside the URL bar next to the Save button.
- Added a `historyByRequest` state and a `restoreResponseFromHistory` action in `responseStore.js`, saving the full execution history (up to last 10 entries) per request.
- Created `ResponseHistory.jsx` component showing past executions (status, method, url, execution time, timestamp) and allowing users to restore them, integrating it into the `ResponseViewer` tab list.

Verification:
- `node --test`: passed, 13 tests (added coverage for array-based formdata and urlencoded bodies).
- `vite build`: passed successfully.

## Sprint 2 Completion Patch

Started: 2026-07-11

Issue:
- Command Palette and Quick Search existed but had no visible UI entry point — users had no way to discover them without knowing `Ctrl+K` / `Ctrl+P`.
- Dark/light theme toggle was not implemented at all.
- Command Palette was missing two planned actions: "Import from cURL" and "Manage Environments".

Completed changes:
- Added `[data-theme="light"]` CSS block to `theme.css` with a full light color palette, using purple/slate tones. Dark remains default. Both themes transition smoothly with a 0.2s CSS transition on background/border/color.
- Added theme state (`theme`) in `App.jsx` with `localStorage` persistence under `monkeyapi-theme`. Theme applies via `document.documentElement.setAttribute('data-theme', ...)`.
- Added three visible action buttons to the titlebar in `App.jsx`: Quick Search (🔍 `Ctrl+P`), Command Palette (⌘ `Ctrl+K`), and Theme Toggle (☀️/🌙). Buttons include hover states and tooltips.
- Added `.titlebar-actions`, `.titlebar-btn`, and `.titlebar-separator` CSS classes in `App.css`.
- Added two new Command Palette actions dispatching custom window events:
  - `Import from cURL` → dispatches `monkeyapi:open-curl-import`
  - `Manage Environments` → dispatches `monkeyapi:open-environments`
  - `Toggle Theme (Dark / Light)` → directly calls `toggleTheme()`
- Connected `monkeyapi:open-curl-import` in `Sidebar.jsx` to open the `ImportRequestModal`.
- Connected `monkeyapi:open-environments` in `EnvironmentSelector.jsx` to open the environment editor.

Verification:
- `vite build`: passed successfully (330KB JS bundle, 23.9KB CSS).
