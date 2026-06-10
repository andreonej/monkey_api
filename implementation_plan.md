# Implementation Plan: Phase 2 - Project-Level Scripts & Token Refresh

This document tracks the technical implementation plan for project-level configurations, asynchronous script execution (allowing token requests/refreshes), and UI enhancements.

## Proposed Changes

---

### Backend Services & IPC

#### 1. [MODIFY] [scriptRunner.js](file:///c:/Users/Jmand/Documents/webs/monkeyAPI/app_build/electron/services/scriptRunner.js)
- Import `httpEngine`.
- Expose `monkey.sendRequest(options)` to allow scripts to perform asynchronous HTTP calls.
- Convert `runPreRequest` and `runPostResponse` to `async` functions.
- Wrap user script code in an `(async () => { ... })()` block, run in VM context, and await the returned promise.

#### 2. [MODIFY] [fileManager.js](file:///c:/Users/Jmand/Documents/webs/monkeyAPI/app_build/electron/services/fileManager.js)
- Add `updateProject(projectPath, settings)` to merge and save settings (baseUrl, scripts, etc.) into `monkey-project.json`.

#### 3. [MODIFY] [main.js](file:///c:/Users/Jmand/Documents/webs/monkeyAPI/app_build/electron/main.js)
- Register `fs:updateProject` handler to execute `fileManager.updateProject`.

#### 4. [MODIFY] [preload.js](file:///c:/Users/Jmand/Documents/webs/monkeyAPI/app_build/electron/preload.js)
- Expose `fs.updateProject` IPC invocation to the renderer.

---

### React Stores

#### 5. [MODIFY] [workspaceStore.js](file:///c:/Users/Jmand/Documents/webs/monkeyAPI/app_build/src/store/workspaceStore.js)
- Implement `updateProjectSettings(settings)` action to persist edits and reload the project metadata.

#### 6. [MODIFY] [responseStore.js](file:///c:/Users/Jmand/Documents/webs/monkeyAPI/app_build/src/store/responseStore.js)
- Update `sendRequest` pipeline to run Project-level Pre-Request script first, and Project-level Post-Response script last.

---

### React Components & UI

#### 7. [NEW] [ProjectSettingsModal.jsx](file:///c:/Users/Jmand/Documents/webs/monkeyAPI/app_build/src/components/Sidebar/ProjectSettingsModal.jsx)
- A settings dialog allowing users to edit Name, Base URL, Description, Pre-request script, and Post-response script at the project level.

#### 8. [MODIFY] [Sidebar.jsx](file:///c:/Users/Jmand/Documents/webs/monkeyAPI/app_build/src/components/Sidebar/Sidebar.jsx)
- Add a Settings gear icon in `sidebar-actions-buttons` that triggers the `ProjectSettingsModal`.

#### 9. [MODIFY] [ScriptEditor.jsx](file:///c:/Users/Jmand/Documents/webs/monkeyAPI/app_build/src/components/RequestEditor/ScriptEditor.jsx)
- Modify CSS flex layouts so that the script textareas fill all available vertical height.
