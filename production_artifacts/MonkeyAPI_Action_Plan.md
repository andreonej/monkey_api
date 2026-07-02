# MonkeyAPI Action Plan

## Objetivo

Convertir MonkeyAPI de una base alfa funcional en un cliente de APIs local-first estable, usable y extensible, inspirado en Bruno pero con identidad propia.

Este plan esta pensado para que un agente dev pueda retomarlo por fases. Cada fase incluye objetivo, alcance, archivos probables, criterios de aceptacion y notas de implementacion.

## Estado Actual Detectado

Stack principal:

- Electron main process para filesystem, HTTP, scripts e importadores.
- React + Vite para renderer.
- Zustand para estado.
- Axios para ejecucion HTTP.
- Formato local `.monkey.json`.

Capacidades existentes:

- Workspaces y proyectos locales.
- Arbol de carpetas y requests.
- Editor de URL, metodo, params, headers, auth, body, scripts/tests.
- Environments y variables runtime.
- Response viewer con body, headers, tests, consola y log.
- Chaining de requests.
- Importacion desde cURL, Postman, Insomnia y Bruno.
- Clonado de requests.
- Drag and drop basico para mover items.
- Build de produccion funcional.

Riesgos actuales:

- No hay test suite automatizada.
- Hay posibles listeners duplicados para logs.
- Varias acciones criticas usan `alert`, `confirm` y `prompt`.
- Validaciones de rutas y movimientos pueden endurecerse.
- La distribucion aun no tiene iconos, metadata completa ni firma.
- `dist` y logs generados aparecen como cambios en git despues del build.

## Prioridad Recomendada

1. Estabilizar base tecnica.
2. Mejorar UX diaria del cliente API.
3. Fortalecer importacion y migracion.
4. Agregar runner y automatizacion.
5. Pulir distribucion desktop.
6. Evolucionar hacia features diferenciales.

---

## Fase 1: Estabilizacion Tecnica

### Objetivo

Reducir bugs silenciosos y dejar una base segura para seguir agregando features sin romper flujos existentes.

### Tareas

- Agregar test runner.
- Crear tests unitarios para importadores y normalizadores.
- Crear tests para `httpEngine`.
- Corregir posible duplicacion de logs/listeners.
- Endurecer operaciones filesystem sensibles.
- Revisar `.gitignore` para logs, `dist` y `release`.

### Archivos Probables

- `app_build/package.json`
- `app_build/electron/services/httpEngine.js`
- `app_build/electron/services/fileManager.js`
- `app_build/electron/services/importers/importService.js`
- `app_build/electron/services/importers/pathUtils.js`
- `app_build/src/store/requestStore.js`
- `app_build/src/components/Console/RequestResponseConsole.jsx`
- `.gitignore`

### Detalle De Implementacion

#### 1. Test Runner

Recomendado: Vitest para renderer y modulos Node simples.

Agregar scripts:

```json
{
  "test": "vitest run",
  "test:watch": "vitest"
}
```

Crear tests para:

- `curlImporter`: GET simple, POST JSON, headers, auth basic, query params.
- `normalizer`: objeto legacy a array, metadata import, defaults.
- `pathUtils`: nombres unicos, sanitizacion, path traversal.
- `httpEngine`: headers deshabilitados, params deshabilitados, auth bearer/basic/apikey, variables `{{VAR}}`.

#### 2. Logs

Hoy hay registro global en `requestStore.js` y otro `useEffect` en `RequestResponseConsole.jsx`.

Decision recomendada:

- Mantener un unico listener global en `requestStore.js`.
- El componente `RequestResponseConsole.jsx` solo debe leer `logs` del store.
- Si el preload expone listener, agregar tambien una funcion de unsubscribe o evitar multiples registros.

#### 3. Filesystem Safety

Validar:

- No mover una carpeta dentro de si misma.
- No permitir mover items fuera del proyecto activo.
- No permitir imports o clones fuera del directorio target.
- Evitar overwrite por defecto.
- Normalizar rutas con `path.resolve`.

### Criterios De Aceptacion

