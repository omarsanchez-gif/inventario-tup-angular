# Pruebas: Categorías

## Lote A · 4.2 · Evidencia histórica del 28 de diciembre de 2026

[Pruebas del mecanismo](../../scripts/migracion/pruebas.mjs) con datos ficticios. Cinco casos de validación y ocho subpruebas de Firestore. El ejecutor Node informa 14 resultados satisfactorios al contar también el contenedor. El emulador recibió una única transacción de 230 creaciones, leyó 117 filas desde el contrato de listado y comprobó la repetición sin cambios y el retorno a dos. Se verificaron equivalencias, política, normalización, duplicación, inactivas, reservas, alteración del manifiesto, entorno, caducidad, concurrencia, interrupción, respuesta perdida, par incompleto y ediciones posteriores.

Además pasaron los 11 casos de administración de Categorías, nueve de Angular y tres del repositorio Firestore. El primer ensayo mostró que la hora del servidor en los campos puede diferir de la revisión de Firestore. Se verifican por separado los sellos y la revisión original del par. La corrida final con perfil aislado terminó con código cero.

Estos casos son independientes de los 18 del cotejo anterior y los doce de Campus. Se verificó la vigencia de las siete evidencias locales antes de la [incorporación real](../migracion/etapa-4-2-categorias-local.md). La prueba adicional restauró la copia cifrada en vacío y reprodujo el ciclo de 2 a 117 y de vuelta a 2 exclusivamente en emulador.

En staging se cotejaron 115 altas y sus reservas por ID, campos y revisión, y los dos pares originales sin cambios. Segunda simulación sin altas. Las 585 celdas de datos de 12 páginas coincidieron con la proyección independiente. Pasaron las siete búsquedas, la limpieza del filtro, la recarga y el reingreso. Se contrastaron versiones históricas y permisos durante la intervención. Evidencia real restringida fuera de Git y CI.

## Etapa 1 de Responsivas

