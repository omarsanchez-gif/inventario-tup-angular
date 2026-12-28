# Pruebas: Fabricantes

## Integración del mecanismo · Validación sintética posterior al cierre

Compilar Functions y ejecutar con Node 22, Git disponible y `FIRESTORE_EMULATOR_HOST` apuntando exclusivamente a una instancia local desechable de Firestore para `demo-inventario-tup`, sin credenciales. Las pruebas reinician la base de demostración.

```sh
node --test --test-concurrency=1 scripts/migracion/pruebas.mjs scripts/migracion/pruebas-fabricantes.mjs scripts/migracion/pruebas-lote-fabricantes.mjs
```

Se añadieron pruebas del modo predeterminado sin red, del rechazo cruzado de manifiestos y de la baja histórica derivada de la matriz. En el primer intento la prueba concurrente no obtuvo confirmación del único escritor. Se añadió diagnóstico del estado conciliado sin cambiar la condición de éxito ni los tiempos. Tres ejecuciones completas consecutivas dieron 33 de 33 en TAP, incluidos dos contenedores. Otras cinco ejecuciones del lote sintético aprobaron la concurrencia. No se determinó la causa del fallo inicial. Estas pruebas no vuelven a cargar el catálogo ni renuevan la excepción.

## Pruebas de incorporación · 28 de diciembre de 2026

Con Node 22, Java 25 y Firestore Emulator local de demostración se ejecutaron las [pruebas del lote](../../scripts/migracion/pruebas-lote-fabricantes.mjs), las de proyección y la regresión de Categorías en serie. TAP registró 31 aprobaciones, incluidos los dos conjuntos contenedores, sin fallos ni omisiones. Se verificaron duplicados, normalización, ambas reservas previas, alcance, concurrencia, interrupción, pérdida de respuesta, reanudación sin duplicar e impedimento de retorno ante una edición.

En otra instancia vacía se restauraron los dos pares originales desde copia cifrada, se aplicaron localmente 129 altas y su repetición produjo cero. Se retiraron en el emulador únicamente los pares del ensayo con revisión coincidente. El saldo original se recuperó con la misma huella. El [expediente 4.3](../migracion/etapa-4-3-fabricantes-local.md) distingue esta prueba de la verificación real.

En staging se revisaron los 131 nombres y estados de las 14 páginas, ocho búsquedas, el último botón de navegación deshabilitado, recarga y reingreso con sesión vigente. Se comprobaron dos coincidencias al buscar cada marca con prueba y una al buscar su nombre de prueba completo. La búsqueda sin acentos distinguió correctamente el genérico y el duplicado consolidado. Ningún formulario operativo intervino en la carga.

## Ensayo inicial 4.3 · 28 de diciembre de 2026

Pasaron 11 [pruebas sintéticas](../../scripts/migracion/pruebas-fabricantes.mjs) con el [adaptador en memoria](../../scripts/migracion/fabricantes.mjs) y los validadores compilados. Cubren nombres invisibles, normalización, límite de notas, duplicados, variantes, comercio, vigencia, archivo, conservación de inactivos, clave nula frente a etiqueta o referencia rota, huellas, integridad de reservas, rechazo de escenarios incompletos y límite 500/501. La segunda pasada conserva la huella. El resultado de laboratorio no acredita staging.

Desde la raíz en el entorno de pruebas local sin credenciales, compilar con `npm run functions:build` y ejecutar `node --no-experimental-fetch --test scripts/migracion/pruebas-fabricantes.mjs`. Los datos del respaldo no intervienen en esta suite. [Alcance y límites](../migracion/etapa-4-3-fabricantes-local.md).

## Aceptación funcional del catálogo

Estos escenarios definen la aceptación del módulo aprobado.

## Backend y seguridad