- `npm run build` pasa.
- `npm run test` pasa.
- Enviar varias requests no duplica logs.
- Drag and drop no permite operaciones invalidas.
- Import/clone nunca escribe fuera del destino permitido.

---

## Fase 2: UX Basica De Producto

### Objetivo

Hacer que MonkeyAPI se sienta como una herramienta diaria y no como una UI tecnica en construccion.

### Tareas

- Reemplazar `alert`, `confirm`, `prompt` por modales/toasts consistentes.
- Agregar busqueda global de requests.
- Agregar command palette.
- Agregar shortcuts basicos.
- Mejorar empty states.
- Mejorar estados de error y loading.

### Archivos Probables

- `app_build/src/App.jsx`
- `app_build/src/App.css`
- `app_build/src/components/Sidebar/Sidebar.jsx`
- `app_build/src/components/Sidebar/TreeItem.jsx`
- `app_build/src/components/Sidebar/ImportRequestModal.jsx`
- `app_build/src/components/RequestEditor/UrlBar.jsx`
- `app_build/src/components/ResponseViewer/ResponseViewer.jsx`
- `app_build/src/store/workspaceStore.js`
- `app_build/src/store/requestStore.js`

### Componentes Nuevos Sugeridos

- `app_build/src/components/UI/ToastProvider.jsx`
- `app_build/src/components/UI/ConfirmDialog.jsx`
- `app_build/src/components/UI/CommandPalette.jsx`
- `app_build/src/components/Search/GlobalSearch.jsx`

### Shortcuts Sugeridos

- `Ctrl+Enter`: enviar request.
- `Ctrl+S`: guardar request.
- `Ctrl+K`: abrir command palette.
- `Ctrl+P`: buscar request.
- `Ctrl+W`: cerrar tab activo.
- `Ctrl+D`: clonar request activo.

### Command Palette: Acciones Iniciales

- New Request.
- New Folder.
- Import cURL.
- Search Requests.
- Save Request.
- Send Request.
- Clone Active Request.
- Manage Environments.

### Criterios De Aceptacion

- No quedan `alert`, `confirm` ni `prompt` en flujos principales.
- El usuario puede encontrar un request por nombre, metodo o URL.
- Los shortcuts funcionan sin romper inputs/textareas.
- Empty states guian al usuario a crear/importar.

---

## Fase 3: Editor De Requests Profesional

### Objetivo

Elevar el editor para cubrir flujos reales de testing de APIs sin friccion.

### Tareas

- Agregar paneles redimensionables entre editor y response.
- Agregar raw request preview.
- Mejorar body `form-data` y `urlencoded` como tablas.
- Agregar deteccion de variables faltantes antes de enviar.
- Agregar save state claro y autoguardado opcional.
- Agregar historial local de responses por request.

### Archivos Probables

- `app_build/src/components/RequestEditor/RequestEditor.jsx`
- `app_build/src/components/RequestEditor/UrlBar.jsx`
- `app_build/src/components/RequestEditor/BodyEditor.jsx`
- `app_build/src/components/RequestEditor/ParamsEditor.jsx`
- `app_build/src/components/RequestEditor/HeadersEditor.jsx`
- `app_build/src/components/ResponseViewer/ResponseViewer.jsx`
- `app_build/src/store/requestStore.js`
- `app_build/src/store/responseStore.js`
- `app_build/electron/services/httpEngine.js`
- `app_build/electron/services/fileManager.js`

### Raw Request Preview

Mostrar antes de enviar:

- Metodo final.
- URL final con variables interpoladas.
- Query params finales.
- Headers finales.
- Body final.
- Variables sin resolver.

Debe reutilizar logica del engine o exponer una funcion compartida para evitar diferencias entre preview y request real.

### Body Editor

Mejorar soporte:

- `json`: textarea con format y error inline.
- `text/xml/html`: textarea.
- `form-data`: tabla con enabled, key, value, type text/file.
- `urlencoded`: tabla con enabled, key, value.

Nota: actualmente `BodyEditor` usa `form-data`, pero `httpEngine` espera `formdata`. Hay que unificar nombres o soportar alias.

### Criterios De Aceptacion

