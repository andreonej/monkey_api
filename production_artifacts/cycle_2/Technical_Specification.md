# Especificacion Tecnica: Importacion y Clonado de Requests en MonkeyAPI

## Resumen Ejecutivo

MonkeyAPI debe incorporar una capa de importacion de requests sin perder funcionalidades existentes. La app hoy trabaja con proyectos locales, arbol de archivos y requests persistidos como `.monkey.json`. La estrategia recomendada es agregar un subsistema de importacion que normalice fuentes externas hacia ese formato nativo.

El alcance minimo aprobado para la primera etapa debe cubrir:

- Importar un request desde un comando cURL pegado por el usuario.
- Clonar un request existente con toda su configuracion.
- Preparar la arquitectura para importar colecciones o requests desde Bruno, Insomnia y Postman.

La prioridad es conservar la integridad del formato MonkeyAPI: metodo, URL, headers, query params, auth, body, scripts, tests y metadata deben preservarse cuando existan o mapearse de forma explicita cuando provengan de otro cliente.

## Objetivos

1. Permitir crear requests rapidamente desde fuentes reales usadas por usuarios.
2. Reducir friccion de migracion desde Bruno, Insomnia y Postman.
3. Mantener MonkeyAPI local-first, basado en archivos y compatible con el arbol actual.
4. Evitar cambios disruptivos en `httpEngine`, `requestStore` y el editor actual.
5. Crear una base extensible para nuevos importadores sin mezclar parsing externo con logica de UI.

## No Objetivos Iniciales

- No implementar una compatibilidad perfecta con el 100% de features de Postman, Insomnia o Bruno en la primera etapa.
- No ejecutar colecciones importadas como runner avanzado.
- No convertir automaticamente scripts complejos de Postman/Insomnia a scripts MonkeyAPI.
- No hacer sincronizacion bidireccional con archivos externos.
- No reemplazar el formato `.monkey.json`.

## Estado Actual Relevante

La app usa Electron + React + Vite.

El modelo nativo de request se guarda como `.monkey.json` con esta estructura base:

```json
{
  "meta": {
    "name": "Request name",
    "description": "",
    "seq": 1,
    "created": "ISO_DATE",
    "updated": "ISO_DATE"
  },
  "request": {
    "method": "GET",
    "url": "{{BASE_URL}}/",
    "headers": {},
    "params": {
      "query": {},
      "path": {}
    },
    "auth": {
      "type": "none"
    },
    "body": {
      "type": "none",
      "content": ""
    }
  },
  "scripts": {
    "preRequest": "",
    "postResponse": ""
  },
  "tests": ""
}
```

El proceso principal (`electron/services/fileManager.js`) ya centraliza lectura/escritura, creacion de carpetas, requests, proyectos y entornos. La UI llama a estos metodos a traves de `preload.js` y stores Zustand.

## Requisitos Funcionales

### RF1: Importar desde cURL pegado

El usuario debe poder pegar un comando cURL en un modal o panel de importacion.

El sistema debe parsear:

- Metodo HTTP: `-X`, `--request`, o inferido por presencia de body.
- URL completa.
- Headers: `-H`, `--header`.
- Body raw: `-d`, `--data`, `--data-raw`, `--data-binary`, `--json`.
- Query params desde la URL.
- Content-Type para sugerir tipo de body.
- Basic auth cuando venga como `-u user:pass` o `--user`.

Resultado esperado:

- Crear un `.monkey.json` nuevo en la carpeta/proyecto seleccionado.
- Mostrar una vista previa antes de guardar.
- Permitir editar el nombre del request antes de importarlo.

### RF2: Clonar request existente

El usuario debe poder clonar un request desde el arbol lateral o desde una pestana abierta.

El clon debe preservar:

- `request.method`
- `request.url`
- `request.headers`
- `request.params`
- `request.auth`
- `request.body`
- `scripts.preRequest`
- `scripts.postResponse`
- `tests`
- `meta.description`

El clon debe regenerar:

- `meta.name`, agregando un sufijo como `Copy` o permitiendo editarlo.
- `meta.created`
- `meta.updated`
- Ruta de archivo unica.

No debe compartir referencias mutables con el request original en memoria.

### RF3: Importar desde archivos Bruno

El sistema debe preparar soporte para importar desde proyectos Bruno.

Formatos esperados:

- Archivos `.bru`.
- Estructura de carpetas usada por Bruno.
- Variables o entornos cuando sean detectables.