- FAB-001: `admin` activo puede listar; `usuario`, anónimo y perfil inactivo son rechazados.
- FAB-002: toda lectura o escritura directa a `fabricantes` y `fabricantes_nombres` es rechazada.
- FAB-003: alta válida crea fabricante activo, reserva de nombre y fechas de servidor en una transacción.
- FAB-004: nombre vacío o de más de 120 caracteres es rechazado sin escrituras parciales.
- FAB-005: notas vacías se guardan como `null` y más de 1,000 caracteres se rechazan.
- FAB-006: nombres equivalentes por mayúsculas, diacríticos o espacios producen `manufacturer-name-exists`, incluso ante altas concurrentes.
- FAB-007: renombrar conserva `fabricanteId` y `fechaCreacion`, actualiza `fechaActualizacion` y sustituye atómicamente la reserva.
- FAB-008: una edición inválida conserva fabricante y reserva anteriores.
- FAB-009: activar y desactivar solo cambia estado y fecha de actualización; repetir el mismo estado es idempotente.
- FAB-010: eliminar un fabricante libre elimina fabricante y reserva en una transacción.
- FAB-011: eliminar un fabricante referenciado en `modelos_activos` responde `manufacturer-in-use` y no modifica datos.
- FAB-012: un fallo al consultar `modelos_activos` responde de forma segura y no elimina nada.
- FAB-013: 501 fabricantes producen `manufacturer-capacity-exceeded` y nunca una lista parcial.
- FAB-014: el listado se ordena por nombre normalizado y no expone campos técnicos.
- FAB-015: errores y registros no incluyen tokens, stack traces ni valores de credenciales.

## Interfaz y navegación

- FAB-016: `Fabricantes` es visible dentro de `Configuraciones` solo para `admin` y únicamente después de implementar y autorizar el módulo.
- FAB-017: alta y edición usan `AppDialog`, validan Nombre y Notas y no muestran URL, soporte, garantía, teléfono, correo, imagen ni datos de compra.
- FAB-018: búsqueda automática por nombre o notas ocupa todo el ancho, reinicia página y el paginador limita a 10 registros.
- FAB-019: tabla, badges, acciones iconográficas, estados de carga/error/vacío y diálogos funcionan por teclado y desde 320 px.
- FAB-020: la confirmación de eliminación identifica al fabricante, explica la restricción por Modelos y mantiene el registro cuando backend responde `manufacturer-in-use`.

## Criterios del incremento de permisos

- FAB-021: `admin` conserva acceso total; `usuario` con `fabricantes.ver` lista y navega, mientras otro `usuario` y anónimo son rechazados.
- FAB-022: crear, editar, cambiar estado y eliminar exigen exactamente su acción canónica además de Ver; revocar una acción invalida su respuesta pendiente y cierra su diálogo sin vaciar el listado ni afectar otro módulo. <!-- trace:required -->
- FAB-023: la interfaz muestra solo acciones permitidas, pero una invocación directa sin capacidad también es rechazada por backend sin modificar fabricante o reserva.
- FAB-024: revocar una acción distinta de la mutación activa no apaga su indicador; un cierre anterior tampoco altera una operación posterior. <!-- trace:required -->

## Evidencia local — 7 de noviembre de 2026

- 9 suites y 22 pruebas Angular aprobaron, incluida la presentación con los únicos campos Nombre y Notas, modales, acciones iconográficas, búsqueda, paginación y navegación.
- 4 archivos y 20 pruebas unitarias de Functions aprobaron; 7 corresponden a la lógica administrativa de Fabricantes.
- Auth, Functions y Firestore Emulator aprobaron 3 archivos y 7 pruebas de integración, incluidas transacciones, unicidad concurrente, renombrado, estado, eliminación y denegación de acceso directo.
- Compilación de Functions, lint Angular/Functions, guardia visual, formato y build de staging aprobaron.
- La auditoría de runtime no presenta vulnerabilidades altas ni críticas; conserva cuatro moderadas transitivas ya documentadas en ADR-002.
- FAB-011 quedó aprobada con Firestore Emulator el 7 de noviembre de 2026: una referencia de Modelo impide eliminar el Fabricante y conserva fabricante y reserva. La semántica fail-safe de FAB-012 permanece implementada y su falla infraestructural no se fuerza destruyendo el emulador durante la transacción.
- El build aprobado genera `main-TOQX2LZJ.js`, `styles-CISTRGAV.css` y el lazy chunk de Fabricantes `chunk-D2Sg13iw.js`.
- Firestore Rules, las cinco Functions y Hosting se desplegaron por separado únicamente a `inventario-stg`.
- Las cinco callables usan Node.js 22 en `us-central1` y rechazaron solicitudes anónimas con HTTP 401.
- Firestore remoto rechazó con HTTP 403 la lectura anónima directa de `fabricantes`.
- Hosting respondió HTTP 200 en raíz, ruta SPA y bundle; sirve `main-TOQX2LZJ.js`, conserva CSP, usa `no-store` para rutas y caché inmutable para assets con hash.
- No se desplegaron índices, datos, secretos, migración ni producción.
- La aceptación funcional y visual autenticada en escritorio y móvil permanece pendiente.

