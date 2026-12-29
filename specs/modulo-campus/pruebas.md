# Pruebas: Campus

**4.4 · Contadores.** La [regresión de Áreas](../modulo-areas/pruebas.md) verifica versiones, rechazo por contador previo inconsistente, actualización parcial, idempotencia y retorno en emulador. El 29 de diciembre de 2026 se verificó el [lote 4.4](../migracion/etapa-4-4-areas-local.md) en staging. La tabla de Campus y dos lecturas directas coincidieron con el conteo de 17 y 12. Solo cambiaron los contadores y las fechas de actualización de ambas sedes. Las reservas de Campus se conservaron y no se usó la reconciliación manual.

Estos escenarios definen la aceptación del módulo aprobado.

## Backend y seguridad

- CAM-001: `admin` activo puede listar; `usuario`, anónimo y perfil inactivo son rechazados.
- CAM-002: toda lectura o escritura directa a `campus` y `campus_claves` es rechazada.
- CAM-003: alta válida crea Campus activo, contadores en cero, dos reservas y fechas de servidor en una transacción.
- CAM-004: código vacío, inválido o de más de 20 caracteres es rechazado sin escrituras parciales.
- CAM-005: nombre vacío o de más de 120 caracteres es rechazado sin escrituras parciales.
- CAM-006: notas vacías se guardan como `null` y más de 1,000 caracteres se rechazan.
- CAM-007: códigos equivalentes por mayúsculas o diacríticos producen `campus-code-exists`, incluso ante altas concurrentes.
- CAM-008: nombres equivalentes por mayúsculas, diacríticos o espacios producen `campus-name-exists`, incluso ante altas concurrentes.
- CAM-009: renombrar o corregir código conserva `campusId`, fecha de creación y contadores y sustituye únicamente las reservas modificadas.
- CAM-010: una edición inválida conserva Campus y reservas anteriores.
- CAM-011: activar y desactivar solo cambia estado y fecha de actualización; repetir el estado vigente es idempotente.
- CAM-012: eliminar un Campus libre elimina documento y dos reservas en una transacción.
- CAM-013: cualquier referencia de un consumidor aprobado produce `campus-in-use` y no modifica datos.
- CAM-014: un fallo al comprobar referencias produce `campus-reconciliation-required` y no elimina nada.
- CAM-015: 101 Campus producen `campus-capacity-exceeded` y nunca una lista parcial.
- CAM-016: el listado se ordena por nombre normalizado y no expone normalización, hashes ni reservas.
- CAM-017: ningún payload administrativo puede fijar estado inicial, contadores, identificadores o fechas.
- CAM-018: errores y registros no incluyen tokens, stack traces, hashes, datos de reservas ni credenciales.

## Interfaz y navegación

- CAM-019: `Campus` aparece dentro de `Configuraciones` solo para `admin` y únicamente después de implementar y autorizar el módulo.
- CAM-020: alta y edición usan `AppDialog` y contienen exclusivamente Código, Nombre y Notas.
- CAM-021: búsqueda automática por código, nombre o notas ocupa todo el ancho, reinicia página y el paginador limita a 10 registros.
- CAM-022: la tabla presenta Código, Nombre, Notas, Áreas, Activos, Estado y acciones iconográficas sin permitir editar los contadores.
- CAM-023: carga, error, éxito y vacío se anuncian accesiblemente y las operaciones concurrentes permanecen bloqueadas.
- CAM-024: tabla, controles, tooltips, foco y diálogos funcionan por teclado y desde 320 px.
- CAM-025: la confirmación de eliminación identifica código y nombre, explica la restricción por referencias y conserva el registro ante `campus-in-use`.

## Integración futura

- CAM-026: un Campus inactivo no aparece en catálogos para nuevas Áreas, coberturas, asignaciones o Activos, pero una referencia histórica vigente puede conservarlo.
- CAM-027: crear, eliminar o transferir un Área ajusta `cantidadAreas` de forma atómica sin aceptar valores del cliente.
- CAM-028: crear, eliminar, restaurar o transferir un Activo ajusta `cantidadActivos` de forma atómica sin aceptar valores del cliente.
- CAM-029: los contadores pueden reconciliarse desde las fuentes canónicas y nunca sustituyen la comprobación de referencias para eliminar.
- CAM-030: una coordinación institucional puede asociarse a FCS y TUP mediante coberturas distintas sin duplicar su identidad canónica.
- CAM-031: el despliegue no crea automáticamente documentos FCS, TUP ni otros datos de negocio.

Los escenarios CAM-026 a CAM-030 se implementarán en los módulos consumidores correspondientes; se conservan aquí para definir el contrato que Campus deberá soportar.

