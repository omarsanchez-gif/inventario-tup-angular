# Pruebas: Modelos de activos

## MOD-069 · Búsqueda global

Comprobar coincidencias dispersas después de 500, total exacto, última página, normalización, ausencia real, limpieza, cursores ajenos, cambio de revisión, permisos, escritura rápida y miniaturas de filas visibles. Contrastar con el selector de Activos y con el listado sin filtro.

### Resultados del 30 de diciembre de 2026

**Causa.** La búsqueda anterior solo examinaba 50 fichas por tramo. En el ejemplo de «mouse» había nueve tramos vacíos antes de los tres modelos. Los selectores de alta y edición compartían la limitación. El listado de Activos e Histórico ya filtra por cobertura y texto antes de paginar. Se mantuvo su implementación.

**Comportamiento y costo de lectura.** Sin texto se conservan la ventana de diez más una fila de continuidad y el recuento inicial. Con texto se espera 300 ms, se autoriza cada consulta y se filtra en servidor. Cuando falta la caché, el servidor proyecta los campos de búsqueda en bloques de 200 y lee nombres y estado de los catálogos relacionados. A saldo actual son 736 modelos y 248 referencias, además de los controles y las lecturas de la página. Esta primera lectura cuesta más que revisar un tramo aislado. No se descargan las 736 fichas en Angular. Se reutiliza la proyección comprimida en memoria por instancia hasta 30 s, con modos separados, revisión de modelos y señales de actualización y tamaño de Categorías y Fabricantes. Las escrituras ordinarias mantienen estas señales. Una nueva carga directa debe invalidar la revisión. Sin marca de actualización de un catálogo relacionado se omite la caché. No se cachean decisiones de acceso. La página recupera hasta diez fichas y el selector puede conservar aparte la selección. No se garantiza reutilización entre instancias ni se midió facturación.

| Entorno                  | Angular | Functions unitarias | Firestore emulado |
| ------------------------ | ------: | ------------------: | ----------------: |
| Rama local               |      41 |                  15 |                 6 |
| Copia aislada de staging |      39 |                  12 |                 4 |

Todos los casos finales pasaron. Los conjuntos se solapan. Pasaron tipos, compilaciones, ESLint focalizado, control visual y las ocho pruebas de trazabilidad y permisos. La primera ejecución Angular en el entorno restringido agotó el arranque de los procesos sin ejecutar casos. Se repitió fuera de ese entorno. Se corrigió una expectativa que contaba una ficha ajena a la marca sintética y se adaptó el caso asíncrono a la base anterior de la interfaz. El emulador comprobó continuidad hasta 1.000 modelos, búsqueda de la ficha 736, acentos, notas excluidas del selector, inactivos, selección y separación de cursores. Con 7.000 bienes sintéticos el listado aisló los resultados finales de Activos e Histórico de otra área. La prueba visual usó sesión de administración. Las denegaciones y la pérdida de cobertura se ensayaron localmente.

**Publicación acotada.** La rama local partió de `9d31887`. Se preparó el sitio a partir de la versión de fotografías y las funciones a partir de las fuentes compatibles de 4.5. Se verificaron los paquetes de ambos selectores contra sus versiones previas. En inventario-stg a las 14:17:44 de Cancún quedó activo Hosting `72a5c41ae64b0b66` con 37 archivos y dos reservas verificadas. Se comprobó el paquete principal servido por la CDN. Revisiones `listassetmodels-00012-hof`, `getinventoryassetcreatecatalogs-00004-goj` y `updateinventoryassetstatus-00006-yum`. Las 50 funciones quedaron activas con mínimo cero, 47 sin cambios. Configuración, reglas e índices contrastados sin cambios. El expediente privado `4.6-Busqueda` contiene huellas, operaciones, retorno a Hosting `eaca10d8b244af38` y generaciones anteriores de las tres funciones, verificación posterior y registro visual.

**Verificación en la aplicación publicada**

- Al recargar, 1–10 de 736 en 74 páginas. «mouse» devolvió COM-5895, COM-5740NA y COM-5890 con tres miniaturas decodificadas, 1–3 de 3, página 1 de 1 y siguiente deshabilitado. Se observaron 1,70 s desde introducir el texto hasta la fila y 1,32 s al volver desde Activos después de cambiar rápidamente el texto. Incluyen espera y automatización. Son observaciones puntuales, sin atribuirlas a un arranque en frío.
- «steren» devolvió 62 coincidencias en siete páginas. Se comprobaron 20 distintas entre las dos primeras y el regreso en el mismo orden. «com-5740na» y «ZTE BLADE A52» devolvieron una cada una. Una consulta inexistente mostró el vacío definitivo. Al limpiar volvió 1–10 de 736.
- Alta y edición de un bien de prueba ofrecieron los tres modelos. En alta se conservó la selección tras buscar algo inexistente. En edición permaneció el modelo original al buscar «mouse» y al pedir diez opciones adicionales de «steren». Se cancelaron los dos formularios. El listado de Activos pasó de cinco filas de prueba a una al filtrar por placa y volvió a cinco al limpiar. No se guardaron cambios ni se migraron bienes.

## MOD-068 · Evidencia en staging del 30 de diciembre de 2026

