# Responsivas · Criterios de aceptación y resultados

3.3.4–5 · Conservar el expediente anterior e iniciar pendiente solo ante nueva entrega personal obligada. [Casos CA-06 y CA-20](../migracion/etapa-3-3.md) en `users-emulator.spec.ts`.

[Especificación](spec.md) · [Plan](tareas.md)

El [plan por etapa](tareas.md) enlaza los resultados de las etapas 1 a 9. La comprobación más reciente corresponde a la [devolución, anulación e historial](#verificación-de-la-etapa-9). RESP-024 permanece pendiente para la preparación de la migración de Google Sheets.

Usar datos sintéticos con dos áreas A y B, dos personas homónimas con IDs distintos, titular sin áreas, gestor limitado a A, administrador, dos categorías con decisiones opuestas y un activo por categoría. Repetir peticiones directas al servidor además de probar la interfaz.

## Etapa 1. Categorías

- RESP-001: verificar [RN-RESP-001](../modulo-categorias/spec.md#etapa-1-de-responsivas) en el formulario, listado y servidor. Registrar cada caso por separado al implementar. <!-- trace:required -->

| Caso                  | Resultado esperado                                                                                                                                                                                  |
| --------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Alta con y sin marca  | La casilla inicia desmarcada y tiene ayuda accesible. Guardar en ambos estados y recargar muestra «Sí» o «No» según la elección.                                                                    |
| Edición y cancelación | Cambiar de «No» a «Sí» y viceversa persiste tras recargar. Cancelar y cambiar el estado de la categoría conservan el último valor guardado.                                                         |
| Búsqueda              | Con nombres y notas neutros, escribir «si», «SÍ» o «no» filtra de inmediato por la columna. Limpiar recupera la lista. Nombre y notas siguen siendo buscables.                                      |
| Compatibilidad        | Leer una categoría antigua devuelve falso sin escribir. Crear omitiendo el campo guarda falso. Editar solo notas desde un cliente anterior conserva un verdadero ya guardado.                       |
| Validación            | Enviar `null`, `1` o `"false"` en alta y edición produce un rechazo sin cambios en la categoría ni en la reserva del nombre.                                                                        |
| Permisos              | Probar administrador, solo Ver, Ver con Crear, Ver con Editar y sesión sin Ver. Comprobar cada acción en pantalla y por solicitud directa, incluida la denegación por revocación.                   |
| Aislamiento           | Con un activo ya asignado, cambiar la opción y realizar otra entrega durante la etapa 1. El cambio solo afecta a la categoría y la entrega sigue el flujo vigente sin generar pendientes ni folios. |

Aplicar también RESP-023 al formulario y al listado. Los casos se organizan según el [orden de desarrollo](tareas.md#orden-de-desarrollo).

### Resultados de RESP-001 · 8 de diciembre de 2026

#### Pruebas locales y en GitHub

El cambio funcional está en `fa1708d`. El [PR #62](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/62) lo integró en `desarrollo` como `bd4a421`. El [PR #63](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/63) llevó ese mismo árbol a `main` en `2c6d20b`.

| Comprobación                               | Resultado                                                                                                                                                                                                                                                                                                                                                                                                         |
| ------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Formato, lint, guardia visual, compilación | Aprobados en Windows y en Actions.                                                                                                                                                                                                                                                                                                                                                                                |
| Angular y Functions                        | 188 pruebas de Angular y 61 unitarias de Functions aprobadas.                                                                                                                                                                                                                                                                                                                                                     |
| Trazabilidad                               | 8 pruebas de contratos y trazabilidad aprobadas. RESP-001 es obligatorio.                                                                                                                                                                                                                                                                                                                                         |
| Firestore y clientes anteriores            | El alta sin el campo guarda falso. Un documento sin campo se lee como «No» sin escribir. La edición antigua de notas y la desactivación conservan «Sí». El valor explícito falso lo desmarca.                                                                                                                                                                                                                     |
| Validación                                 | El servidor rechaza `null`, `1` y `"false"` en alta y edición antes de llamar al repositorio.                                                                                                                                                                                                                                                                                                                     |
| Permisos                                   | En emuladores se probaron Ver, Ver con Crear, Ver con Editar y la pérdida de Ver. El servidor denegó las acciones fuera de cada permiso. Angular comprobó la visibilidad de las acciones y el cierre al revocar Editar.                                                                                                                                                                                           |
| Custodia                                   | Se activó la opción con un bien asignado. Se conservó la fecha de actualización del bien. Tras devolverlo y entregarlo de nuevo, las colecciones de expedientes, folios y configuración seguían vacías.                                                                                                                                                                                                           |
| Chromium                                   | Dos casos locales aprobados, CAT-029 y RESP-001. Se verificaron el diálogo a 320 px, foco por Tab, selección con Espacio, ayuda accesible, guardado, recarga, búsqueda y retiro. En el emulador, del clic a la primera fila se midieron 4.126 ms y 227 ms en la repetición. El [PR #62](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/48088312077) pasó los 18 casos de navegador en CI. |

En la laptop el entorno aislado impidió iniciar el puerto local 4400 y un proceso de Angular terminó antes de completar la primera ejecución. Angular pasó al limitar el paralelismo. Dos corridas en frío de Emulator Suite pasaron 64 de 66 pruebas cada una. Se excedieron tiempos en preparación de datos y autenticación en la primera, y en autenticación y custodia en la segunda. Con el perfil local de emuladores y seis funciones iniciadas mediante OPTIONS en `demo-inventario-tup`, la repetición pasó las 66 pruebas de los nueve archivos con los límites originales. GitHub ejecutó el flujo estándar con sus propios emuladores.

Validaciones de integración aprobadas en [desarrollo](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/48090540996), [PR #63](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/48090661410) y [main](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/48091907649).

#### Comprobación en inventario-stg

El 8 de diciembre de 2026 a las 10:27 de Cancún se publicó Hosting `86ff2a9716d8d70a` desde `2c6d20b`. Los 16 archivos comprobados (HTML, CSS y JavaScript) coincidieron byte a byte con la compilación de staging. Solo cambiaron las revisiones de estas funciones de Node.js 22 en `us-central1`.

| Función          | Revisión anterior | Revisión activa | Instancias mínimas | Sin sesión |
| ---------------- | ----------------- | --------------- | ------------------ | ---------- |
| `createCategory` | `00004-kil`       | `00005-cof`     | 0                  | HTTP 401   |
| `listCategories` | `00009-nuq`       | `00010-zin`     | 0                  | HTTP 401   |
| `updateCategory` | `00004-heb`       | `00005-kup`     | 0                  | HTTP 401   |

También se obtuvo HTTP 401 desde `/api/listCategories`. Los permisos granulares de usuario y su revocación se verificaron con perfiles sintéticos en emuladores. Para la [prueba de staging](https://inventario-stg.web.app/configuraciones/categorias) se utilizó la sesión administrativa y una categoría temporal.

- **Lectura y alta.** Las dos categorías anteriores mostraron «No». El alta abrió con la casilla desmarcada y la ayuda debajo de Notas. Guardar con la casilla marcada mostró «Sí» y la recarga conservó el valor.
- **Búsqueda.** Al escribir «si» o «SÍ» apareció solo la categoría marcada. Al escribir «no» quedaron las dos anteriores. Se comprobó también la búsqueda por nombre y por una nota acentuada usando «movil».
- **Edición.** Desmarcar y cancelar conservó «Sí». Guardar el cambio a «No» se mantuvo tras recargar y la búsqueda cambió de resultado. Se volvió a marcar y se comprobó «Sí» tras desactivar y reactivar. Firestore confirmó el booleano verdadero y el contador en cero.
- **Retiro.** Se eliminó la categoría de prueba desde la interfaz. Se recuperaron las dos filas iniciales y se comprobó la ausencia del documento y su reserva de nombre en Firestore.
- **Tiempos observados.** Desde el inicio de una recarga completa de la ruta hasta detectar la primera celda visible, el navegador de prueba midió 4.190 ms y 2.256 ms en la repetición. Son dos mediciones con sesión iniciada e incluyen la recarga y la automatización. La verificación previa de HTTP 401 ya había invocado el servicio. El estado térmico de la instancia al recargar es indeterminado.

## Etapa 3. Categorías y custodia

- RESP-002: activar o desactivar la exigencia y cambiar el modelo tras una entrega. La entrega anterior conserva su decisión y la siguiente utiliza la configuración vigente. <!-- trace:required -->
- RESP-003: asignar en ambas categorías con Ver y Asignar de Activos y sin permisos documentales. Solo la categoría marcada genera un pendiente sin folio. Asignar sigue pidiendo únicamente destinatario. Una referencia rota produce un error recuperable sin escritura parcial. <!-- trace:required -->
- RESP-004: repetir una solicitud de entrega, simular escrituras simultáneas y fallo al crear el pendiente. Debe haber una sola custodia y obligación coherentes o ninguna. Una segunda entrega tras devolución usa una clave distinta, incluso para el mismo titular. <!-- trace:required -->

Comprobar también la ausencia del campo en categorías anteriores, el rechazo de valores inválidos y datos documentales enviados por el cliente, y la denegación directa en Firestore. Conservar el contrato de respuesta de Activos. Verificar en staging con datos sintéticos y retirar las custodias y pendientes de prueba.

### Resultados de la etapa 3 · 8 de diciembre de 2026

La implementación `8cfd0ae` y la corrección de la prueba `bfcca98` se integraron mediante el [PR #68](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/68) en `desarrollo` (`ba79360`). El [PR #69](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/69) llevó el mismo contenido a `main` (`91276e1`).

#### Pruebas y controles

| Prueba         | Resultado                                                                                                                                                                                                                                                                                                                                                             |
| -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Calidad        | Compilaciones de Functions y staging, formato, lint, primitivas visuales y comprobación de diferencias aprobados. Angular 190/190, Functions 62/62 y contrato y trazabilidad 8/8.                                                                                                                                                                                     |
| RESP-002       | La entrega de una categoría antigua sin el campo registró falso. Cambiar modelo, área y exigencia de categoría conservó la decisión anterior. Las siguientes entregas usaron el valor vigente, también al desmarcarlo y volver a activarlo.                                                                                                                           |
| RESP-003       | Un operador con Ver y Asignar, sin permisos documentales, entregó a un usuario activo sin áreas. Se comprobó la respuesta mínima, la ausencia de datos documentales en el historial y el rechazo directo de lectura y eliminación en Firestore. Las referencias rotas, el indicador no booleano y la decisión enviada por el cliente no produjeron cambios parciales. |
| RESP-004       | Dos solicitudes distintas para la misma versión produjeron una entrega y un rechazo. Dos envíos de la misma solicitud dieron dos respuestas de éxito y una sola escritura de custodia. Un expediente preexistente provocó el rechazo sin sobrescribirlo ni modificar el resto de documentos. Una nueva entrega al mismo destinatario tuvo otra clave.                 |
| Chromium local | 3/3 recorridos de Categorías, submenú y asignación desde Activos. Se comprobó el selector de destinatario, la pérdida de permiso, la entrega sin permiso documental, la vinculación al pendiente sin folio y la devolución. El formulario no cambió.                                                                                                                  |

En la primera integración local pasaron 67 de 68 casos. La prueba de desactivación de Usuarios excedió 15 segundos. Se ejecutó de nuevo la suite con ocho funciones inicializadas mediante OPTIONS en `demo-inventario-tup`, sin cambiar los tiempos. Pasaron 68/68 en nueve archivos. El primer recorrido local de Chromium detectó una referencia incorrecta al comparar el identificador de custodia en la propia prueba. La corrección y la repetición completa de los tres casos quedaron verificadas.

GitHub Actions aprobó el [PR #68](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/48121511661), [desarrollo](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/48122653390), el [PR #69](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/48122752466) y [main](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/48124157213). En main pasaron Angular 190/190, Functions 62/62, integración con Firebase 68/68, contrato y trazabilidad 8/8 y la suite completa de Chromium 19/19.

#### Comprobación en inventario-stg

Desde el árbol limpio de `91276e1` se publicó únicamente `manageInventoryCustody` en `us-central1` con Node.js 22. El primer intento se interrumpió durante la detección local de funciones, antes de subir código. Se repitió con el manifiesto temporal de la CLI. La revisión pasó de `00003-jez` a `00004-xiw`, activa con mínimo de cero instancias. Tanto la URL directa como la ruta de Hosting `/api/manageInventoryCustody` rechazaron solicitudes sin sesión con HTTP 401. La comparación antes y después confirmó que las demás funciones y Hosting (`59e31d9eb00168e6`) conservaron sus versiones. No se publicaron reglas, índices ni cambios de almacenamiento.

Desde Activos, con sesión administrativa y datos sintéticos, se seleccionó un destinatario activo sin áreas, permisos ni cuenta de acceso vinculada. Se contrastaron la tabla y los registros guardados en Firestore. Los permisos del operador restringido se probaron en emuladores.

| Categoría              | Operaciones en staging                               | Resultado en Firestore                                                                                                                |
| ---------------------- | ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| Requiere responsiva    | Entrega, devolución y nueva entrega al mismo usuario | Dos custodias distintas, una vigente. Dos expedientes pendientes con claves distintas, uno por entrega, sin folio ni emisión vigente. |
| No requiere responsiva | Una entrega al mismo usuario                         | Una custodia con decisión negativa y ningún expediente.                                                                               |

Se verificaron las claves derivadas de activo y custodia, las referencias y nombres de los catálogos y la coincidencia de las fechas de entrega. Se retiraron los 17 documentos del lote y la lectura posterior confirmó cero residuos.

**Límite de la etapa.** La devolución cierra la custodia. El expediente conserva la decisión de esa entrega, aunque ya no esté vigente. Las vistas, el cierre documental, la generación de folios y PDF y la revisión de custodias anteriores siguen fuera de este incremento.

## Autorización y navegación · RN-RESP-004–006

- RESP-005: dar Ver propias a una persona activa sin áreas ni permisos de Activos. Tras vincular su UID solo puede consultar sus documentos, sin directorio, notas internas, pendientes sin emitir ni acceso a inventario. La entrega previa al primer inicio de sesión conserva su titular. <!-- trace:required -->
- RESP-006: alterar usuario, ID, ruta, cursor y referencia del PDF para intentar leer documentos de un homónimo. Denegar sin revelar datos ni totales ajenos. También el administrador ve solo sus documentos en la vista personal. <!-- trace:required -->

### Etapa 2. Usuarios y navegación

- RESP-007: comprobar las cinco capacidades, sus dependencias, denegación por defecto y separación de Activos y Usuarios. Verificar titular sin áreas, coberturas vacía, simple y múltiple, administrador, inactivo y anónimo. <!-- trace:required -->
- RESP-008: comprobar guardado, relectura y revocación en el perfil y la sesión, incluidas áreas y compatibilidad con mapas anteriores sin pérdida de permisos. <!-- trace:required -->
- RESP-009: verificar cada combinación de lecturas, orden, grupo vacío, teclado, móvil, enlace general habilitado en la etapa 4, opción personal deshabilitada y ausencia de rutas futuras. <!-- trace:required -->

En las etapas de cada vista, ampliar la matriz a las operaciones reales por área, la navegación directa y el regreso a Dashboard por revocación. Probar la cancelación de resultados tardíos en listas, diálogos, vistas previas y descargas, cambio de sesión y configuración exclusiva del administrador.

#### Resultados del 8 de diciembre de 2026

El [PR #65](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/65) llevó `a0881e0` a `desarrollo` en `325c58a`. El [PR #66](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/66) integró el mismo árbol en `main` en `808368a`. Pasaron las comprobaciones de [la rama](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/48103030114), [desarrollo](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/48105137039), [PR a main](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/48105255688) y [main integrado](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/48110846279).

| Control             | Evidencia                                                                                                                                                                                                                                                                                                                             |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Calidad             | Formato, lint, primitivas visuales, compilación de Functions y build de staging aprobados. Contrato y trazabilidad 8/8.                                                                                                                                                                                                               |
| Angular y Functions | 190/190 y 62/62. Los dos ámbitos cuentan como un módulo. Las acciones generales requieren lectura general y son independientes entre sí. Ningún permiso ordinario se concede al recibir un activo.                                                                                                                                    |
| Emuladores          | 67/67 en nueve archivos de `demo-inventario-tup`. Se concedió lectura personal sin áreas y sin Activos. Se comprobó la gestión con cero, una y dos áreas, la revocación, el rechazo de mapas incompletos y la protección frente a clientes antiguos. Se rechazó el acceso administrativo de un usuario ordinario y el acceso anónimo. |
| Chromium local      | 5/5. Se comprobó el acordeón, el guardado de las dos lecturas, teclado, opciones deshabilitadas, retirada selectiva y total al recuperar el foco y acceso directo a una ruta futura. A 320 px no hubo desbordamiento horizontal.                                                                                                      |

La primera compilación identificó que el guard solo debía admitir módulos con ruta. La primera ejecución de Angular señaló una comprobación ambigua de Configuraciones y el estado de expansión tras recuperar el acceso. Se acotó la prueba al grupo correspondiente y se cerró el submenú al perder la última lectura. En la primera integración pasaron 66 de 67 casos. Las áreas de prueba interferían con una consulta posterior. Se añadió limpieza por caso antes de repetir. Las dos ejecuciones locales de integración usaron siete funciones iniciadas con OPTIONS. CI ejecutó el flujo estándar. El primer intento del PR #66 alcanzó el límite de 20 minutos durante la instalación de Chromium. El [segundo intento](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/48105255688/attempts/2) pasó sin cambios de código, tiempos ni configuración.

#### Publicación de la etapa 2 en inventario-stg

A las 12:00 de Cancún, Hosting pasó de `86ff2a9716d8d70a` a `59e31d9eb00168e6`. Se compararon 16 archivos de HTML, JS y CSS con el build de `808368a`, todos idénticos. Solo cambiaron las siguientes funciones, activas en Node.js 22, `us-central1`, con mínimo cero. Las once y `/api/listCategories` rechazaron las peticiones anónimas con HTTP 401. Los seis listados devuelven también el perfil al navegar. No se cambiaron reglas, índices, Storage, IAM ni producción.

| Función                        | Revisión previa | Revisión publicada |
| ------------------------------ | --------------- | ------------------ |
| `bootstrapAuthorization`       | `00010-yeb`     | `00011-wiz`        |
| `createAuthorizedUser`         | `00006-hos`     | `00007-tih`        |
| `listAreas`                    | `00006-xix`     | `00007-hat`        |
| `listAssetModels`              | `00007-bad`     | `00008-huq`        |
| `listAuthorizedUsers`          | `00008-jan`     | `00009-fur`        |
| `listCampuses`                 | `00006-led`     | `00007-jix`        |
| `listCategories`               | `00010-zin`     | `00011-bit`        |
| `listInventoryAssets`          | `00012-wiz`     | `00013-hiy`        |
| `listManufacturers`            | `00006-gah`     | `00007-qov`        |
| `setAuthorizedUserPermissions` | `00006-tar`     | `00007-teq`        |
| `updateAuthorizedUser`         | `00006-jok`     | `00007-wal`        |

En [Usuarios de staging](https://inventario-stg.web.app/usuarios) se utilizó la sesión administrativa y una autorización temporal de rol usuario, inactiva, sin áreas ni acceso a Activos. Se comprobó la persistencia de Ver propias tras recargar. Al seleccionar Generar se marcó Ver generales. Se agregaron Confirmar entrega y Anular, se guardó y se comprobó que los cinco permisos persistían y contaban como un solo módulo. Al retirar Ver generales se limpiaron las tres acciones y se mantuvo Ver propias tras recargar. Se retiró la lectura restante y la fila mostró «Sin permisos». Se eliminó la autorización temporal. La búsqueda por su correo tras recargar devolvió cero coincidencias y el directorio recuperó sus tres registros iniciales.

Se abrió el menú con Enter. En escritorio y a 320 px se comprobó el orden de «Mis responsivas» y «Ver responsivas» con «Próximamente». Ambas opciones estaban deshabilitadas. A 320 px el contenido y el ancho útil midieron 305 px, sin desbordamiento. Se usó teclado y se inspeccionaron los nombres accesibles, sin una sesión de lector de pantalla. No hay lista ni descarga de Responsivas que cronometrar en esta etapa.

Los escenarios de usuario restringido se ejecutaron con identidades sintéticas en emuladores. No se incorporaron rutas documentales, cambios de custodia, pendientes, folios, PDF ni operaciones de entrega de documentos. Las vistas se evaluarán en sus propias etapas.

## Configuración de plantilla y serie

- RESP-025: abrir solo como administrador, verificar las cinco secciones, texto con formato, variables, edición de diseño, logotipo, ejemplo inmediato, teclado y 320 px. Guardar y volver a abrir el borrador. <!-- trace:required -->
- RESP-026: denegar sesión anónima, usuario común incluso con permisos documentales y administrador revocado. Rechazar archivos inválidos, valores fuera de rango, variables desconocidas y firmantes inactivos o modificados. <!-- trace:required -->
- RESP-027: con el último número sintético 232 mostrar 233 sin reservarlo. Exigir confirmación, rechazar retroceso y colisión y comprobar que solo una de dos publicaciones con la misma revisión se confirma. Conservar originales y serie al recuperar versiones. <!-- trace:required -->
- RESP-028: publicar con usuarios sintéticos, cambiar un texto, recuperar como borrador sin retroceder la numeración, probar revocación en sesión y comprobar ausencia de emisiones y reservas. <!-- trace:required -->

## Verificación de la etapa 6

El [PR #77](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/77) integró la funcionalidad `1ded635` en `desarrollo` (`95a6af6`). El [PR #78](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/78) la integró en `main` (`71edd76`). Se comprobó la igualdad de contenido en cada integración. Pasaron GitHub Actions sobre el [PR inicial](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/48375495552), [desarrollo](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/48376990273), [el PR hacia main](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/48377049078) y [main integrado](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/48378429846).

| Suite de main                      | Pruebas aprobadas |
| ---------------------------------- | ----------------: |
| Angular                            |               197 |
| Unitarias de Functions             |                62 |
| Integración en emuladores Firebase |                71 |
| Trazabilidad                       |                 8 |
| Chromium                           |                22 |
| **Total**                          |           **360** |

También pasaron formato, lint, control visual y compilación de staging. El lockfile del workspace y el de despliegue de Functions incluyen PDFKit. La auditoría de ejecución de Functions (`npm audit --omit=dev` sobre su lockfile independiente) reportó los mismos cinco avisos moderados en los mismos paquetes que la rama base. Ninguno alto ni crítico en esa comprobación.

### Emisión y descarga con números de prueba

- En `demo-inventario-tup` dos entregas concurrentes reservaron QA-233 y QA-234. Dos confirmaciones de la misma entrega devolvieron un solo número. Se probaron valor cero y desconocido, placa, accesorios, observaciones, firmantes y revisiones obsoletas por cambios de activo, imagen, nombre del firmante o versión publicada.
- Se reconstruyeron los dos puntos de interrupción mediante datos controlados del emulador. El reintento después de reservar y el reintento después de crear el objeto conservaron el folio. La descarga comprobó el SHA-256 y recuperó los mismos bytes incluso al modificar el activo y desactivar un firmante. Se comprobó la lectura por área, el rechazo de generación con solo Ver, la revocación de cobertura y la denegación de lectura y escritura directas en Storage.
- En la laptop el recorrido completo de Chromium (31,4 s de prueba) revisó el PDF, invalidó la revisión al editar observaciones, emitió y descargó desde la tabla. El archivo `QA-233.pdf` empezó con la cabecera PDF. El caso de servidor reforzado también pasó en local.
- Se renderizó con Poppler un documento de una página y uno de dos páginas, ambos en carta de 612 × 792 pt. Se inspeccionaron acentos, textos con negrita y cursiva, identidad, tabla, imagen presente y ausente, campos opcionales, salto de página y tres firmas agrupadas. Para imprimir, las familias sans serif de la plantilla usan Helvetica y las serif usan Times con sus estilos.

### Vista previa con la plantilla oficial de staging

El 9 de diciembre de 2026 a las 13:59 de Cancún, Hosting pasó de `4cb1da52e9d410fd` a `db7584cad62e7ffd`. La comparación de HTML, JS y CSS encontró 21 archivos idénticos al build de `71edd76`. Las únicas revisiones modificadas fueron `listinventoryassets-00015-kah`, `listresponsivas-00002-xar` y `manageresponsivapdf-00001-vid`. Las tres funciones quedaron en Node 22, mínimo de instancias 0, y rechazaron las solicitudes anónimas con HTTP 401.

Se usó una custodia sintética y la plantilla oficial ya publicada (versión 1). Se buscó por placa, se abrió **Generar PDF** con Enter y se completaron estado físico, accesorios y observaciones. La preparación tardó 1,95 s y la primera vista previa 1,38 s. Al editar una observación desaparecieron la revisión y la confirmación previas. La segunda vista previa tardó 0,98 s. Son tiempos puntuales desde la acción hasta el control visible en el navegador automatizado. La vista previa integrada estuvo disponible. La política de navegación del navegador de pruebas bloqueó la apertura del PDF temporal en una pestaña aparte.

Por decisión del responsable, la prueba terminó al cerrar la vista previa. Firestore confirmó la misma versión de plantilla y las mismas marcas de actualización de configuración y serie, expediente pendiente y cero emisiones. Se retiraron los nueve registros de prueba con precondiciones de versión y se verificó que los nueve quedaron ausentes.

### Cómo usarlo

En [Ver responsivas](https://inventario-stg.web.app/responsivas/generales), pulse **Generar PDF** en la fila pendiente, complete los datos y revise la **Vista previa**. **Confirmar y emitir PDF** asigna el folio oficial. La fila pasa a **Por firmar y entregar** y ofrece **Descargar PDF**. Generar requiere Ver y Generar sobre el área de entrega. Descargar requiere Ver sobre esa área.

## Verificación de la etapa 5

El [PR #74](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/74) integró `b2e944f` en `desarrollo` (`4810f70`). El [PR #75](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/75) llevó el mismo contenido a `main` (`66349e5`). Se comprobó la igualdad de los archivos tras cada integración.

Pasaron [el PR de la funcionalidad](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/48159469378/attempts/2), [desarrollo](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/48161437324), [el PR de integración](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/48161558486) y [main](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/48162864467). En el PR inicial se corrigió el formato de la prueba de logotipo. Después se repitió el mismo commit por un tiempo agotado en Fabricantes. En main pasaron formato, lint, compilación y las siguientes pruebas.

| Suite               | Aprobadas | Comprobaciones de la etapa                                                                                                                        |
| ------------------- | --------: | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| Angular             |       197 | Variables, formato, folio, navegación y descarte de lecturas tardías                                                                              |
| Functions unitarias |        62 | Regresión del servidor                                                                                                                            |
| Emuladores          |        70 | Acceso anónimo y no administrativo, logotipo, validación de firmantes, dos publicaciones concurrentes con una sola ganadora, retroceso y colisión |
| Trazabilidad        |         8 | Referencias del código y las pruebas de los cuatro criterios                                                                                      |
| Chromium            |        21 | Teclado, 320 px, logo, formato, vista previa, borrador tras recargar, publicación, recuperación y revocación                                      |

La suite local completa de emuladores se interrumpió tras un fallo de arranque de Modelos y presión de memoria. El caso específico de servidor superó inicialmente los 10 s de preparación y Chromium superó los 20 s de espera del login. En la repetición local pasaron RESP-026 y RESP-027 con hasta 90 s para inicializar el emulador, y RESP-025 y RESP-028 en Chromium (44,9 s de prueba) con más margen para el arranque y acceso. Esos límites se aplicaron fuera del repositorio. Las ejecuciones completas de GitHub usaron los límites del proyecto.

### Publicación y seguridad

El 8 de diciembre de 2026 a las 16:27 de Cancún se verificó [Hosting de inventario-stg](https://inventario-stg.web.app/configuraciones/responsivas). La versión pasó de `e144d0fad1d4a5ea` a `4cb1da52e9d410fd` y los 20 archivos de la comprobación (HTML, JS y CSS) coincidieron byte a byte con el build de main. La única función nueva fue `manageResponsivaSettings`, revisión `manageresponsivasettings-00001-dij`, Node 22 y mínimo de instancias 0. No cambiaron las revisiones de otras funciones. La llamada sin sesión devolvió HTTP 401 y `UNAUTHENTICATED`. Los rechazos por rol y la revocación de acceso se comprobaron con identidades de emulador. No se tocaron permisos reales ni producción.

### Recorrido administrativo en staging

- Antes de iniciar se comprobó que no había configuración, serie ni versiones. Se crearon dos usuarios ficticios activos sin áreas ni identidad vinculada. Desde el Dashboard, la primera apertura de la configuración tardó 2,83 s y la repetición 0,64 s desde el clic hasta ver «Configurar plantilla». Son observaciones puntuales con automatización, sin inferir un arranque en frío del servidor.
- Se abrió con Enter. Se cambiaron identidad, descripción con negrita y variable de placa, cargos y firmantes, tamaño de letra y visibilidad del valor. La vista previa resolvió la placa de ejemplo. La carga y normalización de imágenes se probaron en Chromium local y emuladores.
- El borrador sobrevivió a la recarga sin activar la serie. La confirmación quedó deshabilitada hasta aceptar el corte de prueba 232. La versión 1 proyectó 233. Se intentó guardar 231 y se rechazó con HTTP 400.
- Tras cambiar la razón social y confirmar 300, la versión 2 proyectó 301. Recuperar la versión 1 como borrador restituyó su razón social y mantuvo el próximo 301 y la versión 2 vigente.
- Firestore confirmó revisión 4, dos versiones, borrador recuperado y corte 300. Ni el 233 ni el 301 de la serie de prueba se reservaron. Se retiraron seis registros propios con precondición de versión (dos usuarios, dos versiones, configuración y serie). Se verificaron **cero residuos** en esas seis rutas.

### Uso después de la prueba

Entre como administrador en [Configuraciones → Responsivas](https://inventario-stg.web.app/configuraciones/responsivas). Revise los datos, el logotipo, los textos y el diseño con la vista previa. Seleccione usuarios activos para el otorgante y el Vo. Bo. y complete cargos y etiquetas. Puede guardar el borrador antes de tener el último número confirmado. Para publicar, compruebe el registro institucional, indique el último número utilizado y revise la serie en la confirmación. El siguiente número mostrado es una proyección.

El valor 232 es un ejemplo de prueba. No se adoptó un corte real ni se reservaron folios. Quedan pendientes la aprobación institucional de textos, firmantes, logotipo y último número, y la generación del PDF en la etapa 6.

## Verificación de la etapa 4

El [PR #71](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/71) llevó `b822ff6` a `desarrollo` (`20e99ff`). El [PR #72](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/72) integró el mismo contenido en `main` (`1246b46`). Las comprobaciones de GitHub Actions pasaron en el [primer PR](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/48138021210), [desarrollo](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/48139509658), [segundo PR](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/48139632486) y [main](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/48141033668/attempts/2).

### Pruebas de RESP-010 y RESP-011

| Entorno        | Resultado                                                                                                                                                                                                                                                                                                                                                         |
| -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Local          | Formato, lint, control visual, compilaciones y diferencias aprobados. 194/194 Angular, 62/62 Functions y 8/8 de contratos y trazabilidad. Se verificó el descarte de lista y detalle tardíos al cambiar de área.                                                                                                                                                  |
| Emuladores     | 69/69. Con un área, 11 pendientes distribuidos en dos páginas sin duplicados. Con ambas áreas, 12. Sin áreas, cero registros, totales y opciones. El titular de la lectura propia no obtiene acceso general. Se rechazaron acceso anónimo, usuario inactivo, parámetros inválidos, manipulación de ID y revocación. Un ID de otra área se trató como inexistente. |
| Traslado       | Una entrega del área A conservó su visibilidad en A después de mover el activo a B. Con cobertura exclusiva de B se pudo consultar el activo, pero su etiqueta quedó oculta incluso en la búsqueda y tras haber servido la misma página con ambas áreas. Se comprobaron también las custodias exenta, anterior sin decisión y cerrada y el bien disponible.       |
| Filtros        | Se probaron búsqueda con varias palabras sin acentos, serie, marca, categoría, área, fechas inclusivas y rango invertido. Una entrega del 8 de diciembre a las 04:30 UTC pertenece al día 7 en Cancún.                                                                                                                                                            |
| Chromium local | 3/3 recorridos seleccionados. Menú y revocación, consulta general sin permiso de Activos, detalle, retorno de foco con Escape, segunda página, 320 px sin desbordamiento de página, revocación con diálogo abierto, ficha y listado de Activos y regresión de asignación y devolución.                                                                            |
| GitHub Actions | En el commit integrado pasaron Angular 194/194, Functions 62/62, integración 69/69, contratos y trazabilidad 8/8, Chromium 20/20 y la comprobación de vulnerabilidades altas o críticas de runtime.                                                                                                                                                               |

En local se interrumpió un proceso de Vitest en la prueba de iconos. La ejecución con dos procesos completó las 194 pruebas de Angular. La primera integración obtuvo 67/69. El inicio de Usuarios excedió 15 segundos y la búsqueda de «Pendiente» en Activos comparaba el texto sin normalizar la etiqueta. Se corrigió la comparación y se repitieron los nueve archivos con ocho funciones inicializadas por OPTIONS en el emulador. No se ampliaron tiempos ni se omitieron casos.

El [primer intento en main](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/48141033668/attempts/1) tuvo 68/69 en integración. MOD-036, que prueba el reemplazo simultáneo de imágenes de modelo, indicó que la limpieza requería reintento. Se repitió el trabajo completo sobre el mismo SHA y pasó sin cambios. Esta etapa no modificó el flujo de imágenes.

### Publicación y aceptación técnica en inventario-stg

Desde el árbol limpio de `1246b46`, el 8 de diciembre de 2026 se publicó `listResponsivas` (revisión `00001-fim`) y se actualizó `listInventoryAssets` de `00013-hiy` a `00014-kid`. Ambas funciones quedaron activas en us-central1 con Node.js 22 y mínimo cero. Se contrastaron las revisiones antes y después. Las demás funciones conservaron su versión. Los cuatro accesos anónimos por URL directa y Hosting dieron HTTP 401. Hosting cambió de `59e31d9eb00168e6` a `e144d0fad1d4a5ea` a las 14:32 de Cancún. Los 18 archivos cotejados (HTML, JS y CSS) coinciden byte a byte con la compilación local. Sin despliegue de reglas, índices, Storage o producción.

Con sesión administrativa se entregaron dos bienes sintéticos al mismo destinatario sin áreas, permisos ni cuenta vinculada. La tabla pasó de guiones a «Pendiente» y «No requiere». Buscar la placa parcial y «pendiente» devolvió una fila y la ficha mostró el estado. En [Ver responsivas](https://inventario-stg.web.app/responsivas/generales) se comprobó la búsqueda automática por serie combinada con área, categoría y los dos límites de la misma fecha. Solo apareció el equipo obligado. El detalle mostró los datos de la entrega sin folio. Escape restauró el foco en Ver detalle y conservó los filtros. La búsqueda del exento tras limpiar los filtros dio cero. Al devolver el bien obligado, la ficha volvió a mostrar un guion y el lote desapareció del listado de vigentes. La lectura de Firestore confirmó que el expediente permanece sin folio y sin emisión. «Mis responsivas» siguió deshabilitada.

Desde Dashboard con el menú abierto se cronometró del clic en «Ver responsivas» a la fila visible, incluyendo autorización y navegación. Cada columna corresponde a una observación, sin calcular una mediana.

| Entorno                                                           | Primera apertura | Repetición desde Dashboard |
| ----------------------------------------------------------------- | ---------------: | -------------------------: |
| Chromium y emuladores recién iniciados, 11 pendientes autorizados |         2.470 ms |                     288 ms |
| Staging, navegador integrado, dos filas en la vista inicial       |         2.199 ms |                     980 ms |

En staging la instancia arrancó durante el despliegue a las 14:32:12 de Cancún y atendió ambas aperturas a las 14:34:12 y 14:34:20. Por ello la primera apertura no acredita arranque en frío de Cloud Run. Los dos POST de la primera apertura registraron 1.273 y 266 ms de servidor. En la segunda, 244 y 237 ms. El arranque en frío local se midió en un recorrido aislado de Chromium sin inicializar previamente la función. Los tiempos de ambos entornos no son directamente comparables. No se cargan fotos, vistas previas ni PDF en esta consulta.

Se retiraron los 15 documentos sintéticos del lote y la comprobación posterior no encontró residuos. Las pruebas con usuarios de alcance restringido, revocación, traslados, paginación y ancho de 320 px se realizaron en emuladores. En staging se usó solo la cuenta administrativa disponible. Se comprobaron teclado y nombres accesibles, sin sesión de lector de pantalla.

El alcance termina en la consulta general y la proyección autorizada. «Mis responsivas», la preparación del documento, la emisión, descarga, confirmación e historial siguen en sus etapas respectivas. La consulta de lista vuelve a leer los expedientes en alcance y agrupa sus relaciones en cada petición. Los tiempos con datos sintéticos no son una estimación de carga con todo el inventario.

## Listas y elaboración · RN-RESP-007–012

- RESP-010: validar búsqueda dinámica por placa, receptor, fecha, serie, categoría, modelo, marca y valores visibles. Combinar área, categoría y fechas. Verificar detalle, paginación, totales, cierre de diálogo, teclado, 320 px, cero resultados, traslados, permisos revocados y aislamiento entre áreas. <!-- trace:required -->
- RESP-011: comprobar columna y ficha de Activos con y sin lectura general, bien disponible, exento, pendiente, traslado y custodia antigua. Usar lecturas por lote, sin solicitud por fila. Comprobar que una devolución retira el pendiente y que el caché no revela decisiones ajenas. <!-- trace:required -->

Las pruebas de folio, estados emitidos y cierres se incorporarán al habilitar esos flujos.

- RESP-012: emitir con serie e imagen ausentes, precio de compra desconocido, importe cero y precio de compra con centavos. Verificar estado físico, accesorios, observaciones y firmantes. No modificar datos del activo ni inventar importes o fechas. <!-- trace:required -->
- RESP-013: revisar una vista previa en carta con acentos, nombres largos, accesorios extensos y salto de página. Contrastar logotipo, lugar, fecha, datos en dos columnas, imagen, texto aprobado y tres firmas con la referencia institucional. Cancelar no consume folio ni conserva PDF. <!-- trace:required -->
- RESP-014: cambiar plantilla, imagen, firmantes o versión del activo entre vista previa y emisión. Exigir revisión al detectar discrepancia. Tras emitir, modificar esos datos y verificar que la descarga conserva los mismos bytes y datos originales. <!-- trace:required -->

## Folios, archivo y vista personal · RN-RESP-008 y RN-RESP-013–014

- RESP-015: con corte sintético 232, emitir dos custodias concurrentes y reintentar la misma solicitud. Comprobar 233 y 234 una vez cada uno, sin afectar la serie de placas. Bloquear la emisión ordinaria sin corte válido. <!-- trace:required -->
- RESP-016: interrumpir la generación después de reservar y después de escribir el archivo privado. El reintento recupera el mismo número y original. Probar acceso anónimo, URL manipulada, lectura directa, objeto no finalizado y tentativa de subir un escaneo. Ninguna concede acceso. <!-- trace:required -->
- RESP-017: verificar Vigentes e Histórico con varios bienes de la misma persona, cambio de nombre y reasignación del mismo bien a otro titular. Comprobar que cada persona conserva solo sus registros y que el titular no puede descargar por la vía personal. <!-- trace:required -->

## Confirmación, cierre y corrección · RN-RESP-015–017

- RESP-018: probar casillas desmarcadas, una sola marcada, fecha futura y fecha previa a la entrega. Solo confirmar datos válidos con permiso. Verificar autor, hora del servidor, fecha efectiva, versión y observación interna, sin adjunto, nueva custodia ni duplicación por doble clic. <!-- trace:required -->
- RESP-019: devolver antes de emitir, antes de confirmar y después de confirmar. Conservar el último estado y la incidencia que corresponda. La devolución funciona aunque el titular esté inactivo o el operador carezca de permisos documentales. <!-- trace:required -->
- RESP-020: trasladar el bien de A a B manteniendo la custodia y comprobar la política territorial acordada. El PDF conserva los datos originales y el titular conserva su acceso. La devolución usa el área actual del activo. <!-- trace:required -->
- RESP-021: anular con y sin motivo. Conservar original, confirmaciones y folio. La custodia sigue vigente. Una sustitución autorizada enlaza ambas versiones con nuevo número y exige nueva confirmación. Reimprimir no consume folio. <!-- trace:required -->
- RESP-022: competir emisión contra devolución y confirmación contra anulación. Evitar dos documentos vigentes, publicación tardía de un archivo y confirmación de un folio sustituido. Registrar el resultado recuperable y comprobar que una respuesta tardía no vuelve a abrir la entrega. <!-- trace:required -->

## Validación transversal · RN-RESP-001–017

- RESP-023: revisar diálogos, teclado, foco, etiquetas, contraste, lector de pantalla y 320 px. Medir primera fila, foto, vista previa y descarga por separado, en frío y repetición con mínimo cero. La lista no debe cargar el generador PDF.
- RESP-024: simular activación con custodias previas, folios repetidos, series ausentes, titular ambiguo y hoja marcada «Asignado». Separar los casos para conciliación sin generar documentos, confirmar firmas ni realizar una migración real.

## Aceptación de la etapa 6

Probar servidor y navegador con custodias sintéticas, vista previa sin reserva, reintento del mismo folio, original inmutable y revocación por área. Revisar visualmente el PDF carta, los saltos de página y las firmas. En staging comprobar la plantilla publicada y la igualdad de la serie antes y después del recorrido.

## Ajustes de Ver responsivas de la etapa 6

- RESP-029: comprobar los iconos de acciones por estado, nombre accesible, ayuda al enfocar y operación por teclado. Verificar que clasificación, estado físico, accesorios y observaciones siguen siendo editables. <!-- trace:required -->
- RESP-030: comprobar precio de compra ausente, cero y con centavos. Cambiarlo en Activos entre revisión y confirmación exige otra vista previa. Comprobar el precio guardado en el original. <!-- trace:required -->
- RESP-031: comprobar que el servidor toma los firmantes y la moneda de la plantilla, rechaza campos protegidos y bloquea una nueva emisión si un firmante pierde vigencia. La descarga del original conserva sus bytes. <!-- trace:required -->

### Pruebas locales del ajuste

En `demo-inventario-tup`, RESP-012/014–016/030–031 comprobó precio ausente, 0 y 125,75, seis intentos de sustituir campos protegidos, cambio de precio, firmante renombrado o inactivo, concurrencia y descarga del original. RESP-013/029 recorrió los cuatro iconos en Chromium a 320 px, los nombres accesibles y la ayuda al pasar con Tab desde Ver detalle. Comprobó dos selectores editables, los datos oficiales en lectura, la invalidación de la revisión y la descarga de `QA-233.pdf`. Pasaron Functions, compilación de staging, lint y las ocho pruebas de trazabilidad. La revisión visual del PDF carta abarcó una y dos páginas, cero y precio ausente, con las tres firmas juntas.

### Verificación en staging de los ajustes

Se integró la implementación por los PR [#80](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/80) y [#81](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/81). GitHub Actions aprobó el [PR hacia desarrollo](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/48401170968), el [commit en desarrollo](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/48402264032), el [PR hacia main](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/48402345618) y el [commit integrado](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/48403437671). En main pasaron 197 pruebas Angular, 62 unitarias de Functions, 71 de integración con emuladores, 8 de trazabilidad y 22 de Chromium.

En `inventario-stg` se publicó el commit `5f76337` el 9 de diciembre de 2026 a las 16:05 (Cancún). Hosting quedó en `995f3a04ef31fb97`. Se compararon 20 archivos de la compilación con sus respuestas públicas. La única función actualizada fue `manageResponsivaPdf`, revisión `manageresponsivapdf-00002-haw`, con mínimo de instancias en cero. La solicitud sin sesión recibió HTTP 401.

En el navegador autenticado se filtró una entrega sintética, se pasó de Ver detalle a Generar PDF con Tab y se abrió con Enter. El botón mostró su ayuda y el icono de documento. El diálogo de la plantilla oficial v1 mostró **MXN 1,234.50**, la moneda y los dos firmantes con sus cargos en lectura. Solo había selectores para clasificación y estado físico. Se completaron los datos de entrega, se abrió la vista previa integrada y se cerró el diálogo. El expediente siguió pendiente, sin folio ni emisión. Se compararon las marcas de actualización de la serie, configuración y versión publicados antes y después y se retiraron los nueve registros sintéticos, con cero residuos. La emisión y descarga completas se comprobaron en emuladores.

Para usarlo, abra **Responsivas → Ver responsivas**. El ojo abre el detalle. El documento con el signo más abre la preparación. La flecha circular recupera una reserva pendiente y la flecha de descarga obtiene el PDF original. El precio se corrige en Activos y los firmantes en Configuraciones → Responsivas. Al revisar otra vista previa se muestran los datos vigentes.

## Espaciado de encabezado y firmas

- RESP-032: comprobar en la muestra del editor la separación dirección–título, el espacio para firmar y la distancia de 5 pt entre textos a escala carta. Comprobar filas y columnas y que el cargo y la función tienen peso regular. Renderizar el PDF con nombres largos y una entrega que obligue a paginar. Verificar visualmente y por posición las líneas, títulos y tres firmas. En staging abrir la muestra y la vista previa provisional de una entrega sintética y comparar la serie antes y después. <!-- trace:required -->

### Verificación del espaciado en staging

Se integró el ajuste mediante los PR [#83](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/83) y [#84](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/84). GitHub Actions aprobó [PR hacia desarrollo](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/48416824681), [desarrollo](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/48418199195), [PR hacia main](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/48418242425), [main integrado](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/48419443287).

En local se renderizaron cuatro PDF sintéticos en carta (612 × 792 pt). El documento corto ocupó una página. El largo, su variante con firmas en filas y el caso de salto justo antes de la despedida ocuparon dos páginas cada uno. Se inspeccionaron las páginas y se comprobaron coordenadas y pesos de letra del PDF. Las líneas de las tres columnas coincidieron aun cuando el nombre y cargo del otorgante ocuparon dos renglones. En el caso de límite, la última observación quedó en la primera página y «Atentamente» y las tres firmas quedaron juntos en la segunda. Se midió un aumento de 6 pt entre dirección y título respecto al ejemplo anterior con espaciado general de 8 pt.

Chromium verificó en la muestra las separaciones de 14, 8, 36, 6 y 5 pt a escala de la hoja y las distribuciones de una y tres columnas. El flujo completo de emisión y descarga se verificó en emuladores.

Se desplegó `0db323c` el 9 de diciembre de 2026 a las 17:31 (Cancún). Pasaron 360 pruebas en el commit integrado. En `inventario-stg`, Hosting quedó en `6bc95acb8eb7669c` y `manageResponsivaPdf` en `manageresponsivapdf-00003-nes` con mínimo cero. Los 20 archivos de Hosting comprobados coincidieron con la compilación y la función rechazó la solicitud anónima con HTTP 401.

En el editor de staging se abrió la plantilla oficial v3 sin cambiarla. La muestra dio 14 pt entre dirección y título, 8 pt después del título, 36 pt para firmar, 6 pt bajo la línea y 5 pt entre nombre, cargo y función. La medición confirmó tres firmantes, peso 700 para el nombre y 400 para la función. En Ver responsivas se generó la vista previa provisional de una entrega sintética con la versión 3 y se cerró antes de emitir. El navegador de pruebas mostró el marco de vista previa en blanco, de modo que la inspección visual de las páginas PDF se realizó localmente con el código desplegado. La plantilla, la configuración y la serie conservaron sus marcas de actualización. La entrega quedó pendiente, sin folio ni emisión. Se retiraron los nueve registros sintéticos y se comprobó que quedaron cero residuos.

## Verificación de la etapa 7

El 9 de diciembre de 2026 se integró la etapa mediante [PR #86 a desarrollo](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/86) y [PR #87 a main](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/87). Se desplegó el código de `e0e86b21e9834733f00f19f03bff82b95a2daacc`.

| Prueba                                  | Resultado observado                                                                                                                                                                                                                                                                                                                                                     |
| --------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Autorización y custodia en emuladores   | Confirmar funcionó con Ver y Confirmar entrega, incluso tras un traslado del activo. Con solo Ver o Generar, sin cobertura del área histórica, tras revocar el permiso o con la custodia cerrada, la operación se rechazó.                                                                                                                                              |
| Validación y concurrencia en emuladores | Se rechazaron un pendiente, una reserva incompleta, un folio o versión obsoletos, fechas inválidas, un adjunto y una sola declaración. Dos solicitudes idénticas concurrentes conservaron un evento. Una repetición distinta no sobrescribió su contenido.                                                                                                              |
| Navegador con emuladores                | A 320 px se probaron cancelación, ambas casillas, fecha, transición y consulta del detalle. Se compararon los bytes descargados antes y después con resultado idéntico. Aprobaron las 197 pruebas locales de Angular y los 22 recorridos Chromium de la [validación del PR a main](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/48431341712). |
| Publicación en inventario-stg           | Hosting publicó `c6d903353028a0d5` a las 18:42, hora de Cancún. Los 20 archivos web coincidieron con el build. Solo cambiaron las revisiones de listInventoryAssets, listResponsivas y manageResponsivaPdf. Las tres quedaron activas, con mínimo cero y respuesta 401 ante una solicitud anónima.                                                                      |
| Confirmación autenticada en staging     | Se utilizó un expediente con folio sintético `QA-FIRMA-501C6AAE`, preparado fuera de la serie institucional. El diálogo abrió con las dos casillas vacías. Cancelar descartó los cambios. Con una sola casilla, una fecha futura o una anterior a la entrega, el botón permaneció deshabilitado.                                                                        |
| Resultado en staging                    | Con ambas casillas y fecha efectiva 09/12/2026, el expediente pasó de Por firmar y entregar a Firmada y entregada. El filtro encontró la fila, el detalle mostró el operador, la fecha de registro y la observación interna y se inició la descarga del original. El evento único vinculó folio y emisión con las versiones 3 y 4.                                      |
| Serie y retirada                        | Coincidieron el último reservado y la marca de actualización de la serie antes y después. La plantilla oficial v3 conservó su revisión. La generación del PDF sintético original siguió intacta. Se retiraron 11 registros y un archivo, y se comprobó su ausencia. Consumo de folios oficiales: cero.                                                                  |

## Verificación de la etapa 8

El 9 de diciembre de 2026 se verificó en `inventario-stg` el commit `56ab3da`, integrado por [desarrollo (#89)](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/89) y [main (#90)](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/90).

| Prueba                          | Resultado                                                                                                                                                                                                                                                                                                                                                                                          |
| ------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Consulta autenticada en staging | En Responsivas → Mis responsivas, la cuenta administradora con cero áreas asignadas vio la entrega propia vigente del lote QA con el estado «Por firmar y entregar». Histórico mostró su entrega devuelta como «Firmada y entregada», aunque el equipo ya tenía un nuevo receptor. La nueva entrega a otra persona y el pendiente propio sin PDF quedaron fuera de ambas listas.                   |
| Descargas en staging            | Se inició la descarga del original desde Vigentes y desde Histórico. Se observó el evento de descarga en el navegador para la vigente y la confirmación de la aplicación para la histórica.                                                                                                                                                                                                        |
| Permiso mínimo en emuladores    | Un usuario de rol ordinario con solo «Ver propias» y cero áreas consultó ambas vistas y descargó sus dos originales. Los bytes coincidieron con los archivos de prueba. Se verificaron dos titulares, la vinculación posterior de identidad, el cambio de nombre y el rechazo de descargas ajenas, permisos revocados y perfiles inactivos. En staging se usó la sesión administradora disponible. |
| Pruebas automatizadas           | Pasaron 198 pruebas locales de Angular y los 23 recorridos Chromium del [PR a main](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/48438696039). También pasó la [validación del commit desplegado](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/48439537487).                                                                                   |
| Despliegue                      | Hosting publicó `09903fb0465e29e7` a las 19:27, hora de Cancún. Los 23 archivos coincidieron con el build. Las revisiones `listresponsivas-00004-tuj` y `manageresponsivapdf-00005-sal` quedaron activas con mínimo de instancias en cero. Ambas devolvieron HTTP 401 al consultar sin sesión.                                                                                                     |
| Serie oficial y retirada        | La serie conservó el último número reservado y su fecha de actualización. La plantilla oficial mantuvo su revisión. Las huellas SHA-256 de los tres originales de prueba coincidieron y los 15 registros conservaron su versión durante la consulta. Se retiraron los 15 registros y los tres PDF del lote QA y se comprobó su ausencia. Folios oficiales consumidos: **0**.                       |

## Verificación de la etapa 9

El 10 de diciembre de 2026 se probó en `inventario-stg` el commit `6d7e9e6`, integrado de desarrollo a main mediante el [PR #93](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/93).

| Caso                                               | Resultado                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Anular con el equipo asignado en staging           | El botón de confirmar permaneció deshabilitado sin motivo. Al registrar el motivo para `QA-R9-92390276`, la custodia siguió abierta. El expediente quedó «Pendiente de sustitución». Se localizó por el folio anterior y el filtro «Con folio anulado». Desde el historial se descargó el original anulado.                                                                                                                                                                                                                                                                                                                                |
| Devolver y después anular en staging               | Se devolvió el equipo de prueba desde Activos. En Ver responsivas → Custodia → Cerradas se vio «Cerrada sin confirmación». Después de anular `QA-R9-2D8F1BE9`, la ficha conservó ese cierre. La fila ofreció Ver detalle. El historial mostró entrega, emisión, devolución y anulación, con motivo, operador y fecha. El equipo quedó disponible y la anulación no abrió otra emisión.                                                                                                                                                                                                                                                     |
| Permisos, sustitución y concurrencia en emuladores | Se probaron devoluciones antes de emitir, antes de confirmar y después de confirmar. La gestión documental se autorizó por área original y la devolución por área actual, incluso con solo permisos de Activos. La confirmación y la anulación concurrentes no se sobrescribieron. Una devolución concurrente con la emisión impidió reabrir la entrega. Una sustitución recibió un folio nuevo y exigió su propia confirmación. La vista personal retuvo los folios anulados sin motivo interno ni descarga. La descarga del original histórico coincidió byte por byte con la original.                                                  |
| Interfaz y validaciones                            | Pasaron las 198 pruebas de Angular, lint y el recorrido Chromium de anulación e historial a 320 px. GitHub Actions aprobó [desarrollo](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/48562755024) y [el PR](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/48562771465). La primera ejecución de main registró un fallo de concurrencia en MOD-036, del módulo de imágenes de Modelos. La repetición completa sobre el mismo commit aprobó, incluidos los emuladores y Chromium. [Ejecución de main](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/48564246699). |
| Publicación                                        | Hosting publicó `e04a5e08de4d5be6` a las 09:10 de Cancún. Los 23 archivos web comprobados coincidieron con la compilación. Cambiaron cuatro revisiones: `listinventoryassets-00017-xuc`, `listresponsivas-00005-lef`, `manageinventorycustody-00005-xah` y `manageresponsivapdf-00006-nuf`. Las cuatro quedaron activas, con mínimo de instancias en cero y respuesta HTTP 401 sin sesión.                                                                                                                                                                                                                                                 |
| Serie y retirada                                   | Se conservaron el último número reservado, la fecha de actualización de la serie y la revisión 4 de la plantilla oficial. Las dos huellas SHA-256 y las generaciones de Storage de los PDF permanecieron idénticas. Los dos lotes sumaron 22 registros y dos PDF retirados con ausencia verificada. Consumo de folios oficiales: **0**. La emisión completa de la sustitución se probó en emuladores.                                                                                                                                                                                                                                      |

## Accesorios entregados obligatorios

- RESP-033: a 320 px verificar etiqueta, ayuda, campo vacío, error accesible al salir y bloqueo local ante blanco. Aceptar una descripción o «Sin accesorios». Borrar tras revisar debe retirar la vista previa y la confirmación. Cerrar limpia el error. Conservar la recuperación de reservas. <!-- trace:required -->
- RESP-034: probar que la callable rechaza en vista previa y emisión el campo ausente, vacío, solo espacios o de más de 1500 caracteres, incluso con una revisión válida. Verificar que no se reserve folio ni se almacene el PDF. Mantener emisión válida y descarga en emuladores. <!-- trace:required -->

**Verificación local del 17 de diciembre de 2026.** Pasaron las tres pruebas de la fachada, las ocho de trazabilidad, el lint de Angular y Functions, el control visual y la compilación de staging. En Chromium a 320 px se comprobó el aviso al salir del campo, «Sin accesorios», la eliminación de la revisión al borrar el texto y una emisión con descarga usando «Cargador y ratón». En los emuladores de `demo-inventario-tup`, los ocho intentos inválidos devolvieron HTTP 400 (`INVALID_ARGUMENT`). La serie sintética permaneció en 232 y el original seguía ausente antes de la emisión válida.

**Integración.** La rama `fix/responsiva-accesorios-obligatorios` (`d877969`) se integró por [#152](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/152) en desarrollo (`baf7e36`) y por [#153](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/153) en main (`0e35964`). [Actions de desarrollo](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/50131603649) requirió una repetición por la limpieza concurrente de imágenes en MOD-036. El mismo commit pasó sin cambios en Modelos ni en los límites. [Actions de main](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/50134741531) pasó al primer intento con 434 pruebas (213 Angular, 82 Functions, 92 emuladores, 39 Chromium y 8 trazabilidad). Persisten seis avisos moderados de ejecución y, en la instalación completa, 26 moderados, tres altos y dos críticos. No se modificaron dependencias.

**Staging.** El 17 de diciembre de 2026 se publicó exclusivamente Hosting `a7ddf30e96d1cd35` en `inventario-stg`. Se cotejaron 37 archivos de HTML, JavaScript y CSS con la compilación. Se conservaron las revisiones de las 50 Functions. La validación de servidor ya existía en `manageResponsivaPdf`.

En [Ver responsivas](https://inventario-stg.web.app/responsivas/generales) se abrió con el teclado una entrega sintética. La etiqueta indicaba «obligatorio» y la vista previa estaba deshabilitada. Al salir con espacios y salto de línea se anunció «Indique los accesorios entregados». Con «Sin accesorios» se obtuvo la vista previa de la plantilla oficial v4 sin observaciones. Al borrar se retiraron la revisión y la confirmación. «Cargador y ratón» habilitó otra revisión. Se cerró sin emitir y al reabrir no había texto ni error anterior.

La entrega siguió pendiente, sin folio ni emisión. Se cotejaron las marcas de actualización de serie, configuración y plantilla antes y después. Se retiraron los nueve documentos de prueba y se comprobó su ausencia. Sin cambios en datos reales, correos ni producción.

## Consulta personal y aviso de entrega

- RESP-035: verificar la tabla simplificada de Vigentes e Histórico sin Acciones ni descarga por interfaz o callable. Comprobar el estado físico de la emisión, la separación entre titulares, el cambio de titular, los folios anulados y los originales antiguos sin estado físico. Probar a 320 px. <!-- trace:required -->
- RESP-036: confirmar dos veces simultáneamente con el mismo operador. Verificar un solo evento y un intento de aviso por emisión. Rechazar el destino aportado por el cliente y confirmar que ni un conflicto ni un reintento envíen otro correo. <!-- trace:required -->
- RESP-037: verificar el mensaje institucional al titular activo sin áreas, aislamiento de las pruebas, enlace fijo autenticado, texto alternativo, datos escapados y exclusión de notas. Probar ausencia de destinatario, rechazo e incertidumbre del proveedor sin reenvío. <!-- trace:required -->

**Verificación local del 17 de diciembre de 2026.** Pasaron 86 pruebas unitarias de Functions, ocho de trazabilidad, cuatro de Angular y tres integraciones seleccionadas con emuladores. En dos recorridos de Chromium se comprobaron las cinco columnas y la ausencia de acciones y enlaces a 320 px, la revocación, la confirmación y la descarga de gestión. La operación personal retirada devolvió HTTP 400 para entregas propias y ajenas. Las descargas de gestión devolvieron HTTP 403 a quien solo tenía lectura propia. Dos confirmaciones simultáneas devolvieron un aviso simulado y una repetición sin envío. Pasaron lint, normalización visual y compilación. Los procesos locales de Angular agotaron inicialmente el tiempo de arranque en el entorno restringido. La repetición fuera de ese entorno pasó sin cambios en los límites.

**Integración.** La [primera ejecución](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/50156060666) midió el ancho a 320 px durante el cambio de tamaño del menú lateral. En `1bf3a75` la prueba espera el ajuste del ancho y verifica también Histórico. Ambos recorridos locales volvieron a pasar. La rama `feat/mis-responsivas-aviso-entrega` pasó por [#155](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/155) a [desarrollo, `1953471`](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/50160352317) y por [#156](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/156) a [main, `8dbdd77`](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/50162068178). Pasaron los dos PR y ambas ramas. En main se aprobaron 438 pruebas en el primer intento, con 213 de Angular, 86 de Functions, 92 de integración, ocho de trazabilidad y 39 de Chromium. La auditoría de ejecución reportó seis moderadas y ninguna alta o crítica. Incluyendo desarrollo, npm reportó 26 moderadas, tres altas y dos críticas. Se conservaron las dependencias y el lockfile.

**Staging.** Hosting `23e10ceb20cd0d59` coincidió con la compilación de main en los 37 archivos cotejados (índice, JavaScript y CSS). Se actualizaron `listresponsivas-00007-raz` y `manageresponsivapdf-00007-hef` para la prueba. La revisión final `manageresponsivapdf-00008-vib` conserva el envío institucional activo y elimina el identificador de muestra. Ambas funciones mantienen el mínimo de instancias en cero. Se conservaron las otras 48 revisiones y la política de acceso del secreto. Las dos llamadas directas y la consulta por Hosting rechazaron el acceso sin sesión con HTTP 401. El control inicial incluyó por error una ruta de Hosting sin función asociada. Se corrigió el control para usar la llamada directa de gestión, tal como hace Angular.

**Verificación visual y correo.** Con sesión administrativa sin áreas, Vigentes e Histórico mostraron cinco encabezados, sin botones ni enlaces en la tabla. Se comprobó el nombre de la emisión aunque el activo había cambiado, la placa, «Seminuevo» y «Usado» según el original, y la exclusión de la emisión ajena y la entrega pendiente de emisión. El folio ficticio `QA-R3-65E2C1CB-V` pasó de «Por firmar y entregar» a «Firmada y entregada» el 17/12/2026 y conservó la fecha de custodia del 16/12/2026. Gestión mantuvo la descarga. Se comprobó un solo evento y un solo aviso aceptado por Gmail, limitado a `inventario@tecplayacar.edu.mx`. El usuario confirmó la recepción única con folio y botón «Ver mis responsivas», sin adjuntos.

**Retirada.** Se comprobaron las generaciones y huellas de los tres originales ficticios. Se retiraron 17 documentos de prueba y tres PDF privados, sin residuos. La versión 4 de la plantilla y la serie oficial permanecieron intactas. Se consumieron cero folios oficiales.

## Etapa 3.5 · CA-08 y AUD-DAT-002

`users-emulator.spec.ts` RESP-019 compara el PDF tras traslado y baja, deniega consulta al área de destino y mantiene la historia del receptor.

## 3.6 · RESP-013, RESP-018, RESP-021, RESP-029 y RESP-033

La devolución de R4-15 se contrasta con su operación, activo, vínculo de custodia, expediente sin emisión, consulta exacta de página uno y dos eventos ordenados. Las otras entregas mantienen la generación, descarga, firma, anulación y sustitución. Prueba de señal con respuesta invertida y foco durante los 300 ms de búsqueda. Las diez repeticiones conjuntas cuentan como diez recorridos y un caso único. [Diagnóstico](../auditorias/etapa-3-6-estabilidad-imagenes.md).

## Etapa 3.7 · Rendimiento y costos

Verificar listados con y sin texto, marca en ficha, búsquedas por folio previo, filtros de estado, área y categoría.

[Expediente de 3.7](../auditorias/etapa-3-7-rendimiento-costos.md).

## CAL-012 · Regresión

Revisar borrador, selección, emisión y listado personal manteniendo los permisos actuales. [Registro común de mediciones y pruebas pendientes](../auditorias/etapa-3-8-accesibilidad-documentacion.md).
