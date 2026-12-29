# Pruebas: Áreas

**Integración posterior al cierre · 29 de diciembre.** Se ejecutaron de nuevo las cinco suites sintéticas de Categorías, Fabricantes y Áreas en un emulador aislado. Pasaron 46 de 46, sin omisiones. Sobre las 44 históricas se añadieron dos casos de Áreas. Uno verifica la simulación por defecto con fetch deshabilitado. El otro intercala dos operadores con el mismo saldo inicial y comprueba que se concilia el segundo sin duplicar reservas ni contadores. [Procedimiento reproducible](../migracion/etapa-4-4-areas-local.md#manual-del-adaptador). No se abrió la aplicación real.

**4.4 · 29 de diciembre de 2026.** La nueva vigencia se vinculó a la decisión de Sistemas. Con esa huella se verificó otra vez el retorno aislado. Tras la transacción en staging, la lectura independiente y la repetición de solo lectura dieron 29 pares y cero cambios adicionales. Las tres páginas de Áreas coincidieron fila por fila antes y después de recargar y al regresar desde Campus. Se cotejaron las dos páginas de cada filtro de sede, homónimos, las coordinaciones independientes y la ausencia de alta duplicada para la sala existente. La [evidencia de cierre](../migracion/etapa-4-4-areas-local.md) separa la consulta del catálogo del registro automático de acceso.

**4.4 · Verificación previa a la incorporación.** El 28 de diciembre de 2026 se ejecutaron 44 comprobaciones TAP de los tres catálogos, incluidas agrupaciones. El primer intento dio 43/44 por una aserción que calculaba una huella de nota sin la serialización canónica. Tras corregir la expectativa pasaron 44/44 sin omisiones. [Pruebas del lote](../../scripts/migracion/pruebas-lote-areas.mjs) con datos sintéticos, dos sedes, equivalencia sin cambio de nombre, reserva interpuesta, versiones, identidad, contadores, pérdida de respuesta, reanudación y protección de retorno. Se comprobó el CLI sin modo ni red y la denegación sin acta, por base o proyecto distinto. Restauración aislada de diez documentos, ensayo local de 27 pares con dos actualizaciones parciales, repetición sin cambios y retorno por versión al saldo y campos iniciales. La evidencia individual queda fuera de Git.

**Ensayo 4.4 · 28 de diciembre de 2026.** Con los validadores compilados, `node --no-experimental-fetch --test scripts/migracion/pruebas-areas.mjs` aprobó siete casos de normalización, homónimos, duplicados, Campus inactivo, reservas, contadores, historia, destinos, ausencia y capacidad. El [ensayo independiente](../migracion/etapa-4-4-areas-local.md) verificó el corte antes y después, cuatro referencias territoriales, claves y versiones previas. Proyección estable en las dos pasadas. El informe y la matriz filtrable están fuera de Git.

3.3.4–5 · Preservar referencias físicas y comprobar coberturas de ambos extremos. [Casos CA-06 y CA-20](../migracion/etapa-3-3.md) en `users-emulator.spec.ts`.

> Criterios aprobados — 12 de noviembre de 2026

Los criterios siguientes son obligatorios. Su presencia en una prueba no acredita ejecución; el manifiesto registra estructura y la matriz vincula el SHA realmente validado.

## Autorización y seguridad

- ARE-001: `admin` activo conserva acceso ordinario total; un `usuario` activo puede listar o administrar únicamente con `areas.ver` y la acción explícita correspondiente; perfil inactivo, capacidad ausente y solicitud anónima son rechazados. <!-- trace:required -->
- ARE-002: toda lectura o escritura directa a `areas` y `areas_claves` es rechazada. <!-- trace:required -->
- ARE-003: cada callable revalida Authentication, autorización base y perfil canónico activo; las operaciones ordinarias exigen la capacidad exacta y `reconcileAreaCounts` continúa exigiendo administrador canónico.
- ARE-004: errores y registros no exponen tokens, stack traces, reservas, hashes ni credenciales.

## Validación, identidad y Campus

- ARE-005: alta válida con Campus activo crea Área activa, reserva e incremento de `cantidadAreas` en una transacción. <!-- trace:required -->
- ARE-006: nombre vacío o mayor al límite y notas mayores al límite se rechazan sin escrituras parciales.
- ARE-007: Campus ausente, inexistente o inactivo se rechaza en alta sin crear reserva ni alterar contador.
- ARE-008: nombres equivalentes dentro del mismo Campus producen `area-name-exists`, incluso ante altas concurrentes. <!-- trace:required -->
- ARE-009: el mismo nombre normalizado puede existir en Campus distintos sin compartir reserva. Depende de D-ARE-001.
- ARE-010: renombrar conserva `areaId`, fecha de creación, Campus y contador y sustituye únicamente la reserva.
- ARE-011: una edición inválida conserva Área, reserva y contador anteriores.
- ARE-012: el catálogo del formulario expone solo identificador, código y nombre de Campus aplicables y permite conservar el Campus histórico inactivo.
- ARE-013: el listado ordenado no expone normalización, reservas ni documentos administrativos completos y falla sin resultado parcial al superar el límite aprobado.

## Estado, transferencia y referencias

- ARE-014: activar o desactivar solo cambia estado y fecha; repetir el estado vigente es idempotente y no altera `cantidadAreas`.
- ARE-015: un Área inactiva permanece visible administrativamente y no puede usarse en nuevas relaciones cuando exista un consumidor aprobado.
- ARE-016: transferir un Área libre cambia Campus y reserva y ajusta ambos contadores en una sola transacción. <!-- trace:required -->
- ARE-017: una transferencia hacia Campus inexistente o inactivo conserva completamente el estado anterior.
- ARE-018: una referencia dependiente bloquea o coordina la transferencia conforme a la decisión aprobada, sin dejar relaciones cruzadas. Depende de D-ARE-002.
- ARE-019: eliminar un Área libre elimina documento y reserva y decrementa exactamente una vez `cantidadAreas`. <!-- trace:required -->
- ARE-020: un Área referenciada responde `area-in-use`, permanece disponible para desactivación y no altera reservas ni contador. Depende de D-ARE-003.
- ARE-021: un error al comprobar referencias responde reconciliación y falla de forma segura sin eliminar.
- ARE-022: `deleteCampus` rechaza un Campus con cualquier Área activa o inactiva aunque `cantidadAreas` sea cero; conserva Campus, Área y reservas y un error de consulta nunca permite borrarlo. <!-- trace:required -->

## Contadores y concurrencia

- ARE-023: altas, eliminaciones y transferencias concurrentes coordinadas para solaparse conservan Áreas, Campus, propietarios de reservas y `cantidadAreas` sin incrementos perdidos, dobles decrementos, valores negativos ni cambios a registros ajenos. <!-- trace:required -->
- ARE-024: renombrar, activar o desactivar no cambia el contador; reintentar una mutación idempotente no lo duplica.
- ARE-025: la reconciliación reconstruye `cantidadAreas` desde Áreas existentes, reporta diferencias y no acepta un valor calculado por el cliente. <!-- trace:required -->

## Interfaz, sesión y accesibilidad

- ARE-026: `Áreas` aparece dentro de `Configuraciones` con `areas.ver`; la ruta usa el guard de capacidad y reconciliación conserva su control administrativo independiente.
- ARE-027: alta y edición usan `AppDialog` con únicamente Campus, Nombre y Notas; no contienen alta rápida ni permisos, Coordinaciones, Usuarios o Activos.
- ARE-028: búsqueda automática, filtro de Campus y paginación reinician correctamente la página y la tabla muestra Nombre, Campus, Notas, Estado y acciones iconográficas.
- ARE-029: un error de eliminación o transferencia permanece dentro de `dialog[open]` con `role="alert"`, mantiene foco y controles de recuperación y no se duplica en el fondo.
- ARE-030: cerrar sesión o cambiar de usuario durante listado, catálogos o mutación descarta respuestas tardías, vacía estado privado y no publica éxito. <!-- trace:required -->
- ARE-031: navegación, tabla, formularios, tooltips, foco, Escape, retorno de foco y anuncios funcionan por teclado y desde 320 px sin pérdida de acciones.

## Staging

- ARE-032: la validación técnica y el despliegue autorizado se vinculan al SHA exacto; Rules niega acceso directo, Functions rechaza anónimo y Hosting sirve la ruta sin modificar producción ni crear datos. <!-- trace:required -->
- ARE-033: una sesión administrativa real acepta alta, edición, estado, transferencia aprobada, eliminación y causas de rechazo; esta aceptación se registra separada de HTTP 200, Function `ACTIVE` y pruebas locales. <!-- trace:required -->
- ARE-034: si el mismo UID pierde el rol administrativo durante una espera, la respuesta se descarta, se cierran diálogos, se limpia el estado y la ruta vuelve a Dashboard. <!-- trace:required -->
- ARE-035: si el alta queda confirmada pero falla la recarga, la página cierra el diálogo, conserva el identificador y permite actualizar el listado sin repetir la creación; `loading` y `saving` terminan. <!-- trace:required -->
- ARE-036: dos listados fuera de orden conservan exclusivamente la respuesta de la solicitud más reciente; una mutación que sustituye un listado pendiente asume su estado terminal y una finalización antigua no apaga una carga nueva. <!-- trace:required -->
- ARE-037: el catálogo inicial tardío no reemplaza el catálogo posterior de una edición que conserva un Campus histórico inactivo. <!-- trace:required -->
- ARE-038: perder y recuperar rol `admin` con el mismo UID no revive operaciones anteriores ni restaura estado, mensajes o diálogos. <!-- trace:required -->
- ARE-039: reconciliar repara contadores negativos, nulos o ausentes con diagnóstico explícito, conserva relaciones canónicas e idempotencia. <!-- trace:required -->
- ARE-040: nombres compuestos solo por espacios, U+200B, U+FE0F, formatos, controles o marcas que dejan identidad normalizada vacía se rechazan sin Área, reserva o cambio de contador; Unicode visible legítimo permanece permitido. <!-- trace:required -->
- ARE-041: el inspector de referencias permite únicamente un `false` explícito; `true`, excepción o resultado indeterminado bloquean eliminación y transferencia sin cambios parciales. <!-- trace:required -->
- ARE-042: reconciliación iniciada mientras una transferencia o eliminación está dentro de su transacción converge al contador, pertenencia y reservas exactos; la prueba coordina el solapamiento sin depender solo de `Promise.all` o pausas arbitrarias. <!-- trace:required -->
- ARE-043: el recorrido E2E usa identidad sintética única y limpieza limitada a sus propios registros, de modo que una ejecución fallida no colisiona ni provoca borrados globales. <!-- trace:required -->

## Aceptación manual de ARE-033 — 12 y 13 de noviembre de 2026

- La sesión `Omar Sánchez / Administrador` aprobó alta, edición, transferencia entre los dos Campus sintéticos, desactivación, reactivación, rechazo de duplicado y rechazo de nombre obligatorio.
- La eliminación se completó únicamente sobre `QA-DEL-20261112-1620`; la comprobación posterior confirmó que ya no aparecía en el listado.
- `QAARE33A-121126`, `QAARE33B-121126`, `Área ARE-033 editada 20261112` y `Área temporal eliminación ARE-033 20261112-1525` permanecieron activos e intactos.
- Esta evidencia manual acepta ARE-033 sobre la versión de staging derivada de `5e645debf1df4239c6c5f73fc56ca9263ac65ae4`; no se infiere de las pruebas locales, HTTP 200 o Functions `ACTIVE`.

## Criterios del incremento de permisos granulares

- ARE-044: Áreas aparece como quinto módulo en Asignar permisos con `ver`, `crear`, `editar`, `cambiarEstado` y `eliminar`; guardar conserva los otros cuatro módulos. <!-- trace:required -->
- ARE-045: un usuario sin `areas` no ve enlace, no entra por URL y recibe denegación en las seis callables ordinarias. <!-- trace:required -->
- ARE-046: un usuario con solo `areas.ver` lista Áreas y obtiene el catálogo mínimo de Campus sin `campus.ver`, pero no dispone de mutaciones. <!-- trace:required -->
- ARE-047: crear, editar/transferir, cambiar estado y eliminar exigen `ver` más su acción exacta. <!-- trace:required -->
- ARE-048: crear, editar/transferir, cambiar estado y eliminar se retienen mediante una barrera después de una autorización preliminar real; si se revoca la acción conservando `ver` antes de la transacción, la operación se rechaza sin cambiar Área, reserva, contadores ni fechas. Una escritura ya confirmada conserva sus efectos y la revocación posterior bloquea las siguientes. <!-- trace:required -->
- ARE-049: retirar `areas.ver` invalida pendientes, limpia datos, cierra diálogos, oculta el enlace y redirige a Dashboard sin cerrar sesión. <!-- trace:required -->
- ARE-050: retirar `areas.editar` cierra el diálogo de edición e invalida solo esa operación; conserva listado, ruta y otras acciones vigentes. <!-- trace:required -->
- ARE-051: revocar y volver a conceder una capacidad de Áreas no rehabilita respuestas de la concesión anterior. <!-- trace:required -->
- ARE-052: revocar Áreas no limpia estado ni operaciones de otro módulo y conserva la sesión. <!-- trace:required -->
- ARE-053: un perfil histórico sin `permisos.areas` se normaliza como `areas: []` sin error ni migración. <!-- trace:required -->
- ARE-054: un payload antiguo de cuatro módulos se rechaza con mensaje de actualización y conserva íntegro el mapa de cinco módulos. <!-- trace:required -->
- ARE-055: `getAreaCatalogs` entrega únicamente la proyección necesaria de Campus a quien tenga `areas.ver`, sin conceder administración de Campus. <!-- trace:required -->
- ARE-056: `reconcileAreaCounts` continúa denegado a `usuario` aunque tenga las cinco acciones ordinarias de Áreas. <!-- trace:required -->
- ARE-057: la incorporación granular conserva unicidad, reservas, contadores, Campus histórico, inspector fail-safe y protección de `deleteCampus`. <!-- trace:required -->
- ARE-058: los registros tipados de módulos y acciones de Angular y Functions coinciden mediante una prueba de contrato. <!-- trace:required -->
- ARE-059: una apertura pendiente de alta o edición queda vinculada a la generación de su capacidad; revocar y restituir la acción no revive esa apertura, una apertura nueva sí funciona y una respuesta anterior no modifica un diálogo posterior. <!-- trace:required -->

## Primera apertura desde Dashboard

- ARE-060: el guard y el listado revalidan el acceso en el servidor. La apertura y la repetición muestran la fila con el token vigente cuando coincide con el perfil. El filtro conserva los Campus activos y los históricos referenciados. <!-- trace:required -->
- ARE-061: la función dirigida sirve el listado y la autorización en un paquete dedicado con mínimo cero. Se verifican revocación, listado vacío, Campus repetidos e inexistentes y la ruta del mismo origen en los dominios oficiales de staging. <!-- trace:required -->

En staging se mide desde el clic en Áreas hasta la primera fila visible desde Dashboard con sesión iniciada. Para repetir se vuelve al Dashboard sin recargar. Se cotejan los tiempos con los registros de arranque de la revisión, se indica el número de muestras y se excluye el acceso inmediato a una instancia disponible tras el despliegue.

### Control de staging previo a la publicación

El 3 de diciembre de 2026 se midió la versión de Hosting `15be5e2d622b8d82` y la revisión `listareas-00002-rar`. Se recargó Dashboard antes de cada ciclo, se esperó su bienvenida, y desde el clic en Áreas se contó hasta detectar una fila visible con acciones. La repetición volvió desde Dashboard sin recarga. La misma sesión administrativa en esta laptop mostró tres filas en las cuatro visitas.

| Ciclo | Clic en frío (UTC) | Primera fila | Clic al repetir (UTC) | Primera fila al repetir |
| ----- | ------------------ | -----------: | --------------------- | ----------------------: |
| 1     | 22:00:53.365       |      4701 ms | 22:01:02.145          |                 1180 ms |
| 2     | 22:26:46.383       |      3426 ms | 22:26:50.093          |                  880 ms |

Cloud Logging registró el arranque de instancias distintas para las dos peticiones OPTIONS del listado (2604 y 1940 ms). Sus POST del listado tardaron 626 y 529 ms. En el primer control faltaban puntos recientes de Monitoring. En el segundo registró cero instancias activas e inactivas a las 22:24 y 22:25 UTC. La consulta del filtro `getAreaCatalogs` se ejecutó en paralelo. El control de referencia fue **4063,5 ms en frío y 1030 ms al repetir**, como promedio de los dos ciclos.

El navegador local y [Actions del primer merge en main](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/47216467519) detectaron que el selector de la prueba podía identificar dos encabezados al mostrarse la tabla vacía. El recorrido ahora selecciona el encabezado exacto Áreas.

### Publicación y mediciones en staging

El cambio llegó a desarrollo en el [PR #21](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/21) y a main en el [PR #22](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/22). La corrección del selector y las mediciones de referencia siguieron el mismo recorrido en los PR [#23](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/23) y [#24](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/24). GitHub Actions aprobó los commits integrados de [desarrollo](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/47218368406) y [main](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/47219224929).

El 3 de diciembre de 2026 se publicó el árbol de aplicación del merge `cf06cdc`, primero `functions:listAreas` y después Hosting, con el alias staging de `inventario-stg`. La revisión `listareas-00003-xib` recibió el 100 % del tráfico en us-central1, con Node 22, 256 MiB, una CPU, mínimo cero y máximo 20 instancias. Las otras 37 Functions conservaron su revisión y fecha de actualización. Hosting publicó la versión `68093b2e64932b02` a las 22:47:24 UTC y sirvió `main-OY74KFIZ.js`. Coincidieron con la compilación limpia el HTML, el favicon, los 13 archivos JS/CSS publicados y seis archivos de la fuente de Functions, incluido el lockfile.

La instalación reproducible, el formato, lint, la compilación de ambos servicios y la trazabilidad pasaron. En la laptop aprobaron 170 pruebas Angular, 53 unitarias de Functions, 56 de integración con emuladores, ocho de trazabilidad y doce recorridos en Chromium. La auditoría de runtime contó cinco avisos moderados, cero altos y cero críticos. Los accesos anónimos tanto al listado como a la modalidad de navegación devolvieron 401. Una solicitud de navegación con un campo adicional devolvió 400 por la ruta directa y por Hosting.

El 4 de diciembre se repitió el recorrido del control desde el Dashboard con la misma cuenta y las tres filas visibles. Como comprobación preliminar se registraron 915 y 831 ms. Los registros muestran que una petición anterior ya había arrancado esa instancia. Estas dos medidas quedan fuera de los promedios en frío y de sus repeticiones emparejadas.

| Ciclo publicado (4 de diciembre) | Clic en frío (UTC) | Primera fila | Clic al repetir (UTC) | Primera fila al repetir |
| -------------------------------- | ------------------ | -----------: | --------------------- | ----------------------: |
| 1                                | 14:48:49.742       |      4456 ms | 14:48:55.098          |                 1621 ms |
| 2                                | 15:07:54.033       |      3887 ms | 15:07:59.259          |                 1581 ms |

En el primer ciclo, Monitoring registró cero instancias activas e inactivas a las 14:46 y 14:47 UTC. El POST de autorización inició la instancia y duró 2625 ms. El listado se sirvió desde esa instancia en 243 ms. Al repetir, los POST duraron 313 y 130 ms. Las cuatro peticiones devolvieron 200 en `/api/listAreas`. El catálogo de Campus arrancó por separado y terminó de cargar después de aparecer la primera fila.

En el segundo ciclo se observó cero a las 15:05 y 15:06 UTC. La autorización arrancó otra instancia en 2210 ms y el listado en esa instancia tardó 189 ms. La repetición duró 293 ms en autorización y 168 ms en listado. Las cuatro respuestas fueron 200 por Hosting. Los dos ciclos mostraron las mismas tres filas en sus cuatro visitas. Cloud Logging registró cero peticiones OPTIONS a `listAreas` durante estos recorridos. La consulta independiente del filtro sí requirió OPTIONS y la tabla mostró filas mientras se completaba.

#### Resultado

| Del clic en Áreas a la primera fila |     Antes |   Después | Cambio en el promedio |
| ----------------------------------- | --------: | --------: | --------------------: |
| En frío                             | 4063,5 ms | 4171,5 ms |      +108 ms (+2,7 %) |
| Repetición                          |   1030 ms |   1601 ms |     +571 ms (+55,4 %) |

En estas dos muestras por versión, la primera apertura siguió alrededor de cuatro segundos. Ambos tiempos en frío de la versión publicada quedaron dentro del rango anterior (3426–4701 ms). Las dos repeticiones publicadas superaron los 1180 ms del control más lento. Al repetir, la suma media de autorización y listado en Cloud Run pasó de 472 a 452 ms. La diferencia visible quedó fuera de esos dos intervalos. La medición no permite repartirla entre navegador, red y Hosting.

Los controles se realizaron el 3 de diciembre y las mediciones posteriores el 4. La comparación corresponde a esta laptop, cuenta y conjunto de tres filas. El ajuste conservó el mínimo cero y la autorización canónica, pero la muestra no confirmó una mejora en el tiempo hasta ver los datos.

## Etapa 3.5 · ARE-018, ARE-020, ARE-021

`areas-firestore.spec.ts` prueba ocho referencias aisladas, baja, cambio de campus y eliminación, incluso sin activo actual.

## Etapa 3.7 · Límites

Ejecutar `validate-catalog-bounds-3-7.mjs` con 499, 500 y 501 registros. Comprobar inactivos, alta al límite y rechazo explícito del exceso. [Expediente](../auditorias/etapa-3-7-rendimiento-costos.md).

## CAL-012 · Regresión

Revisar campus, nombre y notas en el formulario y el recorrido de la tabla con encabezados. Conservar búsqueda y alcance de consulta. [Registro común de mediciones y pruebas pendientes](../auditorias/etapa-3-8-accesibilidad-documentacion.md).