- El usuario puede ver exactamente que se enviara antes de ejecutar.
- Variables faltantes se muestran de forma clara.
- Body form-data/urlencoded se edita sin escribir texto manual.
- El cambio de panel no pierde estado.

---

## Fase 4: Importacion Y Migracion

### Objetivo

Hacer que migrar desde otras herramientas sea confiable, revisable y amigable.

### Tareas

- Mejorar preview de importacion como arbol.
- Agregar resolucion de conflictos por item.
- Permitir renombrado masivo.
- Soportar multiples cURL pegados.
- Agregar importacion OpenAPI/Swagger.
- Importar environments como paso separado y confirmable.
- Agregar exportacion MonkeyAPI.

### Archivos Probables

- `app_build/src/components/Sidebar/ImportRequestModal.jsx`
- `app_build/electron/services/importers/importService.js`
- `app_build/electron/services/importers/curlImporter.js`
- `app_build/electron/services/importers/postmanImporter.js`
- `app_build/electron/services/importers/insomniaImporter.js`
- `app_build/electron/services/importers/brunoImporter.js`
- `app_build/electron/services/importers/normalizer.js`
- `app_build/electron/services/importers/pathUtils.js`
- `app_build/electron/main.js`
- `app_build/electron/preload.js`

### OpenAPI Importer

Crear:

- `app_build/electron/services/importers/openApiImporter.js`

Soporte inicial:

- OpenAPI 3.x JSON.
- `paths` + methods.
- `operationId` o fallback `METHOD path`.
- Query params.
- Path params.
- Headers simples.
- Request body JSON example/schema si existe.
- Servers como `BASE_URL`.

### Preview De Importacion

Debe mostrar:

- Fuente detectada.
- Total de requests.
- Arbol destino.
- Conflictos de nombre.
- Warnings.
- Environments detectados.
- Acciones: importar todo, desmarcar items, renombrar, cancelar.

### Criterios De Aceptacion

- Importar cURL multiple crea varios requests.
- Importar Postman/Insomnia/Bruno muestra conflictos antes de escribir.
- OpenAPI JSON simple genera requests navegables.
- Importar nunca sobrescribe sin decision explicita.

---

## Fase 5: Runner Y Automatizacion

### Objetivo

Pasar de cliente manual a herramienta capaz de ejecutar flujos completos.

### Tareas

- Crear collection/folder runner.
- Ejecutar requests por carpeta/proyecto.
- Definir orden de ejecucion.
- Agregar stop-on-fail.
- Agregar retry/delay.
- Reporte de ejecucion.
- Variables encadenadas entre requests.

### Archivos Probables

- `app_build/src/components/Chaining/ChainRunner.jsx`
- `app_build/src/components/Runner/CollectionRunner.jsx`
- `app_build/src/store/responseStore.js`
- `app_build/src/store/requestStore.js`
- `app_build/electron/services/httpEngine.js`
- `app_build/electron/services/scriptRunner.js`
- `app_build/electron/services/fileManager.js`

### Componentes Nuevos Sugeridos

- `app_build/src/components/Runner/RunnerPanel.jsx`
- `app_build/src/components/Runner/RunnerReport.jsx`
- `app_build/src/components/Runner/RunnerSettings.jsx`

### Runner Settings

- Scope: folder, project, selected requests.
- Environment.
- Iterations.
- Delay ms.
- Stop on first failure.
- Retry count.
- Timeout.

### Reporte

Mostrar:

- Total ejecutadas.
- Pass/fail.
- Status por request.
- Tiempo total.
- Errores.
- Tests fallidos.
- Export JSON del reporte.

### Criterios De Aceptacion

- Se puede ejecutar una carpeta completa.
- El runner muestra progreso.
- Fallos no rompen toda la UI.
- El reporte persiste al menos durante la sesion.

---

## Fase 6: Environments Y Secretos

### Objetivo

Mejorar el manejo de variables para proyectos reales y reducir riesgo de exponer secretos.

### Tareas

- Definir scopes de variables.
- Agregar secret masking.
- Agregar variables globales/workspace/project/environment/runtime.
- Agregar inspector de resolucion.
- Permitir copiar variable como `{{NAME}}`.
- Detectar variables no usadas o faltantes.

