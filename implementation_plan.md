# Implementation Plan: Fix Phase 1 UI Unresponsiveness

The user reported that the initial implementation failed and "ninguno de los botones funciona, no podemos hacer nada" (none of the buttons work, we can't do anything). After an in-depth investigation of the React components, CSS, and Electron main process, I have identified the root causes and formulated a plan to fix the application so Phase 1 works seamlessly.

## Root Causes of the UI Unresponsiveness

1. **Hidden Native Dialogs (The "Freeze" effect):** 
   In `app_build/electron/main.js`, the code uses `dialog.showOpenDialog(mainWindow, ...)`. On Windows, attaching a dialog to a frameless window can sometimes cause the native dialog to open *behind* the main window. Since the dialog is modal, it blocks all interactions in the main window. The user thinks the app is completely frozen because no buttons respond, but in reality, it's waiting for a hidden dialog.
2. **App-Region Dragging Overlaps:** 
   The `-webkit-app-region: drag;` property in `App.css` is applied to `.titlebar-drag-region`. However, without explicitly setting `no-drag` on the document body and surrounding elements, the drag region can inadvertently cover native OS controls (like Close/Minimize) or interfere with global click events.
3. **SVG Click Capturing:**
   Icons from `lucide-react` rendered inside `<button>` elements can sometimes capture the `onClick` event instead of the button itself, causing clicks to silently fail if the event listener expects `e.target` to be the button.

## User Review Required

> [!IMPORTANT]
> The plan includes detaching the native folder selection dialog from the main window to prevent the app from freezing. It also modifies global CSS to ensure correct drag behavior. Please review the proposed changes below and approve them so we can proceed with the execution.

## Proposed Changes

---

### Electron Main Process

#### [MODIFY] [main.js](file:///c:/Users/Jmand/Documents/webs/monkeyAPI/app_build/electron/main.js)
- Remove `mainWindow` as the parent when calling `dialog.showOpenDialog`. This ensures the dialog opens as a standalone OS window and doesn't get trapped behind the frameless Electron window.

---

### React Stores

#### [MODIFY] [workspaceStore.js](file:///c:/Users/Jmand/Documents/webs/monkeyAPI/app_build/src/store/workspaceStore.js)
- Ensure all IPC calls using `window.monkeyApi` have robust `try/catch` wrappers.
- Fix state updates so that if a dialog is canceled, the `isLoading` state is correctly reset, preventing the UI from getting stuck in a loading state.

---

### Global CSS & Layout

#### [MODIFY] [globals.css](file:///c:/Users/Jmand/Documents/webs/monkeyAPI/app_build/src/styles/globals.css)
- Add `-webkit-app-region: no-drag;` to the `body` and `#root` selectors to ensure the app is clickable by default.
- Add `pointer-events: none;` to `svg` elements inside buttons to prevent click event stealing.

#### [MODIFY] [App.css](file:///c:/Users/Jmand/Documents/webs/monkeyAPI/app_build/src/App.css)
- Restrict `-webkit-app-region: drag;` exclusively to a dedicated spacer element in the titlebar.
- Explicitly add `-webkit-app-region: no-drag;` to `.app-titlebar` and `.app-content` to prevent the drag behavior from leaking into the UI.

---

## Verification Plan

### Automated Tests
- The changes are UI-focused and involve native OS interactions. Standard browser tests cannot easily replicate Electron's `dialog.showOpenDialog` blocking behavior.

### Manual Verification
- We will start the dev server (`npm.cmd run dev`).
- We will instruct the user to test the "Select Workspace" -> "Open existing folder" flow. The native dialog should appear in front of the window, and the app should not freeze.
- We will verify that the custom titlebar can be dragged to move the window, but that all UI buttons within the sidebar and the main area respond instantly to clicks.