Pasaron los controles del incremento. Se reutilizaron los 96 casos de la preparación sin alterar el código sellado. La prueba incremental del anexo excluyó nativos y fotos anteriores y rechazó doce condiciones inválidas. Tras corregir la lectura del primer modelo se verificaron las 558 derivadas privadas y las 279 imágenes nativas. Ninguna URL publicada en el expediente. El catálogo mostró las 74 páginas con sus rangos, incluidos 501–510 y 731–736. El control del navegador cotejó la secuencia de datos visibles, las versiones de las imágenes y su decodificación. Se inspeccionaron visualmente muestras y se comprobaron búsqueda por tramos, selectores, recarga, regreso y reingreso con la misma sesión. Permanecen el buscador progresivo y el marcador «Sin imagen». La repetición dio cero escrituras y cero cargas. No se probaron borrados sobre datos reales.

## Casos y antecedentes

- MOD-068 · Verificar idempotencia de la operación, rechazo de accesos indebidos, referencias privadas existentes, generaciones y derivados. Ensayar recuperación aislada y contrastar catálogo, búsqueda, selección, persistencia y repetición conforme a [4.6](../migracion/etapa-4-6-fotografias-local.md). Confirmar que las dos variantes se decodifican desde la aplicación con sesión autorizada y que el nativo permanece fuera de las vistas. La lectura técnica del objeto por quien lo incorporó es insuficiente.

- MOD-067: comprobar el total al abrir el catálogo, navegación sin recuento en continuaciones, página final parcial, descarte al cambiar consulta o sesión, permisos y búsqueda con tramos vacíos. <!-- trace:required -->

## MOD-067 · Totales y continuidad del listado

El 29 de diciembre de 2026 se contrastaron por separado la rama local y el paquete construido a partir de la versión de staging de 4.5. Las suites se solapan y sus resultados se informan por separado.

| Conjunto           | Angular | Functions | Firestore emulado |
| ------------------ | ------: | --------: | ----------------: |
| Rama local         |      41 |        12 |                 6 |
| Paquete de staging |      39 |        12 |                 4 |

Todas aprobaron. En la rama, el primer arranque de los cinco procesos de Vitest de Angular agotó el tiempo sin ejecutar casos. La repetición fuera del entorno restringido terminó sin errores. Pasaron ESLint de los archivos afectados, tipos, control visual, compilaciones de Functions y staging y los ocho casos de trazabilidad y permisos.

El emulador contrastó los totales y la continuidad en 499, 500, 501, 736, 737 y 1.000 registros, incluido el caso con un modelo inactivo. La prueba unitaria comprueba que una continuación, un cursor inválido y un acceso denegado no disparen un nuevo agregado. El listado verifica la revisión también después del agregado y descarta el resultado si cambió.

