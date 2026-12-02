# Pruebas: Categorías

## Backend y seguridad

- CAT-001: `admin` activo puede listar; `usuario`, anónimo y perfil inactivo son rechazados.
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
- CAT-018: alta y edición usan `AppDialog`, validan Nombre y Notas y no muestran Tipo ni campos descartados de Snipe-IT.
- CAT-019: búsqueda automática por nombre o notas ocupa todo el ancho, reinicia página y el paginador limita a 10 registros.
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
| Navegador sin sesión             | Abrir `/configuraciones/categorias` llevó a `/login` y mostró el acceso institucional. La medición autenticada en staging queda abierta.                                                                                                                                                                   |

Para medir el efecto en staging, usar una cuenta de pruebas con `categorias.ver` y una categoría de prueba existente. Desde el Dashboard, registrar el tiempo desde el clic en Categorías hasta la primera fila visible. Volver al Dashboard y repetir. Registrar por separado autorización, renovación del token si la hubo y listado. Para clasificar una apertura como fría, correlacionar la solicitud con el arranque de una instancia de la revisión en Cloud Run.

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