## Criterios obligatorios para permisos granulares

- CAM-032: `admin` conserva acceso total; `usuario` con `campus.ver` lista y navega, mientras otro `usuario`, un perfil inactivo y anónimo son rechazados. <!-- trace:required -->
- CAM-033: crear, editar, cambiar estado y eliminar exigen exactamente su acción canónica además de Ver; poseer otra acción no eleva acceso. <!-- trace:required -->
- CAM-034: la interfaz muestra Nuevo, Editar, Activar/Desactivar y Eliminar únicamente cuando corresponde, pero una invocación directa sin capacidad también es rechazada sin modificar Campus o reservas. <!-- trace:required -->
- CAM-035: un documento anterior sin `permisos.campus` se interpreta con acceso denegado para `usuario` y total para `admin`, sin migración ni escritura automática. <!-- trace:required -->
- CAM-036: el diálogo de Usuarios incorpora Campus como cuarto módulo, conserva dependencia de Ver, cancelación sin persistencia, accesibilidad y resumen de cero a cuatro módulos. <!-- trace:required -->
- CAM-037: después de habilitar el contrato de cuatro módulos, un payload anterior de tres módulos responde `user-permissions-invalid` y conserva íntegro el mapa previo. <!-- trace:required -->
- CAM-038: retirar `campus.ver` entra en vigor inmediatamente en backend y, tras revalidar, invalida lecturas o mutaciones pendientes, limpia solo Campus, cierra sus diálogos, elimina ruta y submenú y navega a Dashboard sin cerrar la sesión ni afectar otros módulos. <!-- trace:required -->
- CAM-039: revocar una acción distinta de la mutación activa no apaga su indicador; un cierre anterior tampoco altera una operación posterior. <!-- trace:required -->

## Evidencia local — 9 de noviembre de 2026

- 11 suites y 30 pruebas Angular aprobaron, incluidas navegación, columnas, contadores, formulario limitado a Código, Nombre y Notas, diálogos, búsqueda y paginación.
- 7 archivos y 36 pruebas unitarias de Functions aprobaron; 7 corresponden a validación, sanitización y contratos administrativos de Campus.
- Auth, Functions, Firestore y Storage Emulator aprobaron 5 archivos y 12 pruebas de integración, incluidas las 3 de Campus para doble reserva, mutaciones atómicas, concurrencia y denegación directa.
- Firestore Emulator se ejecutó en un puerto temporal alterno porque el puerto local 8080 pertenece a `iVMS-4200`; no se cerró ni modificó ese proceso y la configuración temporal no se conservó.
- Compilación de Functions, lint Angular/Functions, guardia visual, formato y build de staging aprobaron.
- El build aprobado genera `main-HWJHCEZJ.js`, `styles-CISTRGAV.css` y el módulo diferido de Campus `chunk-DMN2xbo-.js`.
- No se crearon documentos FCS, TUP ni otros datos de negocio durante las pruebas.

## Evidencia remota — 9 de noviembre de 2026

- Firestore Rules, las cinco Functions y Hosting se desplegaron por separado y únicamente a `inventario-stg`.
- `listCampuses`, `createCampus`, `updateCampus`, `setCampusStatus` y `deleteCampus` están `ACTIVE` en Node.js 22, `us-central1`, con máximo 20 instancias.
- `listCampuses` rechazó una solicitud anónima con HTTP 401 y Firestore rechazó la lectura anónima directa de `campus` con HTTP 403.
- `/configuraciones/campus` respondió HTTP 200 y sirve `main-HWJHCEZJ.js`, `styles-CISTRGAV.css` y el módulo diferido `chunk-DMN2xbo-.js`.
- Una sesión administrativa confirmó Campus como cuarta opción de `Configuraciones`, encabezado, búsqueda, estado vacío y modal con únicamente Código, Nombre y Notas; el diálogo se canceló sin crear datos.
- No se desplegaron índices, Storage, secretos, migración ni producción. La aceptación visual móvil y el ciclo real de alta, edición, estado y eliminación permanecen pendientes.

## Evidencia de permisos granulares — 11 de noviembre de 2026