Verificada el 8 de diciembre en `inventario-stg`, Hosting `86ff2a9716d8d70a`. [Ejecuciones y resultados](../modulo-responsivas/pruebas.md#etapa-1-categorías).

[RESP-001](../modulo-responsivas/pruebas.md#etapa-1-categorías) cubre permisos, compatibilidad, edición, búsqueda, teclado, vista móvil y aislamiento de la custodia.

## Backend y seguridad

- CAT-001: `admin` activo y `usuario` activo con `categorias.ver` pueden listar. Se rechazan sesiones anónimas, perfiles inactivos y usuarios sin Ver.
- CAT-002: toda lectura o escritura directa a `categorias` y `categorias_nombres` es rechazada.
- CAT-003: alta válida crea categoría activa, reserva de nombre y fechas de servidor en una transacción.
- CAT-004: nombre vacío o de más de 120 caracteres es rechazado sin escrituras parciales.
- CAT-005: notas vacías se guardan como `null` y más de 1,000 caracteres se rechazan.
- CAT-006: nombres equivalentes por mayúsculas, diacríticos o espacios producen `category-name-exists`, incluso ante altas concurrentes.
- CAT-007: renombrar conserva `categoriaId` y `fechaCreacion`, actualiza `fechaActualizacion` y sustituye atómicamente la reserva.
- CAT-008: una edición inválida conserva categoría y reserva anteriores.
- CAT-009: activar y desactivar solo cambia estado y fecha de actualización; repetir el mismo estado es idempotente.
- CAT-010: eliminar una categoría libre elimina categoría y reserva en una transacción.
- CAT-011: eliminar una categoría referenciada responde `category-in-use` y no modifica datos.
- CAT-012: un fallo al comprobar referencias responde de forma segura y no elimina nada.
- CAT-013: 501 categorías producen `category-capacity-exceeded` y nunca una lista parcial.
- CAT-014: el listado se ordena por nombre normalizado y no expone campos técnicos.
- CAT-015: errores y registros no incluyen tokens, stack traces ni valores de credenciales.

## Interfaz y navegación

- CAT-016: `Configuraciones` y `Categorías` son visibles solo para `admin`; Fabricantes y Modelos de activos no aparecen.
- CAT-017: el grupo se opera por ratón y teclado, informa su expansión, se abre por ruta activa y cierra el drawer móvil al navegar.
- CAT-018: alta y edición usan `AppDialog`, validan Nombre y Notas e incluyen la casilla Requiere responsiva con ayuda accesible.
- CAT-019: búsqueda automática por nombre, notas o responsiva ocupa todo el ancho, reinicia página y el paginador limita a 10 registros.
- CAT-020: tabla, badges, acciones iconográficas, estados de carga/error/vacío y diálogos funcionan por teclado y desde 320 px.
- CAT-021: una categoría nueva expone `cantidadActivos: 0` y ninguna callable administrativa acepta modificarlo.
- CAT-022: la tabla muestra `Cantidad de activos` como entero no editable y conserva el valor al buscar, paginar, editar o cambiar estado.
- CAT-023: las futuras operaciones de crear, eliminar, restaurar o transferir Activos ajustan los contadores afectados sin producir negativos; la prueba integral queda bloqueada hasta especificar e implementar Activos.
- CAT-024: antes de desplegar Modelos, una referencia en `modelos_activos` produce `category-in-use`; un error de consulta falla de forma segura sin eliminar categoría ni reserva.

## Criterios del incremento de permisos

- CAT-025: `admin` conserva acceso total; `usuario` con `categorias.ver` lista y navega, mientras otro `usuario` y anónimo son rechazados. <!-- trace:required -->
- CAT-026: crear, editar, cambiar estado y eliminar exigen exactamente su acción canónica además de Ver; revocar una acción invalida su respuesta pendiente y cierra su diálogo sin vaciar el listado ni afectar otro módulo. <!-- trace:required -->
- CAT-027: la interfaz muestra solo acciones permitidas, pero una invocación directa sin capacidad también es rechazada por backend sin modificar categoría o reserva. <!-- trace:required -->
- CAT-028: revocar una acción distinta de la mutación activa no apaga su indicador; un cierre anterior tampoco altera una operación posterior. <!-- trace:required -->

## Piloto de primera apertura

El primer Cloud Build (`9f5b08b6-3436-4d45-bc83-f123e64745d0`) rechazó el lockfile que había pasado la prueba sin conexión. Se reprodujo el error con el registro de npm disponible. Al normalizar el lockfile autónomo, npm situó `gaxios`, `https-proxy-agent`, `node-fetch` y `agent-base` en la raíz del paquete. Todas las versiones e integridades siguen presentes en el lockfile del workspace. El plan de instalación para Linux x64/glibc pasó con `NODE_ENV=production` y `--prefer-online`. La auditoría de runtime del workspace y del paquete corregido registró cinco avisos moderados, cero altos y cero críticos.

- CAT-029: el guard de Categorías utiliza la autorización aislada, reutiliza el token compatible y fuerza una renovación ante cambio o discrepancia. Una revocación o una respuesta tardía no concede acceso. <!-- trace:required -->
- CAT-030: el proceso de autorización de Categorías arranca con cero instancias mínimas y sin cargar Storage ni imágenes. En emuladores conserva la validación canónica y el contrato de la autorización ordinaria. <!-- trace:required -->

### Medición local del 2 de diciembre de 2026

Chromium midió desde el evento de clic, con sesión iniciada, hasta que la primera fila sintética fue visible. Cada corrida inició de nuevo los emuladores de `demo-inventario-tup`. La segunda visita volvió desde Dashboard en la misma sesión. El control `b3bf546` y el piloto `3c30a7b` utilizaron el mismo árbol de dependencias instalado desde el lockfile.

| Versión y corrida | Primera apertura | Visita repetida | Renovaciones de token por visita |
| ----------------- | ---------------: | --------------: | -------------------------------: |
| main 1            |          4348 ms |          199 ms |                                1 |
| Piloto 1          |          4712 ms |          159 ms |                                0 |
| main 2            |          4945 ms |          225 ms |                                1 |
| Piloto 2          |          4275 ms |          181 ms |                                0 |

En la primera apertura del piloto, la autorización ocupó 4511 y 4066 ms. El listado posterior tardó 70 ms en ambas corridas. Los dos rangos en frío se solapan. Una variante exploratoria del transporte de Firestore falló al validar la navegación en emuladores y se descartó.

La validación final aprobó 134 pruebas Angular y 53 unitarias de Functions. La integración en serie aprobó las 47 pruebas en la repetición. En el arranque previo, una prueba transversal de Usuarios superó su límite de 20 s. CAT-029 aprobó directamente en las dos corridas de Chromium del piloto final. En el recorrido completo anterior, Áreas necesitó un reintento. El build de Functions, el build Angular para staging, lint, formato y la guardia visual aprobaron localmente.

## Publicación en staging del 2 de diciembre de 2026

Se publicaron `listCategories` y después Hosting desde `dbb74bcabbcafb714b6f1fef782fca1845aa8b9a` de la rama `perf/categorias-autorizacion`. Se cotejaron 159 archivos de código y configuración con ese commit. En la comprobación local previa con Chromium y emuladores, CAT-029 pasó en el primer intento. Desde el clic hasta la primera fila transcurrieron 2877 ms en la primera apertura y 176 ms en la repetición. La autorización ocupó 2730 y 98 ms respectivamente. El listado ocupó 25 y 55 ms. También pasaron las 53 pruebas unitarias de Functions.

| Comprobación en `inventario-stg` | Resultado                                                                                                                                                                                                                                                                                                  |
| -------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Cloud Build de Functions         | `eb1121b6-bf88-4e54-b6e6-6c5a7d7dd468`. El punto de entrada, la callable compilada, el módulo compilado de autorización, el manifiesto y el lockfile publicados coincidieron byte por byte con el paquete local. SHA-256 del lockfile: `4bf57a22193b6c4ac82c89130da7872409054efdc4af88230b1593b90e7e77fe`. |
| Revisión y tráfico               | `listcategories-00005-qev`, activa al 100 % en `us-central1`, Node.js 22, mínimo 0 y máximo 20 instancias. Las otras 37 Functions de la región conservaron su revisión, estado y fecha de actualización.                                                                                                   |
| Contrato callable                | Sin sesión, el listado y la autorización de navegación respondieron HTTP 401 con `UNAUTHENTICATED`. La operación de autorización con una clave adicional devolvió HTTP 400 con `INVALID_ARGUMENT`.                                                                                                         |
| Hosting                          | Release `1796230183594000`, versión `db28c907f799aeed`, publicada a las 11:49 de Cancún (16:49 UTC). La ruta respondió HTTP 200. El HTML, el icono y los 13 archivos JS/CSS coincidieron con el build, incluidos `main-GCHVV5ML.js` y `styles-TYZCJRJC.css`.                                               |
| Navegador sin sesión             | Abrir `/configuraciones/categorias` llevó a `/login` y mostró el acceso institucional. La medición autenticada se registró posteriormente en la prueba visual.                                                                                                                                             |

Para medir el efecto en staging, usar una cuenta de pruebas con `categorias.ver` y una categoría de prueba existente. Desde el Dashboard, registrar el tiempo desde el clic en Categorías hasta la primera fila visible. Volver al Dashboard y repetir. Registrar por separado autorización, renovación del token si la hubo y listado. Para clasificar una apertura como fría, correlacionar la solicitud con el arranque de una instancia de la revisión en Cloud Run.

## Medición de rendimiento en staging — 2 de diciembre de 2026

**Pregunta de aceptación.** ¿Aparece antes la primera fila de Categorías tras una primera apertura con sesión iniciada y la función en frío? La referencia comunicada por el usuario fue de unos 4–5 s. La decisión de extender el ajuste a Fabricantes queda condicionada al resultado de la medición en navegador.

**Telemetría del servidor.** Se consultaron los registros de solicitudes y de arranque de Cloud Run en `inventario-stg` entre el 18 de noviembre y el 2 de diciembre a las 19:55 UTC. Se verificaron la versión de Hosting `db28c907f799aeed`, la revisión `listcategories-00005-qev`, su 100 % de tráfico y el mínimo de cero instancias. Solo se usaron tiempos, revisiones y metadatos HTTP. Cada fila mide desde el comienzo del `OPTIONS` hasta el final del segundo `POST` exitoso en la misma instancia. La secuencia es compatible con autorización y listado. Se clasificó una apertura como fría cuando el arranque de esa instancia ocurrió durante el primer `OPTIONS`.

| Inicio UTC | Estado observado            | Tramo en el servidor |
| ---------- | --------------------------- | -------------------: |
| 16:54:17   | Instancia ya iniciada       |              1731 ms |
| 16:54:28   | Repetición en esa instancia |               562 ms |
| 19:50:31   | Arranque confirmado         |              3643 ms |
| 19:50:49   | Repetición en esa instancia |               581 ms |

**Referencia anterior.** Se identificaron 11 arranques de `listcategories-00004-tas` con un listado exitoso posterior al preflight y una autorización exitosa de `bootstrapAuthorization` en los dos segundos previos al preflight. Desde el inicio de esa autorización (incluido su preflight inmediato cuando se pudo identificar) hasta el final del listado, la mediana fue 3323 ms y el rango 2927–4914 ms. El emparejamiento entre servicios se infiere por proximidad temporal. Los registros carecen de una marca de clic y de primera fila visible.

### Prueba visual con sesión iniciada

Se partió del Dashboard de staging con Configuraciones abierto. El cronómetro de la automatización empezó al enviar el clic en Categorías y terminó en la primera observación de una celda visible de la primera fila del cuerpo de la tabla (`tbody`, fila 0, columna 1 con índices desde cero). Se volvió al Dashboard antes de repetir. Las cuatro visitas usaron la misma sesión, equipo y navegador. El tiempo incluye el envío del clic y la detección de visibilidad mediante sondeo. La hora UTC sirve para localizar la pareja de solicitudes en Cloud Run. Cada duración se calculó con el reloj de su propia fuente.

| Clic UTC     | Apertura                               | Clic a fila visible | Cloud Run, preflight a fin del listado | Autorización, POST | Listado, POST |
| ------------ | -------------------------------------- | ------------------: | -------------------------------------: | -----------------: | ------------: |
| 20:00:28.104 | Primera de la sesión, instancia activa |             1475 ms |                                1056 ms |             531 ms |        120 ms |
| 20:00:51.127 | Repetición, misma instancia            |              848 ms |                                 564 ms |             260 ms |         85 ms |
| 20:20:20.794 | Apertura tras escala a cero            |             4425 ms |                                4002 ms |             955 ms |        152 ms |
| 20:20:31.827 | Repetición tras el arranque            |             1219 ms |                                 610 ms |             277 ms |        100 ms |

En cada visita se observaron dos `POST` con HTTP 200. Las dos primeras utilizaron la instancia iniciada a las 19:50 UTC. Cloud Monitoring registró cero instancias activas y cero ociosas a las 20:17 y 20:18 UTC. A las 20:20:21.530 UTC, Cloud Run inició otra instancia durante el `OPTIONS` de la tercera visita. Ese preflight duró 2359 ms. En la repetición duró 4 ms y ambas solicitudes se atendieron en la instancia recién iniciada. La sesión y la caché del navegador se conservaron al esperar el apagado del servidor.

**Decisión sobre Fabricantes.** Con un arranque en frío confirmado, la primera fila tardó 4,43 s, dentro de los 4–5 s que motivaron el piloto. El tramo observado en el servidor fue de 4002 ms, también dentro del rango previo. La espera se concentró en la solicitud que arrancó la instancia y en la autorización. El listado tardó 152 ms. La repetición de 1,22 s muestra la ventaja de volver con el servidor activo. Hay una medición visual en frío en la versión nueva y la referencia visual previa es aproximada. La mejora en frío sigue sin confirmarse y el piloto se mantiene limitado a Categorías.

## Paquete de arranque de Categorías

La referencia es la pareja de 4425 y 1219 ms de la prueba visual. En el recorrido frío, el preflight que inició la instancia ocupó 2359 ms, la autorización canónica 955 ms y el listado 152 ms. El build agrupa módulos JavaScript para reducir el trabajo del cargador de Node durante la inicialización. El tiempo del preflight incluye también la asignación del contenedor y la puesta en marcha de la plataforma. [Recomendaciones de Cloud Run para Node.js](https://docs.cloud.google.com/run/docs/tips/nodejs).

La comparación usa el mismo Dashboard, cliente de Hosting, recorrido y celda visible. Se contrastan el arranque en Cloud Run y los dos POST exitosos de la misma instancia. La repetición vuelve a empezar en el Dashboard con esa instancia activa.

Antes del despliegue se repitió el control en la laptop, abriendo el Dashboard en una pestaña del mismo navegador con la sesión conservada. Esa pestaña se usó también para las mediciones posteriores. En ambos despliegues Cloud Run configuró `FUNCTION_TARGET=listCategories` y la aceleración de CPU durante el arranque.

| Versión y visita          | Clic UTC     | Clic a primera fila | Preflight | Autorización | Listado | Tramo Cloud Run |
| ------------------------- | ------------ | ------------------: | --------: | -----------: | ------: | --------------: |
| Anterior, frío 1          | 20:20:20.794 |             4425 ms |   2359 ms |       955 ms |  152 ms |         4002 ms |
| Anterior, repetición 1    | 20:20:31.827 |             1219 ms |      4 ms |       277 ms |  100 ms |          610 ms |
| Anterior, frío 2          | 20:55:03.246 |             3737 ms |   2036 ms |       819 ms |  162 ms |         3484 ms |
| Anterior, repetición 2    | 20:55:11.004 |              760 ms |      4 ms |       246 ms |  110 ms |          561 ms |
| Empaquetada, frío 1       | 21:23:00.006 |             4229 ms |   2268 ms |       971 ms |  212 ms |         3870 ms |
| Empaquetada, repetición 1 | 21:23:09.746 |              890 ms |      4 ms |       318 ms |  178 ms |          721 ms |
| Empaquetada, frío 2       | 21:42:46.556 |             5217 ms |   1867 ms |       745 ms |  138 ms |         4759 ms |
| Empaquetada, repetición 2 | 21:42:59.251 |             1875 ms |     13 ms |       295 ms |  102 ms |          639 ms |

Cloud Monitoring registró cero instancias activas y ociosas en la revisión empaquetada a las 21:20 y 21:21 UTC. Cloud Run creó una instancia a las 21:23:00.534 durante el preflight. Entre el aviso de inicio y el primer éxito de la sonda TCP transcurrieron 2297 ms, frente a 2478 y 2154 ms en los controles. La sonda y el preflight son observaciones que se solapan. En cada visita, los dos POST devolvieron 200 en la misma instancia.

En el segundo ciclo se observaron ceros a las 21:40 y 21:41 UTC. La instancia se creó a las 21:42:47.133 y su sonda tuvo éxito a los 2049 ms. Entre el fin del preflight y el inicio del primer POST transcurrieron 1876 ms, frente a 308 ms en el primer ciclo y 321 y 323 ms en los controles. Cloud Logging muestra el intervalo entre solicitudes. Con esos registros no se puede repartir la pausa entre red y navegador. El empaquetado por sí solo dejó el promedio de las dos aperturas en 4723 ms, frente a 4081 ms en los controles.

En la laptop, tres pares de procesos Node 22 nuevos alternaron el orden de carga, con la caché de compilación desactivada. Las medianas de importación fueron 2177 ms con la entrada anterior y 1458 ms con el paquete. Las entradas en `require.cache` bajaron de 789 a 530. Esta microprueba mide la carga de Node con el sistema de archivos local. La medición del navegador incluye también red, autorización, Firestore y renderizado.

**Validación del commit `454c9e9`.** Pasaron las 53 pruebas unitarias de Functions, las dos de CAT-030 y las ocho de trazabilidad y contrato. Se ejercitó el paquete que se publica con el dominio de prueba, Auth y Firestore del emulador. En la doble ejecución de integración, dos pruebas transversales de Usuarios superaron sus límites de 15 y 20 segundos en el primer pase. Las ocho pasaron en la repetición sobre los mismos emuladores. La auditoría de runtime del lockfile autónomo registró cinco avisos moderados, cero altos y cero críticos. La copia limpia coincidió con los 160 archivos de código y configuración del commit.

**Publicación.** El 2 de diciembre de 2026 se ejecutó `firebase deploy --only functions:listCategories --project staging` desde el commit `454c9e98306426f3373d36d074eb0958d51f17d7`. El build `92dfbc44-a035-4fbc-b25d-4f11121b5b60` publicó la revisión `listcategories-00006-hug`. La revisión recibió el 100 % del tráfico en `us-central1` con Node 22, 1 CPU, 256 MiB, mínimo 0 y máximo 20. Se cotejaron las otras 37 Functions regionales y la release de Hosting `1796230183594000` con el inventario previo. El cliente siguió en `db28c907f799aeed`. Las dos solicitudes sin sesión devolvieron 401 y la autorización con una clave adicional devolvió 400.

La entrada, el paquete, los módulos compilados de listado y autorización, el manifiesto y el lockfile remitidos a Cloud Build coincidieron byte por byte con la copia local. El SHA-256 del paquete es `ba1c512749018ce5cb667567164235ee4f5fd745c8f56fb26f6b85a4fa32f42a`. El SHA-256 del lockfile es `4bf57a22193b6c4ac82c89130da7872409054efdc4af88230b1593b90e7e77fe`.

El recorrido CAT-029 de Chromium con emuladores, el lint y el formato del repositorio pasaron. En staging se verificó la sesión antes de la espera. El clic de las 21:03:52.556 UTC llegó a una instancia creada al publicar y mostró la fila en 1759 ms. El preflight ocupó 8 ms, la autorización 951 ms y el listado 286 ms. Esta observación se clasifica como primera lectura con instancia activa.

### Ruta de lectura en el mismo origen

Se prueba la misma callable empaquetada a través de una reescritura de Hosting. El navegador puede enviar los POST de autorización y listado al dominio que sirve el Dashboard. El primer POST puede incluir el arranque en frío. Por eso se comparan el clic a primera fila y el intervalo completo en Cloud Run, desde la primera solicitud hasta el fin del listado. El piloto conserva el SDK de Firebase para adjuntar la sesión y procesar errores.

El emulador de Hosting remitió `/api/listCategories` a la función regional. Las lecturas y autorizaciones anónimas devolvieron 401 y una autorización con campos adicionales devolvió 400.

CAT-029 aprobó en Chromium con el cliente final y los emuladores. La navegación local usó la callable por nombre y la segunda apertura mostró la primera fila a los 202 ms.

Pasaron las 135 pruebas Angular, lint, la guardia visual, las ocho pruebas de trazabilidad y el build de staging. El primer arranque del proceso de Vitest agotó su plazo antes de ejecutar pruebas. La repetición completó los 23 archivos. La publicación desde `dbc393a3b5e875becc7c0a925c121d868733e758` usó `firebase deploy --only hosting --project staging` tras verificar 162 archivos contra Git. La release `1796248254911000` quedó finalizada a las 21:50:54.911 UTC en la versión `568e99d9a7345c09`. Coincidieron el HTML, el icono y los 13 archivos JS/CSS, incluido `main-F5CTI23D.js`. Las 38 revisiones de Functions coincidieron con el inventario inmediatamente anterior a esta publicación.

| Visita por Hosting | Clic UTC     | Clic a primera fila | POST autorización, incluye arranque si está frío | POST listado | Tramo Cloud Run |
| ------------------ | ------------ | ------------------: | -----------------------------------------------: | -----------: | --------------: |
| Frío 1             | 22:02:34.225 |             4051 ms |                                          2994 ms |       150 ms |         3752 ms |
| Repetición 1       | 22:02:43.264 |              886 ms |                                           364 ms |        93 ms |          609 ms |
| Frío 2             | 22:22:50.449 |             3824 ms |                                          2750 ms |       185 ms |         3472 ms |
| Repetición 2       | 22:22:59.019 |              868 ms |                                           259 ms |       103 ms |          543 ms |

Cloud Monitoring registró cero instancias activas y ociosas a las 22:00 y 22:01 UTC. Cloud Run creó la instancia a las 22:02:34.693 durante el primer POST y su sonda de arranque tuvo éxito a los 2379 ms. Las dos visitas sumaron cuatro POST exitosos en `/api/listCategories` y cero OPTIONS. Después, la ruta pública devolvió 401 para las dos llamadas anónimas y 400 para el formato inválido.

En el segundo ciclo se observaron ceros a las 22:20 y 22:21 UTC. Cloud Run creó una nueva instancia a las 22:22:50.966 durante la autorización. La sonda tuvo éxito a los 2203 ms. La apertura y la repetición volvieron a sumar cuatro POST con HTTP 200 por la ruta de Hosting y cero OPTIONS. El navegador conservaba la sesión y el código de Categorías cargado en el primer ciclo.

**Resultado del piloto.** El promedio del clic a primera fila en frío pasó de 4081 ms en los dos controles a 3937,5 ms en los dos ciclos finales, una reducción observada de 143,5 ms (3,5 %). Ambas aperturas finales quedaron por debajo de los 4425 ms originales, y el control de 3737 ms fue más rápido que ambas. Los rangos se solapan y dos ciclos por configuración son insuficientes para atribuir una reducción estable del tiempo total. El promedio del tramo completo medido en Cloud Run pasó de 3743 a 3612 ms. Al volver a entrar, el promedio visible pasó de 989,5 a 877 ms.

La ruta del mismo origen eliminó una petición en las cuatro visitas finales. El primer POST todavía necesita iniciar la instancia y validar la sesión y los permisos. Ocupó entre 2750 y 2994 ms en frío. El POST de listado ocupó entre 150 y 185 ms. La espera principal sigue en el arranque y la autorización. El ajuste queda en staging únicamente para Categorías, con mínimo cero.

## Evidencia local — 7 de noviembre de 2026

- 8 suites y 18 pruebas Angular aprobaron, incluidas presentación, modales, acciones, cantidad, búsqueda, paginación y navegación de Configuraciones.
- 3 archivos y 11 pruebas unitarias de Functions aprobaron; 7 corresponden a la lógica administrativa de Categorías.
- Firestore Emulator aprobó 2 pruebas de integración: transacciones, unicidad concurrente, renombrado, estado, eliminación condicionada y denegación de acceso directo.
- Compilación de Functions, lint Angular/Functions, guardia visual, formato y build de staging aprobaron.
- CAT-023 permanece parcialmente diferida: el valor inicial y la protección están cubiertos; Modelos ya existe, pero el ajuste por operaciones reales requiere el futuro módulo de Activos, que será la fuente canónica.
- CAT-024 quedó aprobada con Firestore Emulator el 7 de noviembre de 2026: una referencia de Modelo impide eliminar la Categoría y la transacción conserva categoría y reserva.
- Firestore Rules, las cinco callables y Hosting se desplegaron por separado únicamente a `inventario-stg`.
- Las cinco callables están `ACTIVE` en `us-central1`, usan Node.js 22 y rechazaron solicitudes anónimas con HTTP 401.
- Firestore remoto rechazó con HTTP 403 la lectura anónima directa de `categorias` y Hosting respondió HTTP 200 con `main-XXPSXP7R.js` y `styles-CISTRGAV.css`.
- La aceptación funcional y visual autenticada en escritorio y móvil permanece pendiente.

## Evidencia de revocación en sesión — 11 de noviembre de 2026

- CAT-026 aprobó en facade y página sobre `4013c35ae9e8d6eb95bbcefe9321706a876ce5af`: una edición pendiente se descarta y su diálogo se cierra sin vaciar el listado ni invalidar otro módulo.

## [Etapa 3.3 · Modelos](../migracion/etapa-3-3.md)

CA-19 en `asset-models-firestore.spec.ts` debe rechazar el cursor previo tras desactivar una categoría.

## Etapa 3.5 · CA-21

`admin-categories.spec.ts` compara el agregado administrativo y la ausencia de la propiedad para el lector. `asset-models-firestore.spec.ts` comprueba los saldos al reclasificar.

## Etapa 3.7 · Límites

Ejecutar `validate-catalog-bounds-3-7.mjs` con 499, 500 y 501 registros. Comprobar inactivos, alta al límite y rechazo explícito del exceso. [Expediente](../auditorias/etapa-3-7-rendimiento-costos.md).

## CAL-012 · Regresión

Revisar nombre y notas en el formulario y el recorrido de la tabla con encabezados. Conservar búsqueda y alcance de consulta. [Registro común de mediciones y pruebas pendientes](../auditorias/etapa-3-8-accesibilidad-documentacion.md).

## CAL-013 · Ayuda vigente

CAT-018 comprueba la descripción accesible y el efecto en entregas nuevas y anteriores. Las asignaciones físicas no generan una responsiva.