## Evidencia de revocación en sesión — 11 de noviembre de 2026

- FAB-022 aprobó en facade, página y Chromium sobre `4013c35ae9e8d6eb95bbcefe9321706a876ce5af`: retirar una acción cierra solo el diálogo dependiente, conserva el listado y permite continuar en el módulo.

## Rendimiento de la primera apertura

- FAB-025: al navegar a Fabricantes, la ruta y el listado usan su callable de lectura, aplican el perfil canónico y conservan la renovación ante discrepancia. Solo Hosting oficial de staging usa la ruta del mismo origen. <!-- trace:required -->
- FAB-026: el proceso dirigido a listManufacturers carga la autorización y el listado con mínimo cero, valida la revocación y rechaza al anónimo. <!-- trace:required -->

El 3 de diciembre, antes del cambio, el navegador autenticado midió 1213 ms y 1055 ms desde Dashboard hasta la primera fila de datos. Cloud Run confirmó que ambas visitas reutilizaron las instancias activas de bootstrapAuthorization y listManufacturers (revisión listmanufacturers-00002-vev). Cada visita envió OPTIONS y POST por función.

### Entrega y controles del 3 de diciembre de 2026

El ajuste pasó de la rama de Fabricantes a desarrollo mediante el [PR #9](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/9) y de desarrollo a main mediante el [PR #10](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/10). Pasaron Actions sobre el [merge de desarrollo](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/47158503658) y sobre el [merge de main](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/47160482916). El árbol de `c32da20` instalado con npm ci en una copia limpia coincidió con el del merge `946ab80`.

Pasaron las 144 pruebas de Angular, 53 unitarias de Functions, 49 de integración en emuladores, ocho de trazabilidad, diez de navegador en GitHub Actions, lint, formato y build de staging. Chromium comprobó en ambos catálogos dos POST por visita, ausencia de renovación forzada con claims vigentes y visualización de la fila sintética. En la laptop, la primera ejecución paralela de Angular perdió un worker. Las 144 pruebas pasaron en serie. Una ejecución preliminar de integración falló en la prueba concurrente de imágenes MOD-036. Las 49 pasaron en la copia limpia. Las pruebas de navegador y emuladores de GitHub también pasaron. Las pruebas de revocación y discrepancia de UID usaron cuentas sintéticas en emuladores.

Se publicaron por separado `functions:listManufacturers` y `hosting` con `--project staging`. La revisión `listmanufacturers-00003-dip` recibió el 100 % del tráfico con Node 22, una CPU, 256 MiB, mínimo cero y máximo 20. El build de Functions fue `b0a9b5a5-59c6-457c-ba25-a61851f6dfe3`. Se cotejaron byte por byte la entrada, el paquete de lectura, los módulos compilados de lectura y autorización, el manifiesto y el lockfile remitidos a Cloud Build. El lockfile contiene websocket-driver 0.8.2 y su SHA-256 es `39eb823cb6a700ae1d992940ecad3a64bc77f5ad2fce78c9771ecf655dccff02`. Las otras 37 funciones conservaron su revisión y fecha de actualización. Hosting pasó de `568e99d9a7345c09` a `d3017b5c836c3a80` y sirvió los mismos bytes que el build en el HTML de la ruta, favicon y 13 JS/CSS, incluido `main-U5CUE2EL.js`. Listado y autorización anónimos devolvieron 401 y la autorización con un campo adicional devolvió 400 en la ruta de Hosting. En la misma versión, una sesión autenticada también volvió a mostrar las filas de Categorías.

### Medición con sesión iniciada

Se usaron el mismo navegador, la misma cuenta ya autenticada y el mismo enlace desde Dashboard. El cronómetro abarca el envío del clic y la espera de la primera fila de datos visible e incluye la sobrecarga del control del navegador. Cada repetición volvió primero a Dashboard. Se consultaron el conteo de instancias y los eventos de creación de Cloud Run para clasificar cada ciclo. Las pruebas de staging solo leyeron registros existentes.

| Configuración | Clic UTC     | Estado al entrar                       | Primera fila | Clic de repetición UTC | Repetición |
| ------------- | ------------ | -------------------------------------- | -----------: | ---------------------- | ---------: |
| Anterior      | 16:47:54.719 | Instancias activas                     |      1213 ms | 16:48:00.951           |    1055 ms |
| Anterior      | 17:06:20.198 | Dos arranques en frío                  |      7709 ms | 17:06:28.257           |    1786 ms |
| Anterior      | 17:24:29.305 | Dos arranques en frío                  |      6757 ms | 17:24:36.212           |     756 ms |
| Publicada     | 17:27:59.091 | Instancia creada durante el despliegue |      3226 ms | 17:28:02.505           |     894 ms |
| Publicada     | 17:46:29.625 | Un arranque en frío                    |      4781 ms | 17:46:34.777           |    1545 ms |
| Publicada     | 18:04:53.170 | Un arranque en frío                    |      3890 ms | 18:04:57.412           |    1551 ms |

En los dos controles en frío el guard invocó bootstrapAuthorization y después el listado invocó listManufacturers. Cada OPTIONS inició una instancia. En el primer control ocuparon 2344 y 1943 ms y en el segundo 2051 y 2036 ms. Al publicar, la primera autorización y el listado pasaron por `/api/listManufacturers` con HTTP 200 y tardaron 1056 y 173 ms en el servidor. La instancia ya existía desde las 17:26:45 UTC.

En el primer ciclo posterior a la escala a cero, el POST de autorización inició una instancia y ocupó 3732 ms. El POST de listado usó esa misma instancia y ocupó 177 ms. Ambos devolvieron 200 en /api/listManufacturers. La repetición ocupó 227 y 94 ms respectivamente en el servidor.

En el segundo ciclo publicado, el POST de autorización inició otra instancia y ocupó 2924 ms. La misma instancia entregó el listado en 168 ms. En ambos ciclos, la primera fila apareció después de un único arranque. Se conserva la comprobación canónica de fabricantes.ver antes de entregar los datos.

**Resultado.** Las dos aperturas en frío anteriores promediaron 7233 ms y las dos posteriores 4335,5 ms. La reducción observada fue de 2897,5 ms (40,1 %). En las repeticiones emparejadas con esos ciclos, el promedio pasó de 1271 a 1548 ms, 277 ms más. Las cuatro visitas en frío corresponden a una cuenta, una laptop y una ubicación. Permiten constatar la eliminación del segundo arranque y la mejora observada en staging. Harían falta más muestras para fijar un objetivo general o estimar qué fracción de visitas cotidianas arranca en frío.

## [Etapa 3.3 · Modelos](../migracion/etapa-3-3.md)

CA-19 en `asset-models-firestore.spec.ts` debe rechazar el cursor previo tras desactivar un fabricante.

## Etapa 3.7 · Límites

Ejecutar `validate-catalog-bounds-3-7.mjs` con 499, 500 y 501 registros. Comprobar inactivos, alta al límite y rechazo explícito del exceso. [Expediente](../auditorias/etapa-3-7-rendimiento-costos.md).

## CAL-012 · Regresión

Revisar nombre y notas en el formulario y el recorrido de la tabla con encabezados. Conservar búsqueda y alcance de consulta. [Registro común de mediciones y pruebas pendientes](../auditorias/etapa-3-8-accesibilidad-documentacion.md).