### Archivos Probables

- `app_build/src/store/environmentStore.js`
- `app_build/src/components/Environment/EnvironmentSelector.jsx`
- `app_build/src/components/Environment/EnvironmentEditor.jsx`
- `app_build/electron/services/fileManager.js`
- `app_build/electron/services/httpEngine.js`
- `app_build/electron/services/scriptRunner.js`

### Modelo Sugerido

```json
{
  "name": "local",
  "color": "#4ade80",
  "variables": {
    "BASE_URL": {
      "value": "http://localhost:3000",
      "secret": false,
      "enabled": true
    },
    "TOKEN": {
      "value": "abc",
      "secret": true,
      "enabled": true
    }
  }
}
```

Mantener compatibilidad con modelo legacy:

```json
{
  "variables": {
    "BASE_URL": "http://localhost:3000"
  }
}
```

### Criterios De Aceptacion

- Variables legacy siguen funcionando.
- Secretos aparecen enmascarados en UI.
- Inspector explica de donde viene cada variable.
- Requests avisan si hay variables sin resolver.

---

## Fase 7: Distribucion Desktop

### Objetivo

Preparar MonkeyAPI para ser usado como app instalable sin detalles de desarrollo visibles.

### Tareas

- Agregar iconos reales.
- Completar metadata de `package.json`.
- Definir app name/product name.
- Revisar `electron-builder`.
- Separar logs dev/prod.
- Limpiar artefactos versionados.
- Preparar release checklist.

### Archivos Probables

- `app_build/package.json`
- `app_build/electron/main.js`
- `.gitignore`
- `app_build/build/icon.ico`
- `app_build/build/icon.png`
- `app_build/build/icon.icns`

### Metadata Recomendada

Agregar:

- `author`
- `homepage`
- `repository`
- `license`
- `productName`

### Criterios De Aceptacion

- Build no usa icono default de Electron.
- No se generan cambios indeseados en git al correr build.
- App empaquetada abre correctamente.
- Logs dev no se escriben en produccion.

---

## Fase 8: Features Diferenciales

### Objetivo

Construir identidad propia sobre la base Bruno-like.

### Ideas

- Local request history por endpoint.
- Diff entre dos responses.
- Timeline por request.
- Smart variables inspector.
- Mock server local desde coleccion.
- OpenAPI coverage: que endpoints del spec ya tienen request.
- Generate request from response.
- Generate tests desde response actual.
- Snapshots de response para regresion.
- Plantillas de scripts.
- Workspace health dashboard.

### Prioridad Sugerida

1. Response diff.
2. Snapshots de response.
3. OpenAPI coverage.
4. Mock server local.
5. Generacion asistida de tests.

### Criterios De Aceptacion

- Cada feature debe resolver un flujo concreto.
- No agregar IA/generacion si antes no hay buen estado observable y editable.
- Mantener todo local-first por defecto.

---

## Checklist Para Cada Fase

Antes de cerrar una fase:

- [ ] `npm run build` pasa.
- [ ] `npm run test` pasa si existe test suite.
- [ ] No quedan cambios generados innecesarios.
- [ ] No se rompe compatibilidad con `.monkey.json` existente.
- [ ] Se probaron manualmente create/open/save/send/import.
- [ ] Se documentan limitaciones conocidas.

## Orden De Ejecucion Sugerido Para Un Agente Dev

1. Leer este documento completo.
2. Revisar `git status --short`.
3. Ejecutar `npm run build` para confirmar base.
4. Implementar solo una fase o subfase por vez.
5. Mantener cambios chicos y verificables.
6. Actualizar este documento marcando tareas completadas si el usuario lo pide.

## Primer Sprint Recomendado

Alcance:

- Agregar Vitest.
- Tests para importadores criticos.
- Eliminar listener duplicado de consola.
- Endurecer `moveItem`.
- Actualizar `.gitignore`.

Resultado esperado:

- Base mas confiable.
- Menos ruido en git.
- Menor riesgo para fases UX posteriores.

