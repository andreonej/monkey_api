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