En [Modelos de activos](https://inventario-stg.web.app/configuraciones/modelos-activos) se publicó a las 17:39 de Cancún la versión de Hosting `1311df034f77f498` tras actualizar exclusivamente la función `listAssetModels` a `listassetmodels-00011-vad`. El rechazo anónimo fue HTTP 401 antes y después de publicar la interfaz. Mínimo cero, reglas, índices revisados, configuración de Hosting y otras 49 funciones sin cambios. Se reanudaron 20 archivos pendientes tras una espera agotada en la carga. Se verificaron 37 archivos propios y dos reservados antes de activar la versión y se cotejaron los 37 propios desde el dominio público.

| Comprobación visual con sesión institucional | Resultado                                                                                                                                                                                                                                             |
| -------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Primera página y avance                      | Mostrando 1–10 de 736 resultado(s) y Página 1 de 74. Después 11–20 y Página 2 de 74.                                                                                                                                                                  |
| Recorrido íntegro                            | Cada rango y número de página coincidió. Se vieron 736 filas distintas en 74 páginas, con la misma huella comparativa de campos visibles que en 4.5. La página 51 mostró 501–510.                                                                     |
| Última página y retroceso                    | 731–736 de 736 y Página 74 de 74 con Siguiente deshabilitado. Al retroceder se mostró 721–730.                                                                                                                                                        |
| Búsqueda progresiva                          | El primer tramo vacío permitió continuar hasta la única coincidencia de un modelo de la última página en el tramo 15. Un filtro por categoría mostró tres resultados en el primer tramo. El volumen del catálogo completo se identificó por separado. |
| Limpiar y recargar                           | Se restablecieron el primer rango y el total de páginas. Anterior deshabilitado y Siguiente disponible.                                                                                                                                               |

El expediente local `4.5-Modelos-total` conserva las huellas del paquete, los recibos, el cotejo visual y el retorno a Hosting `d21666ec9b5cf732` y la fuente de `listassetmodels-00010-gos`. El 30 de diciembre se acreditó MOD-067 sobre `1d36d92` en local con la misma cobertura de la rama y las 23 pruebas del adaptador. El hash de integración no sustituye la evidencia del paquete aislado publicado el día anterior.

## Antecedentes de capacidad y migración

4.5 · [Pruebas del adaptador](../../scripts/migracion/pruebas-modelos.mjs) y de los [bloques](../../scripts/migracion/bloques-modelos.mjs). Cubren validación canónica, reserva e ID alterados, colisiones, corte parcial, rechazo de recibos incompletos y reconocimiento de parejas. El [registro de 4.5](../migracion/etapa-4-5-modelos-local.md) separa el laboratorio de recuperación, la reproducción local del error histórico y la verificación posterior en staging. El 29 de diciembre, el paquete aislado aprobó 37 pruebas Angular, 6 de Functions y 4 del emulador, con denegación de acceso, umbrales, concurrencia y selección. El ensayo de la transacción final pasó con pérdida de acuse y reversión. Se verificaron 736 identidades en ambas rutas, filtros, selección, recarga, reingreso y rechazo anónimo. Los recibos, controles de integridad y matriz por bien permanecen fuera del repositorio.

CA-19 · [Prueba local A/B](../migracion/etapa-3-3.md#validación-complementaria-del-pr-181) de recorrido completo, homónimos y selección más allá de la primera página en ambos formularios.

CA-19 · `asset-models-firestore.spec.ts` recorre los cortes, comprueba la última ficha, unicidad, bajas y revocación. `asset-models.facade.spec.ts` controla carreras entre filtros y navegación. [Evidencia sintética](../migracion/etapa-3-3.md).

El 7 de noviembre de 2026 aprobaron 27 pruebas Angular, 28 pruebas unitarias de Functions y 9 pruebas integrales con Auth, Firestore, Functions y Storage Emulator. También aprobaron lint, guardia visual, formato, compilación de Functions y build de staging; `npm audit --omit=dev --audit-level=high` no reportó vulnerabilidades altas o críticas y conservó cuatro moderadas transitivas ya documentadas en ADR-002.

La automatización cubre autorización, sanitización, límites de payload, transformación real a WebP, unicidad transaccional, conservación de catálogos inactivos vigentes, bloqueo de Categoría/Fabricante en uso, reglas cerradas, modales, columnas, acciones, búsqueda, paginación, descarte de miniaturas fuera de página y renovación de URLs vencidas. La prueba remota autenticada de carga, sustitución, retirada, eliminación y expiración de imagen quedó aceptada el 13 de noviembre de 2026; la revisión visual móvil integral permanece pendiente.

La verificación remota posterior al despliegue confirmó las nueve callables `ACTIVE` en Node.js 22, `us-central1`, con `maxInstances: 20`; las nueve rechazaron solicitudes anónimas con HTTP 401. Firestore rechazó lectura anónima de `modelos_activos` y Storage rechazó lectura anónima de `modelos-activos/**`, ambas con HTTP 403. `/configuraciones/modelos-activos` y sus bundles `main-ALBLFGKY.js`, `styles-CISTRGAV.css` y `chunk-CA-BBvnz.js` respondieron HTTP 200. No se crearon documentos ni objetos de negocio.

La primera comprobación autenticada de un Modelo con imagen expuso `SigningError` en `getAssetModelImageAccess` y la interfaz mostró el placeholder seguro. Tras conceder a la cuenta runtime el vínculo propio mínimo para `iam.serviceAccounts.signBlob` y actualizar únicamente esa callable, una recarga autenticada confirmó que la alerta desapareció y la miniatura del Modelo `MSI` cargó. MOD-029 quedó aceptada inicialmente para emisión y consumo real de `thumbnail`; la expiración y renovación se aceptaron manualmente el 13 de noviembre de 2026.

El primer intento del 12 de noviembre de 2026 preparó la Categoría `QA Imagen cierre 121126`, el Fabricante `QA Fabricante imágenes 121126` y dos PNG sintéticos menores de 2 MiB, pero Brave impidió adjuntar el archivo desde la extensión. Ese intento aislado se conserva como `no ejecutado por impedimento de carga` y no se presenta como evidencia positiva; la ejecución manual posterior sí completó el ciclo.

## AUD-CAL-001 y MOD-036 — 21 de diciembre de 2026

Corrección excepcional anticipada de AUD-CAL-001, sin apertura formal de la etapa 3.6.

**Diagnóstico previo.** La base es desarrollo `dd153ed`. Los [dos intentos del PR documental](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/50861938381) fallaron en MOD-036 tras confirmar la imagen (91/92 en integración). La prueba original pasó diez veces sin barreras en `demo-inventario-tup`. Para aislar la carrera se controló la secuencia sobre Firestore Emulator con imágenes sintéticas y `FakeBucket`.

- **Dos cargas desde un Modelo sin imagen.** Una barrera diagnóstica temporal retuvo el resultado vacío de la primera consulta real de limpiezas. La otra carga publicó su par y quedó detenida antes del borrado. En 3/3 se pasó de cero a un trabajo de versión anterior, cuatro objetos y generaciones vigentes 3 y 4. La primera llamada falló en `set` (línea 655 de la base). Al liberar la segunda siempre quedaron solo sus dos objetos, metadata coherente y cero pendientes.
- **Tres sustituciones A, B y C sobre una imagen inicial.** Se retuvieron los borrados por separado. Con ocho objetos y tres trabajos se liberó A. En 3/3 retiró el par inicial y encontró dos limpiezas nuevas. Quedaron seis objetos, cero cargas pendientes y C vigente con generaciones 7 y 8. Las tres ejecuciones fallaron con el mismo mensaje. En una falló también otra llamada. En las otras dos se comprobó el par final de C sin pendientes al liberar los borrados.

**Causa.** Entre leer el lote y comprobar la cola en `processPendingCleanups`, otra sustitución podía añadir trabajo. El servicio lo trataba como un lote agotado aunque todavía pudiera procesarlo. No se inyectaron errores de almacenamiento. El doble reproduce generaciones, ausencia idempotente y borrados demorados. Los registros de CI permiten identificar la misma salida de error, pero no reconstruir el orden exacto de aquellas consultas.

**Cambio y recuperación.** En `functions/src/firebase-asset-model-images.service.ts` la lectura posterior alimenta el siguiente lote hasta consumir, en total, 50 trabajos. Sin concurrencia se conservan las dos lecturas de cola. Cada lote adicional exige trabajo observado y una nueva comprobación. Se preservan autorización canónica, operaciones arrendadas, rutas inmutables, generaciones y compatibilidad histórica. Si falla un borrado o se agota el límite con remanente, se conserva el trabajo y se informa reconciliación. Repetir la operación administrativa autorizada sobre el mismo Modelo tras resolver la causa. Comprobar la referencia vigente, sus dos objetos y ambas colecciones técnicas. Conservar la evidencia de escritores incompletos.

**Regresión.** En `functions/src/asset-model-images-emulator.spec.ts`, MOD-036 conserva las dos cargas simultáneas y añade las tres sustituciones con barreras en los borrados. Verifica los bytes de ambas variantes de la misma entrada, versión, tamaños, SHA-256, generaciones y ausencia de objetos sobrantes, limpiezas o cargas. MOD-063 comprueba exactamente dos trabajos restantes de 52. La suite de CI incluye estos casos mediante `npm run test:emulators`.

**Comparativa local.** Las cifras indican ejecuciones aprobadas sobre intentos, sin reintentos de Vitest. La barrera de consulta fue temporal y se retiró después del contraste. La regresión permanente usa solo las barreras de borrado del bucket de prueba.

| Escenario                                            | Antes                     | Después                                                            |
| ---------------------------------------------------- | ------------------------- | ------------------------------------------------------------------ |
| Dos cargas con primera lectura vacía retenida        | 0/3                       | 3/3                                                                |
| Dos simultáneas, sin barreras                        | 10/10 con la misma imagen | 19/20 con imágenes distintas durante lint y 20/20 en serie aislada |
| Tres sustituciones, liberando primero la más antigua | 0/3                       | 20/20 durante lint y 20/20 en serie aislada                        |

Para repetir las dos series permanentes, ejecutar en una terminal con las herramientas del proyecto en PATH `firebase emulators:exec --only firestore --project demo-inventario-tup "vitest run functions/src/asset-model-images-emulator.spec.ts -t MOD-036 --repeats 19 --reporter=verbose"`. Cada ejecución empieza con Firestore de prueba vacío y un bucket nuevo. En la primera serie, el quinto caso de dos cargas excedió los 5 s de Vitest. Firestore Emulator registró contención transaccional. La serie aislada mantuvo el mismo límite, con 40/40 y sin errores de reconciliación.

**Verificación local.** En `npm run test:emulators` aprobaron 93/93, incluidas 16 pruebas con Firestore y `FakeBucket` y MOD-049 con el adaptador del Storage Emulator. MOD-037 protegió la versión nueva ante una retirada retrasada. MOD-038 conservó el trabajo tras un fallo físico simulado y lo completó al reintentar sin metadata. También pasaron las compensaciones, la recuperación de escrituras tardías y MOD-063. Las 93 se omiten deliberadamente en la ejecución unitaria de Functions, donde aprobaron 87/87.

Angular aprobó 234/234 con `VITEST_MAX_WORKERS=1` después de que la ejecución paralela de `npm test` se interrumpiera por SIGTERM en un trabajador. Playwright aprobó 41/41 en Chromium. Pasaron formato, lint con guardia visual, compilaciones de Angular y Functions, trazabilidad y contratos (8/8, 258 criterios obligatorios trazados) y `git diff --check`. La auditoría de runtime aprobó con seis avisos moderados y ninguno alto o crítico. No se cambiaron dependencias.

**Límites.** La prueba controlada verifica la coordinación con almacenamiento simulado. MOD-049 contrasta el adaptador en emulación. La latencia de Storage real queda sin medir. La contención todavía puede generar trabajo duplicado idempotente o exigir reconciliación al agotar el límite. Sin despliegue. El hallazgo queda pendiente de revisión e integración.

## Evidencia local de escrituras tardías — 10 de noviembre de 2026

- El SHA `58a0ab3f4e7452d349cf5bf93632258f0068aeac` aprobó la secuencia retener escrituras → vencer lease → recuperar sin objetos → materializar ambas variantes → recuperar de nuevo. La primera recuperación dejó `estado: cancelada` y `cargaFinalizada: false`; después el escritor registró `cargaFinalizada: true`, el reintento eliminó ambos objetos y la operación desapareció.
- Retirar antes del vencimiento respondió `asset-model-image-reconciliation-required`, mantuvo la operación y solo confirmó éxito después del reintento. Las pruebas existentes de versión canónica, concurrencia, fallos parciales, eliminación de Modelo y Storage Emulator real permanecieron verdes dentro de 27 pruebas integrales.
- En staging se actualizaron exclusivamente `setAssetModelImage`, `removeAssetModelImage` y `deleteAssetModel`. Cloud Functions API confirmó estado `ACTIVE`, revisiones `00003` y HTTP 401 anónimo para las tres; no se ejecutó una mutación autenticada ni se crearon datos para esta verificación.

## Evidencia local de cierre concurrente — 10 de noviembre de 2026

- Sobre `ef8ae667cb3d30104edc1cc4ebd4fc2f8d5ddd04`, MOD-052 pausó la transacción final después de borrar, permitió que el escritor registrara acuse y generaciones y comprobó que esa ronda respondió reconciliación sin retirar la evidencia. La ronda posterior eliminó los dos objetos y la operación.
- MOD-053 completó ambos uploads, falló antes de `recordUploadCompletion` y durante `markCanceled`, venció el lease y recuperó por las dos generaciones físicas. Después permitió guardar y retirar una imagen nueva sin bloqueo heredado.
- En staging, las tres Functions afectadas quedaron `ACTIVE` en revisiones `00004` y rechazaron solicitudes anónimas. Se publicó además el Ruleset de Firestore `8559cc9e-51fc-4bef-b6c2-49c02033abcf` y Hosting sirve `main-525UVZWO.js` y `styles-CISTRGAV.css`. No se ejecutó una mutación autenticada para esta verificación.

## Evidencia local del protocolo versionado — 9 de noviembre de 2026

- Las 42 pruebas unitarias de Functions cubrieron JPEG, PNG, WebP, AVIF real y MIME incongruente; las 17 pruebas integrales comprobaron sustituciones concurrentes, eliminación frente a sustitución, compensación parcial y limpieza reintentable incluso después de eliminar el Modelo.
- Las 38 pruebas Angular comprobaron que una escritura confirmada conserva su `documentId`, que el reintento no vuelve a crear y que respuestas tardías no contaminan otro diálogo.
- Los cuatro recorridos Playwright comprobaron recuperación tras fallo parcial, mensajes dentro del diálogo, teclado, foco y uso a 320 px sin desbordamiento global.
- Lint, guardia visual, formato, compilación de Functions, build de staging, trazabilidad de 175 criterios y auditoría con umbral alto aprobaron. La auditoría conserva únicamente las cuatro moderadas aceptadas en ADR-002.

## Backend, referencias y seguridad

- MOD-001: `admin` activo puede listar; `usuario`, anónimo y perfil inactivo son rechazados.
- MOD-002: toda lectura o escritura directa a `modelos_activos` y `modelos_activos_claves` es rechazada.
- MOD-003: todo acceso directo del cliente a `modelos-activos/**` en Storage es rechazado, incluso con sesión de administrador.
- MOD-004: alta válida crea Modelo activo, reserva de identidad, referencias y fechas de servidor en una transacción.
- MOD-005: nombre vacío o de más de 120 caracteres se rechaza sin escrituras parciales.
- MOD-006: Modelo No. vacío se guarda como `null`; más de 120 caracteres se rechaza.
- MOD-007: notas vacías se guardan como `null`; más de 1,000 caracteres se rechaza.
- MOD-008: Categoría o Fabricante ausente, inexistente o inactivo se rechaza en alta.
- MOD-009: edición puede conservar su Categoría o Fabricante inactivo vigente, pero no cambiar a otro inactivo.
- MOD-010: con Modelo No., duplicar Fabricante + Modelo No. normalizado responde `asset-model-identity-exists`.
- MOD-011: sin Modelo No., duplicar Fabricante + Nombre normalizado responde `asset-model-identity-exists`.
- MOD-012: el mismo Modelo No. puede existir para Fabricantes distintos.
- MOD-013: cambiar nombre, fabricante o Modelo No. conserva `modeloId` y sustituye atómicamente la reserva cuando corresponde.
- MOD-014: una edición inválida conserva Modelo y reserva anteriores.
- MOD-015: activar y desactivar solo cambia estado y fecha; repetir estado es idempotente.
- MOD-016: eliminar un Modelo libre elimina Modelo y reserva; un Modelo referenciado por Activos responde `asset-model-in-use` cuando ese consumidor exista.
- MOD-017: `deleteCategory` y `deleteManufacturer` rechazan catálogos referenciados por cualquier Modelo y no modifican datos.
- MOD-018: un error al comprobar referencias falla de forma segura sin eliminar Categoría, Fabricante o Modelo.
- MOD-019: 501 Modelos producen `asset-model-capacity-exceeded` y nunca una lista parcial.
- MOD-020: listado resuelve nombres canónicos por lotes, ordena por nombre y no expone campos técnicos.
- MOD-021: catálogo del formulario expone solo ID y nombre de Categorías/Fabricantes activos.
- MOD-022: errores y registros no incluyen tokens, base64, URL firmada, ruta de Storage, hash, stack trace ni credenciales.

## Imágenes

- MOD-023: JPEG, PNG, WebP y AVIF válidos de hasta 2 MiB se transforman a original y miniatura WebP.
- MOD-024: archivo mayor a 2 MiB, base64 inválido, MIME incongruente, GIF, SVG o contenido malformado se rechaza sin alterar la imagen vigente.
- MOD-025: procesamiento rechaza más de 40 megapíxeles o más de 10,000 px por dimensión, aplica orientación, elimina metadata, conserva proporción y respeta 1,600 px y 256 px sin ampliar imágenes pequeñas.
- MOD-026: alta de imagen actualiza metadata únicamente después de confirmar ambos objetos y nunca persiste binario o URL.
- MOD-027: reemplazar publica rutas inmutables por versión, cambia la metadata canónica y agenda la limpieza segura de versiones anteriores sin borrar una versión concurrente.
- MOD-028: eliminar imagen es idempotente y reporta reconciliación si no puede confirmar limpieza.
- MOD-029: acceso temporal requiere administrador canónico, firma solo variantes solicitadas y vence en máximo cinco minutos.
- MOD-030: listado de 500 Modelos no genera URLs; la interfaz solicita miniaturas solo para las diez filas visibles y descarta accesos vencidos.

## Interfaz y navegación

- MOD-031: `Modelos de activos` aparece dentro de `Configuraciones` solo para `admin` y después de implementar y autorizar el módulo.
- MOD-032: alta y edición usan `AppDialog` y muestran únicamente Nombre, Categoría, Fabricante, Modelo No., Notas e Imagen.
- MOD-033: selectores no contienen botones de alta anidada; un catálogo inactivo vigente se distingue y solo puede conservarse.
- MOD-034: búsqueda automática ocupa todo el ancho, incluye los cinco campos textuales, reinicia página y pagina diez registros.
- MOD-035: tabla, miniatura/placeholder, badges, iconos, estados, previsualización, mensajes de carga parcial y diálogos funcionan por teclado y desde 320 px.
- MOD-036: dos sustituciones concurrentes dejan original, miniatura y metadata en una sola versión confirmada. <!-- trace:required -->
- MOD-037: eliminar mientras otra solicitud sustituye la imagen no borra la versión nueva. <!-- trace:required -->
- MOD-038: una limpieza fallida permanece pendiente y un reintento la completa aunque `imagen` ya sea `null`. <!-- trace:required -->
- MOD-039: fallar una de las dos escrituras compensa la otra y no confirma metadata parcial. <!-- trace:required -->
- MOD-040: la limpieza asociada a un Modelo eliminado puede reanudarse sin restaurar el documento. <!-- trace:required -->
- MOD-041: una creación confirmada seguida de fallo de lectura o imagen conserva `documentId`, reintenta como edición y no llama de nuevo a `create`. <!-- trace:required -->
- MOD-042: respuestas tardías del Modelo anterior no alteran el diálogo actual; cerrar el diálogo o destruir la página invalida sus solicitudes. <!-- trace:required -->
- MOD-043: la renovación de miniaturas aplica espera creciente, máximo tres reintentos y cancelación por sesión, denegación o destrucción. <!-- trace:required -->
- MOD-044: JPEG, PNG, WebP y AVIF válidos producen ambas variantes WebP; MIME incongruente y formatos no autorizados se rechazan. <!-- trace:required -->
- MOD-045: `save()` y las mutaciones propagan la generación hasta la recarga; cerrar sesión o cambiar de usuario antes de resolver el listado no restaura datos ni publica éxito. <!-- trace:required -->
- MOD-046: un error terminal de miniatura prevalece sobre errores transitorios concurrentes, cancela solicitudes y temporizadores y no se reactiva por una expiración vencida. <!-- trace:required -->
- MOD-047: retirar una imagen con fallo físico, eliminar después el Modelo y reintentar procesa el trabajo conocido aunque la metadata ya sea nula, sin tocar versiones ajenas. <!-- trace:required -->
- MOD-048: toda carga registra una operación antes de Storage; fallos de confirmación y compensación dejan una vía recuperable que converge sin limpiar una carga activa ni una versión canónica. <!-- trace:required -->
- MOD-049: una integración con Admin SDK, Firestore Emulator y Storage Emulator atraviesa el bucket real para carga, sustitución, metadata, generaciones, retirada y ausencia final de objetos o trabajos. <!-- trace:required -->
- MOD-050: retener ambas escrituras, vencer el arrendamiento, recuperar sin objetos, liberar las escrituras y recuperar de nuevo conserva la operación hasta `cargaFinalizada` y termina sin objetos huérfanos ni afectar la versión canónica. <!-- trace:required -->
- MOD-051: retirar antes de vencer una carga recuperable responde reconciliación pendiente, conserva la carga activa y solo confirma limpieza después del reintento que elimina objetos y operación. <!-- trace:required -->
- MOD-052: si el escritor registra `cargaFinalizada: true` después de los borrados y antes de la transacción final, esa ronda conserva operación y generaciones, responde reconciliación y una ronda posterior elimina ambos objetos antes de cerrar. <!-- trace:required -->
- MOD-053: si ambos uploads terminan pero Firestore falla antes del acuse y durante la compensación, el reintento vencido descubre ambas generaciones, limpia la versión y deja utilizables una carga y retirada posteriores. <!-- trace:required -->

## Criterios del incremento de permisos

- MOD-054: `admin` conserva acceso total; `usuario` con `modelosActivos.ver` lista, navega y obtiene miniaturas, mientras otro `usuario` y anónimo son rechazados.
- MOD-055: Crear, Editar, Cambiar estado y Eliminar exigen exactamente su acción canónica además de Ver; revocar una acción invalida su resultado pendiente y cierra solo la operación dependiente. <!-- trace:required -->
- MOD-056: carga, sustitución y retirada de imagen requieren Editar; acceso temporal a original o miniatura requiere Ver y Storage directo permanece cerrado.
- MOD-057: `getAssetModelCatalogs` entrega referencias sanitizadas a quien puede Ver Modelos sin conceder rutas o callables administrativas de Categorías o Fabricantes.
- MOD-058: la interfaz muestra solo acciones permitidas, pero toda invocación directa sin capacidad es rechazada sin alterar metadata, objetos, operaciones o trabajos de limpieza.
- MOD-059: un usuario con `modelosActivos.ver+crear`, sin Editar, crea los datos del Modelo sin ver controles de imagen y sin invocar carga, sustitución o retirada. <!-- trace:required -->
- MOD-060: si Editar se revoca después de confirmar la creación y antes de procesar la imagen, se conserva el Modelo, no se inicia la operación de imagen y la interfaz informa el estado confirmado sin presentarlo como cancelación. <!-- trace:required -->
- MOD-061: revocar una acción distinta de la mutación activa no apaga su indicador; una finalización anterior tampoco altera una operación posterior. <!-- trace:required -->
- MOD-062: una creación con imagen invalidada por revocación no cambia campos, errores, cierre o indicador de un diálogo nuevo, aunque su promesa se resuelva después. <!-- trace:required -->
- MOD-063: más de 50 sustituciones con borrado físico fallido acumulan trabajos reintentables; al recuperar Storage, la primera invocación procesa solo su lote y responde reconciliación mientras quede trabajo, conserva la versión canónica y los reintentos terminan sin objetos, operaciones ni limpiezas pendientes. <!-- trace:required -->

## Evidencia de limpieza por lotes — 23 de noviembre de 2026

- MOD-063 aprobó sobre `161aabd271e2d6d79935b85470572a230097ae8b` dentro de 45 pruebas con Emulator Suite. Cincuenta y una sustituciones con borrado fallido conservaron sus trabajos; al recuperar Storage, la primera llamada retiró un solo lote, devolvió reconciliación y preservó ambos objetos canónicos. El reintento terminó con metadata nula y cero objetos, operaciones o limpiezas.

## Evidencia técnica de despliegue — 24 de noviembre de 2026

- El merge de `main` `33ddd6d86058108401fd1b99f3f8e0ebbdcb70a6` tuvo `Validación continua / validate` aprobada. Los builds con Node.js 22.23.5 y npm 11.13.0 aprobaron antes de desplegar.
- Solo `setAssetModelImage`, `removeAssetModelImage` y `deleteAssetModel` se actualizaron en `inventario-stg`; quedaron `ACTIVE`, `nodejs22`, `us-central1`, en revisiones `00006-wil`, `00006-fab` y `00006-gom`, respectivamente, y respondieron HTTP 401 sin sesión.
- Hosting se publicó después y respondió HTTP 200 con `main-HXAPQR7E.js` y `styles-TYZCJRJC.css`; ambos archivos remotos coincidieron byte por byte y por SHA-256 con el build validado. No se ejecutó un ciclo autenticado de carga, sustitución, retirada o eliminación en esta publicación, por lo que no constituye una nueva aceptación funcional.

## Evidencia de revocación e imagen — 11 de noviembre de 2026

- MOD-055, MOD-059 y MOD-060 aprobaron sobre `4013c35ae9e8d6eb95bbcefe9321706a876ce5af`: cada operación valida su acción exacta, `ver+crear` no expone imágenes y una revocación posterior a la escritura conserva el Modelo confirmado sin iniciar la carga.

## Aceptación funcional autenticada — 12 y 13 de noviembre de 2026

- `QA-MODELO-IMG-20261112-1620` confirmó carga de una imagen roja, sustitución por una azul, retirada y eliminación del Modelo descartable.
- `QA-EXP-20261113-A` mostró una miniatura roja cuya primera URL firmada vencía en `2026-11-13T16:41:56Z`. Sin recarga manual, después del vencimiento la aplicación obtuvo una URL nueva válida hasta `2026-11-13T16:46:51Z` y la miniatura permaneció visible.
- El responsable eliminó `QA-EXP-20261113-A`; la comprobación posterior confirmó su ausencia. La Categoría `QA Imagen cierre 121126` y el Fabricante `QA Fabricante imágenes 121126` permanecieron intactos.
- Esta ejecución acepta el ciclo funcional real de imágenes en escritorio y la renovación prevista por MOD-029/MOD-043. No sustituye la revisión visual móvil integral ni se interpreta como una nueva prueba automatizada.
- La cuenta `PROFESOR`, con Modelos `Ver + Crear` y sin Editar, pudo crear datos sin ver controles de imagen ni acciones no concedidas. La revocación posterior de `Ver` y de Editar confirmó redirección/cierre selectivo sin cerrar la sesión; al finalizar quedó `Sin permisos`.

## Primera fila desde Dashboard

- MOD-064: el guard y el listado usan listAssetModels con autorización canónica y token vigente. La tabla aparece sin solicitar los selectores del formulario. <!-- trace:required -->
- MOD-065: el paquete de listado usa mínimo cero, excluye imágenes y Storage y respeta anónimo, revocación y contrato del perfil. <!-- trace:required -->
- MOD-066: Nuevo y Editar cargan los selectores bajo demanda, permiten reintento y descartan respuestas de diálogos o sesiones anteriores. <!-- trace:required -->

La medición de staging abarca del clic con sesión iniciada a la primera fila visible. Cada repetición parte otra vez del Dashboard. Se correlacionan los clics UTC con las revisiones y los eventos de creación de instancias. La aparición de una miniatura y la disponibilidad de las opciones del formulario son eventos distintos de la primera fila.

### Publicación y verificación del 3 de diciembre de 2026

El [PR #13](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/13) llevó el ajuste a desarrollo y el [PR #14](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/14) lo integró en main. GitHub Actions aprobó el [merge de desarrollo](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/47177661346) y el [merge de main](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/47179139202). Pasaron 154 pruebas Angular, 53 unitarias de Functions, 51 de integración con emuladores, ocho de trazabilidad y once recorridos de Chromium, además de formato, lint y los builds. La auditoría de runtime registró cinco moderadas, cero altas y cero críticas.

La primera ejecución del PR #14 encontró el fallo intermitente MOD-036 durante dos sustituciones concurrentes de imagen. La [repetición sobre el mismo commit](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/47177811168/attempts/2) aprobó. En Windows, un worker de Angular y pruebas de Usuarios con emuladores recién iniciados agotaron su tiempo. Las 154 pruebas de Angular pasaron en serie, las 51 de integración pasaron con los procesos del emulador preparados y los once recorridos de Chromium pasaron en una ejecución independiente. La prueba de frío real se hizo en staging.

Se instaló con npm ci y se compiló una copia limpia de cb94e70, con el mismo árbol que el merge desplegado df132e7. Se publicaron primero functions:listAssetModels y después Hosting con --project staging. La revisión listassetmodels-00004-tov recibe el 100 % del tráfico con mínimo cero, máximo 20, una CPU y 256 MiB en us-central1. Las otras 37 funciones conservaron su revisión y su fecha de actualización. Se cotejaron seis archivos del paquete recibido por Cloud Build con el artefacto local. Hosting pasó de d3017b5c836c3a80 a 9a7b4dd24091a5a9. El HTML de la ruta, el favicon y los 13 JS/CSS coincidieron byte por byte, incluido main-VDKWVFCM.js.

El listado y la autorización anónimos devolvieron 401 en la ruta de Hosting. Un campo adicional en la operación de autorización devolvió 400. En una sesión autenticada se mostraron dos filas y una miniatura. Nuevo modelo mostró la espera y bloqueó Guardar hasta recibir las opciones. En Nuevo y Editar se verificaron las opciones de categorías y fabricantes y se cancelaron ambos diálogos. El servidor recibió getAssetModelCatalogs al abrir cada diálogo. Las pruebas de staging se limitaron a lectura.

### Mediciones con sesión iniciada

Se utilizó la misma cuenta, laptop, ubicación y ruta desde Dashboard. El cronómetro incluye el envío del clic por el control del navegador y termina al detectar la primera fila visible con acciones. La lista mantuvo sus dos registros existentes. Los eventos de creación de instancia y el identificador de la instancia que sirvió cada petición permitieron distinguir frío y repetición.

| Versión   | Clic UTC     | Estado del listado al entrar   | Primera fila | Repetición UTC | Primera fila al repetir |
| --------- | ------------ | ------------------------------ | -----------: | -------------- | ----------------------: |
| Anterior  | 18:31:06.970 | Frío                           |      7807 ms | 18:31:21.486   |                 1893 ms |
| Anterior  | 18:49:54.460 | Frío                           |      4681 ms | 18:49:59.369   |                 1097 ms |
| Publicada | 19:03:16.736 | Instancia activa tras publicar |      2004 ms | 19:03:18.909   |                 1000 ms |
| Publicada | 19:22:41.651 | Frío                           |      3416 ms | 19:22:45.229   |                  874 ms |
| Publicada | 19:42:41.368 | Frío                           |      3016 ms | 19:42:44.560   |                  902 ms |

En ambos controles anteriores, bootstrapAuthorization reutilizó una instancia. Después arrancaron en paralelo listassetmodels-00003-mef y getassetmodelcatalogs-00002-zik. En el primer ciclo sus peticiones OPTIONS ocuparon 5500 y 4933 ms. En el segundo ocuparon 2500 y 2152 ms. La solicitud de imagen empezó después de aparecer la fila. Las referencias de Categoría y Fabricante necesarias para la tabla ya venían en el listado. En ambos controles el listado terminó después que los selectores. Diferir los selectores evita una lectura y un arranque para quien solo consulta. Al haberse ejecutado en paralelo, sus tiempos no se suman al tiempo del listado.

En la verificación inmediata de la versión publicada, los dos POST de autorización y listado devolvieron 200 en /api/listAssetModels. Las primeras filas aparecieron en una instancia que ya atendía peticiones. Esta pareja se registra por separado y se excluye de ambos promedios comparativos.

En el primer ciclo publicado después de la escala a cero, Cloud Run registró cero instancias activas e inactivas a las 19:20 y 19:21 UTC. El POST de autorización creó una instancia y tardó 2505 ms. Esa misma instancia entregó el listado en 168 ms. En la repetición los tiempos en servidor fueron 266 y 159 ms. Los cuatro POST de Hosting devolvieron 200. El acceso a la imagen tuvo un arranque separado después de que apareció la primera fila.

En el segundo ciclo publicado, Cloud Run registró cero instancias activas e inactivas a las 19:39 y 19:40 UTC. El POST de autorización arrancó otra instancia y tardó 2067 ms. El listado en esa instancia tardó 179 ms. En la repetición se midieron 253 y 134 ms en el servidor. Los cuatro POST devolvieron 200. En ambos ciclos de la versión publicada la lista se obtuvo sin preflight ni petición de selectores. La miniatura se solicitó después de la primera fila.

El promedio hasta la primera fila en frío pasó de 6244 a 3216 ms, una reducción de 3028 ms (48,5 %). En las repeticiones, el promedio pasó de 1495 a 888 ms, una reducción de 607 ms (40,6 %). Los dos arranques nuevos terminaron antes que el más rápido de los controles anteriores. La muestra abarca dos ciclos por versión con una cuenta, un equipo y dos filas. Describe la experiencia observada en staging y deja abierta la variación entre redes, sesiones y volúmenes de datos.

## Etapa 3.5 · ACT-004 y AUD-FUN-001

`asset-models-firestore.spec.ts` conserva contador y modelo ante la cita. Tras retirarla mueve una unidad activa y una archivada.

## 3.6 · Ampliación de MOD-036 a 040, 047 a 053 y 063

En asset-model-images-emulator.spec.ts verificar ahora tres objetos, misma entrada y cero residuos en un corte estable. Invertir dos confirmaciones, solapar tres limpiezas, repetir solicitudes, interrumpir acuse y simular generación conflictiva. Comprobar que la reparación rechaza nativo alterado y conserva objetos sin atribución. En asset-model-storage-emulator.spec.ts comprobar el SDK contra Storage Emulator, nativos y bajas por generación. Las dos variantes de las evidencias históricas siguen identificando los WebP. [Registro de series](../auditorias/etapa-3-6-estabilidad-imagenes.md).

## Etapa 3.7 · Rendimiento y costos

Probar seleccionado dentro y fuera de ventana, fronteras de 500, versión de imagen y búsqueda progresiva del último modelo en los cinco tamaños.

[Expediente de 3.7](../auditorias/etapa-3-7-rendimiento-costos.md).

## CAL-012 · Regresión

Revisar nombre, categoría, fabricante, número y notas en el formulario y el recorrido de la tabla con encabezados. Conservar búsqueda y alcance de consulta. [Registro común de mediciones y pruebas pendientes](../auditorias/etapa-3-8-accesibilidad-documentacion.md).