- El commit `2883ff57150bad1ef4fd3867a0d4ccd3190b9724` aprobó 71 pruebas Angular, 47 unitarias de Functions, 31 con Emulator Suite, 5 recorridos Chromium y 7 pruebas del verificador de trazabilidad.
- CAM-032–038 comprobaron denegación histórica, acción exacta, controles parciales, cuarto bloque de Usuarios, rechazo atómico del payload anterior y limpieza de estado tras revocación.
- Lint Angular/Functions, guardia visual, formato, builds de Functions y staging, `git diff --check` y auditoría de runtime con umbral high aprobaron; permanecen cuatro alertas moderadas transitivas ya aceptadas en ADR-002 y ninguna alta o crítica.
- Se desplegaron primero `bootstrapAuthorization`, las seis Functions administrativas de Usuarios y las cinco de Campus; las doce quedaron `ACTIVE` en Node.js 22 y `us-central1`. Después se desplegó únicamente Hosting.
- `/configuraciones/campus` respondió HTTP 200 y sirvió `main-AQFFZNH7.js`; `listCampuses` y `setAuthorizedUserPermissions` rechazaron solicitudes anónimas con HTTP 401.
- No se desplegaron Rules, Storage Rules, índices, datos, secretos ni producción. La aceptación autenticada con un usuario parcial y otro sin Campus permanece pendiente.

## Evidencia de revocación en sesión — 11 de noviembre de 2026

- CAM-038 aprobó en facade, página y Chromium sobre `4013c35ae9e8d6eb95bbcefe9321706a876ce5af`: retirar Ver limpia únicamente Campus, cierra sus diálogos y abandona su ruta sin cerrar sesión ni vaciar Categorías.

## Primera apertura desde Dashboard

- CAM-040: la ruta usa el perfil canónico de la sesión y el listado comprueba `campus.ver`. Con token coincidente se evitan la renovación forzada y la llamada separada a bootstrap. La revocación se aplica en la siguiente lectura. <!-- trace:required -->
- CAM-041: en los dos dominios oficiales de staging el guard y la lista usan `/api/listCampuses`. El proceso dirigido conserva mínimo cero, ejecuta el paquete de Campus y excluye imágenes y Storage. El emulador conserva el transporte del SDK. <!-- trace:required -->

En staging, cronometrar desde el clic en Campus con sesión iniciada en Dashboard hasta la primera fila visible o el estado vacío confirmado. Volver al Dashboard para repetir el recorrido. Correlacionar las horas con los POST y el arranque de la revisión en Cloud Run. Registrar por separado el estado de la función de autorización anterior.

## Publicación y mediciones en staging

El 3 de diciembre de 2026 se compararon dos versiones con la misma sesión administrativa, laptop, ubicación y los cuatro Campus existentes. Antes de cada ciclo se recargó el Dashboard y se esperó la bienvenida. El cronómetro empezó al enviar el clic en Campus y terminó al detectar la primera fila visible con acciones. Para la repetición se regresó al Dashboard y se volvió a pulsar Campus, sin recargar. El inicio de sesión y la preparación del Dashboard quedaron fuera de los tiempos.

Las métricas del número de instancias de Cloud Run permitieron identificar dos minutos en cero antes de cada muestra en frío. Los eventos de inicio y las solicitudes del servidor se cotejaron con el reloj UTC del navegador. La lectura se distinguió de la autorización por su posición en el recorrido y por el contrato de los dos POST ya comprobado en Chromium.