Primera etapa Bruno:

- Leer una carpeta o archivos `.bru`.
- Convertir cada request Bruno a `.monkey.json`.
- Preservar jerarquia de carpetas cuando sea razonable.
- Mapear metodo, URL, headers, query params, auth y body.
- Marcar campos no soportados en `meta.importWarnings`.

### RF4: Importar desde Insomnia

El sistema debe preparar soporte para exportaciones JSON/YAML de Insomnia.

Primera etapa Insomnia:

- Leer archivo exportado.
- Detectar resources de tipo request, request_group y environment.
- Convertir requests a `.monkey.json`.
- Preservar grupos como carpetas.
- Importar entornos cuando el formato sea simple y compatible.
- Registrar advertencias para scripts/plugins no compatibles.

### RF5: Importar desde Postman

El sistema debe preparar soporte para Postman Collection v2.1.

Primera etapa Postman:

- Leer `collection.json`.
- Convertir items y sub-items a carpetas/requests.
- Mapear method, url, headers, query, auth y body.
- Importar variables de collection/environment cuando sea posible.
- Registrar scripts `prerequest` y `test` como texto cuando puedan mapearse a `scripts.preRequest` y `tests`, sin intentar garantizar compatibilidad runtime.

### RF6: Vista previa de importacion

Antes de escribir archivos, la UI debe mostrar:

- Fuente detectada: cURL, MonkeyAPI clone, Bruno, Insomnia, Postman.
- Cantidad de requests a importar.
- Lista de nombres y metodos.
- Carpeta destino.
- Warnings por request.
- Conflictos de nombres/rutas.

El usuario debe poder confirmar o cancelar.

### RF7: Manejo de conflictos

Si el archivo destino ya existe, el sistema debe:

- Proponer un nombre unico automaticamente.
- No sobrescribir por defecto.
- Permitir renombrar antes de confirmar.

### RF8: Trazabilidad de importacion

Cada request importado debe incluir metadata opcional:

```json
"import": {
  "source": "curl|clone|bruno|insomnia|postman",
  "sourceName": "original name or file",
  "importedAt": "ISO_DATE",
  "warnings": []
}
```

Esto no debe romper lectores actuales, porque queda como campo adicional.

## Requisitos No Funcionales

### RNF1: No romper funcionalidades actuales

La edicion, guardado, envio HTTP, scripts, tests, entornos y arbol de proyecto deben seguir funcionando igual.

### RNF2: Arquitectura extensible

Cada importador debe vivir en un modulo separado. La UI no debe parsear formatos externos directamente.

### RNF3: Seguridad

- No ejecutar scripts importados automaticamente.
- Tratar archivos externos como input no confiable.
- Validar rutas para impedir path traversal.
- No permitir que una importacion escriba fuera del proyecto destino.

### RNF4: Robustez

- Los importadores deben devolver resultados parciales con warnings en vez de fallar toda la importacion ante un request no compatible.
- Los errores deben ser legibles para el usuario.

### RNF5: Local-first

Toda importacion debe funcionar offline.

## Arquitectura Recomendada

### Stack

Mantener el stack actual:

- Electron main process para filesystem e importadores.
- React para UI.
- Zustand para estado.
- Vite para build.
- Node.js puro para parsers cuando sea posible.

Dependencias sugeridas:

- Para cURL: preferir una implementacion propia controlada para el subconjunto inicial o una dependencia pequena y mantenida si se confirma licencia/calidad.
- Para Postman/Insomnia JSON: usar parsing JSON nativo.
- Para YAML Insomnia: agregar dependencia YAML solo si se decide soportar YAML en primera etapa.
- Para Bruno `.bru`: evaluar parser simple basado en bloques o dependencia oficial si existe una opcion estable. Si no, implementar parser minimo para request/method/url/headers/body.

### Nuevos modulos backend

Crear carpeta:

```text
app_build/electron/services/importers/
```

Modulos propuestos:

```text
importService.js
normalizer.js
pathUtils.js
curlImporter.js
cloneImporter.js
brunoImporter.js
insomniaImporter.js
postmanImporter.js
```

Responsabilidades:

- `importService.js`: orquestar deteccion, preview y escritura.
- `normalizer.js`: convertir modelos intermedios a `.monkey.json`.
- `pathUtils.js`: generar nombres de archivo seguros y evitar colisiones.
- `curlImporter.js`: parsear cURL hacia modelo intermedio.
- `cloneImporter.js`: duplicar un `.monkey.json` existente.
- `brunoImporter.js`: leer `.bru` o carpetas Bruno.
- `insomniaImporter.js`: leer exportaciones Insomnia.
- `postmanImporter.js`: leer colecciones Postman.

### Modelo intermedio

Todos los importadores deben producir una estructura comun:

```json
{
  "name": "Request name",
  "description": "",
  "folderPath": ["optional", "folder"],
  "method": "GET",
  "url": "https://example.com",
  "headers": {},
  "query": {},
  "pathParams": {},
  "auth": { "type": "none" },
  "body": { "type": "none", "content": "" },
  "scripts": {
    "preRequest": "",
    "postResponse": ""
  },
  "tests": "",
  "source": {
    "type": "curl",
    "name": "",
    "warnings": []
  }
}
```

El normalizador convierte esto a `.monkey.json`.

### Nuevos IPC

Agregar en `main.js`:

```js
ipcMain.handle('import:preview', async (_, payload) => importService.preview(payload));
ipcMain.handle('import:commit', async (_, payload) => importService.commit(payload));
ipcMain.handle('import:cloneRequest', async (_, payload) => importService.cloneRequest(payload));
ipcMain.handle('import:selectFile', async (_, options) => dialog.showOpenDialog(...));
ipcMain.handle('import:selectDirectory', async (_, options) => dialog.showOpenDialog(...));
```

Agregar en `preload.js`:

```js
import: {
  preview: (payload) => ipcRenderer.invoke('import:preview', payload),
  commit: (payload) => ipcRenderer.invoke('import:commit', payload),
  cloneRequest: (payload) => ipcRenderer.invoke('import:cloneRequest', payload),
  selectFile: (options) => ipcRenderer.invoke('import:selectFile', options),
  selectDirectory: (options) => ipcRenderer.invoke('import:selectDirectory', options),
}
```

### UI Recomendada

Agregar un modal `ImportRequestModal`.

Ubicaciones de entrada:

- Boton en el sidebar junto a crear request/carpeta.
- Opcion contextual sobre carpeta/proyecto: `Import`.
- Opcion contextual sobre request: `Clone`.
- Accion desde pestana activa: `Clone request`.

Tabs del modal:

1. `cURL`
   - Textarea para pegar comando.
   - Boton `Preview`.
2. `File`
   - Elegir fuente: Bruno, Insomnia, Postman, Auto-detect.
   - Selector de archivo/carpeta.
3. `Preview`
   - Lista de requests detectados.
   - Warnings.
   - Destino.
   - Confirmar importacion.

## Flujo de Datos

### cURL

1. Usuario abre modal y pega cURL.
2. Renderer llama `window.monkeyApi.import.preview({ type: 'curl', input, targetPath })`.
3. Main process parsea con `curlImporter`.
4. `normalizer` genera preview de `.monkey.json`.
5. UI muestra resultado.
6. Usuario confirma.
7. Renderer llama `import.commit`.
8. `importService` escribe archivos en proyecto/carpeta destino.
9. `workspaceStore.refreshProject()` actualiza el arbol.

### Clone

1. Usuario elige `Clone`.
2. Renderer envia path actual y destino.
3. Main lee request original.
4. `cloneImporter` duplica profundamente y ajusta metadata.
5. `importService` genera nombre/ruta unica.
6. Se guarda el nuevo `.monkey.json`.
7. UI refresca proyecto y opcionalmente abre el clon.

### Postman/Insomnia/Bruno

1. Usuario selecciona archivo/carpeta.
2. Main detecta tipo por extension/contenido.
3. Importador produce modelo intermedio.
4. Normalizador produce preview.
5. Usuario confirma.
6. Se escriben requests/carpetas/entornos compatibles.

## Mapeos Iniciales

### cURL a MonkeyAPI

- URL base con query: `request.url` debe conservar URL limpia o completa. Recomendado: conservar URL completa y tambien llenar `params.query` para edicion.
- `-H "Key: Value"`: `request.headers.Key = Value`.
- `-d`: `request.body.type = "raw"`, `content = raw`.
- JSON detectado: `request.body.type = "json"` si el editor lo soporta; si no, usar `raw` y header `Content-Type`.
- `-u user:pass`: `request.auth = { type: "basic", username, password }` si el motor lo soporta; si no, convertir a header Authorization.

### Postman a MonkeyAPI