El [PR #17](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/17) llevó el ajuste a desarrollo y el [PR #18](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/18) lo integró en main. GitHub Actions aprobó los merges de [desarrollo efdf3c9](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/47198100443) y [main 28fd933](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/47198803362).

Se compiló una copia limpia de `d98ec8f` con `npm ci`, cuyo árbol coincide con el commit integrado. Se publicó primero `functions:listCampuses` y luego Hosting en `inventario-stg`. La nueva revisión `listcampuses-00003-zeh` recibió el 100 % del tráfico en us-central1 con Node 22, mínimo cero, máximo 20, una CPU y 256 MiB. Las otras 37 funciones mantuvieron sus revisiones y fechas. Se cotejaron seis archivos del paquete de Functions. El HTML, el favicon y los 13 archivos JS/CSS de Hosting coincidieron byte por byte con el build local, incluido `main-KGKLPTVJ.js`. La versión de Hosting `15be5e2d622b8d82` se publicó a las 21:01:11 UTC.

Pasaron 162 pruebas Angular, 53 unitarias de Functions, 53 de integración con emuladores y ocho de trazabilidad. Formato, lint, compilaciones y auditoría de runtime aprobaron (cinco moderadas, cero altas y cero críticas). El primer comando local de Angular apuntó a una configuración inexistente y el siguiente agotó el tiempo de arranque de Vitest. La suite completa pasó en serie. Chromium aprobó la primera apertura y la repetición de Campus. En Windows, el recorrido de Áreas alcanzó los 30 s mientras esperaba a sus funciones locales. Al iniciar esas funciones con peticiones anónimas en el emulador antes del recorrido, pasaron los doce casos de Chromium con sus límites originales.

El listado y la modalidad de autorización devolvieron 401 sin sesión, tanto en la URL directa como a través de Hosting. Un campo extra en la modalidad de navegación devolvió 400 en ambas rutas.

### Comparación desde Dashboard

Hosting servía la versión `9a7b4dd24091a5a9` y el listado usaba `listcampuses-00002-rok`. El Dashboard ya había completado la autenticación antes de cada clic. El guard hizo una segunda consulta a `bootstrapAuthorization`, cuya instancia estaba disponible, y luego llamó al listado en otro origen. La petición OPTIONS de Campus arrancó una instancia en cada ciclo y tardó 2969 y 1937 ms, respectivamente. Los POST posteriores del listado tardaron 533 y 471 ms. Al repetir, los POST del listado se resolvieron en 121 y 114 ms.

| Versión   | Clic UTC     | Listado antes del clic                  | Primera fila | Repetición UTC | Primera fila al repetir |
| --------- | ------------ | --------------------------------------- | -----------: | -------------- | ----------------------: |
| Anterior  | 20:34:46.903 | Cero instancias a las 20:32 y 20:33     |      4819 ms | 20:34:52.107   |                 1070 ms |
| Anterior  | 20:53:47.881 | Cero instancias a las 20:51 y 20:52     |      3410 ms | 20:53:51.589   |                  937 ms |
| Publicada | 21:02:43.203 | Instancia disponible tras el despliegue |      2909 ms | 21:02:47.261   |                 1642 ms |
| Publicada | 21:18:20.785 | Cero instancias a las 21:16 y 21:17     |      4808 ms | 21:18:26.863   |                 1551 ms |
| Publicada | 21:37:21.816 | Cero instancias a las 21:35 y 21:36     |      4033 ms | 21:37:26.846   |                 1560 ms |

La verificación inmediata se registra aparte y queda excluida de los promedios comparativos. La instancia existente atendió los cuatro POST, se vieron los cuatro Campus en ambas visitas y el diálogo Nuevo campus abrió y se canceló. Las comprobaciones en staging fueron de lectura.

En el primer arranque publicado, la autorización inició una nueva instancia y su POST duró 3025 ms. Esa instancia sirvió el listado en 153 ms. En la repetición los POST duraron 230 y 133 ms. Ambas aperturas mostraron las cuatro filas y usaron la ruta de Hosting sin OPTIONS para Campus.

En el segundo arranque publicado, la autorización inició otra instancia. Sus POST de autorización y listado tardaron 2561 y 122 ms. Al repetir tardaron 206 y 103 ms. Se visualizaron los mismos cuatro registros en ambas visitas. Los cuatro POST devolvieron 200 en la ruta de Hosting. En los dos ciclos publicados, el arranque de `bootstrapAuthorization` correspondió a la recarga previa del Dashboard y quedó fuera del cronómetro.

### Resultado

| Promedio de dos ciclos  |     Antes |   Después |  Cambio observado |
| ----------------------- | --------: | --------: | ----------------: |
| Primera fila en frío    | 4114,5 ms | 4420,5 ms |  +306 ms (+7,4 %) |
| Primera fila al repetir | 1003,5 ms | 1555,5 ms | +552 ms (+55,0 %) |

Los dos tiempos en frío publicados están dentro del rango de los controles anteriores. Las dos repeticiones publicadas superaron la repetición anterior más lenta. En las repeticiones, la suma media de los dos POST en Cloud Run pasó de 355 a 336 ms. La mayor espera visible quedó fuera de esos intervalos. Los registros disponibles no permiten atribuir la diferencia a Hosting, la red o el navegador por separado.

La muestra confirmó el mínimo cero, los permisos canónicos y la eliminación del preflight de Campus. En esta cuenta, laptop y ubicación, con cuatro filas, el ajuste no demostró una mejora del tiempo hasta visualizar los datos.

## Etapa 3.5 · CA-21

`admin-campuses.spec.ts`, `campuses-firestore.spec.ts` y `areas-firestore.spec.ts` contrastan lector, administrador, referencias y movimientos.

## Etapa 3.7 · Límites

Ejecutar `validate-catalog-bounds-3-7.mjs` con 99, 100 y 101 registros. Comprobar inactivos, alta al límite y rechazo explícito del exceso. [Expediente](../auditorias/etapa-3-7-rendimiento-costos.md).

## CAL-012 · Regresión

Revisar código, nombre y notas en el formulario y el recorrido de la tabla con encabezados. Conservar búsqueda y alcance de consulta. [Registro común de mediciones y pruebas pendientes](../auditorias/etapa-3-8-accesibilidad-documentacion.md).