- `item.name` -> `meta.name`.
- `request.method` -> `request.method`.
- `request.url.raw` -> `request.url`.
- `request.header[]` -> `request.headers`.
- `request.auth` -> `request.auth` con warnings para tipos no soportados.
- `request.body.raw` -> `request.body.content`.
- `event.listen === "prerequest"` -> `scripts.preRequest`.
- `event.listen === "test"` -> `tests`.

### Insomnia a MonkeyAPI

- Request resource name -> `meta.name`.
- Method/url/header/body -> campos equivalentes.
- Request groups -> carpetas.
- Environments -> archivos `environments/*.env.json` cuando sean variables simples.

### Bruno a MonkeyAPI

- Nombre de archivo/campo meta -> `meta.name`.
- Method/url/headers/body desde `.bru`.
- Estructura de carpetas -> carpetas MonkeyAPI.
- Scripts/tests Bruno -> preservar texto si es compatible o registrar warning.

## Riesgos

1. cURL real tiene muchas variantes y escaping complejo en Windows/Linux/macOS.
2. Postman/Insomnia/Bruno tienen modelos mas ricos que MonkeyAPI actual.
3. Scripts importados pueden usar APIs incompatibles.
4. Variables de entorno tienen sintaxis diferente entre herramientas.
5. Un parser incompleto puede generar requests visualmente correctos pero semanticamente distintos.

## Mitigaciones

- Implementar primero cURL + clone con tests unitarios.
- Usar preview obligatoria antes de escribir.
- Registrar warnings visibles.
- Preservar texto original en metadata cuando haya conversion parcial.
- No ejecutar scripts importados sin intervencion del usuario.
- Disenar importadores como modulos reemplazables.

## Preguntas Abiertas

1. Para cURL, preferimos importar solo un request por pegado o permitir multiples comandos pegados?
2. En Postman/Insomnia, si hay environments, deben importarse automaticamente o pedir confirmacion separada?
3. Para Bruno, la prioridad es importar un proyecto Bruno completo o archivos `.bru` sueltos?
4. Como deberia nombrarse el clon por defecto: `Nombre Copy`, `Nombre (copy)`, o `Nombre - copia`?
5. Queremos conservar scripts externos como texto aunque no sean compatibles, o dejarlos fuera con warning?

## Plan de Implementacion Propuesto

### Fase 1: Base segura y clonacion

- Crear `importService`, `normalizer`, `pathUtils`, `cloneImporter`.
- Agregar IPC `import:cloneRequest`.
- Agregar accion `Clone` en request existente.
- Refrescar arbol y abrir clon despues de crearlo.
- Validar que el clon conserva configuracion completa.

### Fase 2: Importacion cURL

- Crear `curlImporter`.
- Agregar modal con textarea y preview.
- Mapear metodo, URL, headers, query, body y basic auth.
- Crear tests para cURL comunes.

### Fase 3: Preview/commit generico

- Agregar `import:preview` e `import:commit`.
- Unificar preview para cURL y futuros archivos.
- Manejar conflictos de nombres y warnings.

### Fase 4: Postman Collection v2.1

- Crear `postmanImporter`.
- Importar colecciones JSON.
- Preservar carpetas/items.
- Mapear scripts como texto con warnings.

### Fase 5: Insomnia

- Crear `insomniaImporter`.
- Soportar export JSON inicialmente.
- Evaluar YAML despues.

### Fase 6: Bruno

- Crear `brunoImporter`.
- Soportar carpetas Bruno y `.bru` sueltos.
- Priorizar method/url/headers/body y jerarquia.

## Criterios de Aceptacion

- Clonar un request existente crea un archivo nuevo y conserva request, auth, params, headers, body, scripts y tests.
- Importar cURL simple `curl https://api.example.com/users` crea request GET valido.
- Importar cURL con headers y body crea request con metodo/body/headers correctos.
- El usuario ve preview antes de guardar.
- La importacion nunca sobrescribe archivos existentes sin decision explicita.
- El arbol lateral se refresca despues de importar.
- Los requests importados pueden abrirse, editarse, guardarse y ejecutarse con el flujo actual.
- Los formatos no soportados devuelven errores claros, no pantallas rotas.

## Decision Recomendada

Aprobar una implementacion incremental:

1. Clonado completo.
2. cURL con preview.
3. Infraestructura generica de importacion.
4. Postman.
5. Insomnia.
6. Bruno.

Este orden entrega valor rapido y reduce riesgo tecnico antes de abordar formatos externos mas complejos.
