# Mantenimiento de equipos · Pruebas

3.3.4–5 · Comprobar bloqueo por avances, cambio de invitación y conservación de reservas. [Casos CA-06 y CA-20](../migracion/etapa-3-3.md) en `users-emulator.spec.ts`.

- MAN-001: comprobar el filtro global antes de paginar, la combinación con búsqueda y área, los equipos asignados y compartidos, el proyector y la computadora archivada. Renombrar la categoría conservando su ID y comprobar que un homónimo con otro ID queda fuera. <!-- trace:required -->
- MAN-002: comprobar la ficha, las referencias incompletas, los permisos y la presentación del filtro exclusivamente en inventario activo. <!-- trace:required -->

Usar datos sintéticos en emuladores. En staging verificar la vinculación de la categoría sin renombrarla, validar la entrega desplegada y registrar los resultados.

## Verificación de la etapa 1 en staging

El 10 de diciembre de 2026 se publicó `dbdd228` en `inventario-stg`. Se verificó que la categoría «Computadora» estaba activa y que el identificador del entorno coincidía con el de la categoría existente.

| Comprobación                      | Resultado                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| --------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Listado autenticado en staging    | En Activos, el área de prueba mostraba tres bienes activos. «Solo equipos para mantenimiento» devolvió exactamente dos: una laptop con custodio y una PC compartida. El proyector quedó fuera. Buscar «compartida» redujo el total a una fila.                                                                                                                                                                                                       |
| Fichas e Histórico en staging     | La ficha de la PC compartida mostró «Elegible». Las fichas del proyector y de la computadora archivada mostraron «No elegible». Histórico permitió consultar el registro archivado y no ofreció el filtro de elegibilidad.                                                                                                                                                                                                                           |
| Identidad y alcance en emuladores | Con un perfil ordinario limitado por área se verificaron totales, 13 resultados en dos páginas sin duplicados, un área ajena vacía, ficha ajena rechazada y permiso retirado. Renombrar la categoría y dar su antiguo nombre a otra mantuvo la selección original. Recategorizar el modelo actualizó los resultados. Se probó el estado de referencia incompleta y el error de configuración. La sesión de staging fue la administrativa disponible. |
| Publicación                       | Hosting `d82ccfb0fcdd8e2d`, 12:04 de Cancún, 23 archivos idénticos a la compilación. Solo cambió la revisión de `listInventoryAssets`, de `00017-xuc` a `00018-geg`, con mínimo de instancias en cero. La misma consulta sin sesión recibió HTTP 401.                                                                                                                                                                                                |
| Retirada de datos                 | Se verificó la retirada de los 11 documentos sintéticos, incluidos los cuatro activos. La categoría institucional se consultó en modo de lectura.                                                                                                                                                                                                                                                                                                    |

La etapa se integró mediante el [PR a desarrollo](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/96) y el [PR a main](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/97). Pasaron las pruebas específicas locales de emuladores y Chromium, la compilación y lint. La primera validación del commit integrado registró el fallo intermitente MOD-036 en imágenes de Modelos. La repetición completa aprobó sobre el mismo SHA, incluidos los 24 recorridos Chromium. [GitHub Actions de main](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/48597652622).

## Etapa 2. Permisos y navegación

- MAN-003: verificar administración, denegación por defecto, usuario sin áreas, acciones dependientes de Ver generales, revocación y protección de concesiones frente a un editor anterior. <!-- trace:required -->
- MAN-004: verificar las dos opciones, filtros por permiso, navegación por teclado a 320 px y retirada del grupo al revalidar. Las dos opciones indican disponibilidad futura. <!-- trace:required -->

## Verificación de la etapa 2 en staging

El 10 de diciembre de 2026 el [PR a desarrollo](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/99) y el [PR a main](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/100) integraron el cambio. El [commit publicado](https://github.com/omarsanchez-gif/inventario-tup-angular/commit/fa95e5c00ef2c5b52d1c4789bede9f96952c01e9) aprobó 199 pruebas Angular, 62 unitarias de Functions, 76 de emuladores, 8 de contrato y trazabilidad y 25 recorridos Chromium. La auditoría de runtime reportó cinco avisos moderados y cero altos o críticos. [GitHub Actions de main](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/48611182881).

En staging se usó la sesión administrativa y un perfil sintético sin áreas ni identidad de inicio de sesión. Antes del despliegue, el editor de ese perfil carecía del apartado Mantenimiento. Después de recargar, el sidebar mostró ambas opciones deshabilitadas con «Próximamente». En Usuarios se concedieron Ver propios y Programar. El editor seleccionó también Ver generales y dejó Registrar mantenimiento sin marcar. La relectura del perfil desde Firestore y la reapertura del editor confirmaron las concesiones. Al marcar Registrar mantenimiento y después retirar Ver generales, se desmarcaron las dos acciones y se conservó Ver propios. Al retirar este último y guardar, la cuenta volvió a mostrar «Sin permisos». Se verificaron la revocación persistida, las áreas vacías y la eliminación del perfil temporal.

En emuladores se probó el perfil ordinario sin áreas, el rechazo a un usuario que intenta administrar permisos, los permisos incompatibles, la protección frente al editor v4 y la revocación. En Chromium a 320 px, Enter desplegó el grupo. Se probaron las opciones personal, general y ambas juntas. Al retirar la última desapareció el grupo. El primer intento de CI de desarrollo registró el fallo intermitente MOD-036 de imágenes de Modelos. La repetición aprobó sobre el mismo commit. [Ejecución de desarrollo](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/48608929611).

A las 13:11 de Cancún, Hosting pasó de `d82ccfb0fcdd8e2d` a `aa1eeeaf800249cf`. Los 23 archivos de HTML, JavaScript y CSS comprobados coincidieron byte a byte con la compilación. Las doce funciones modificadas permanecieron activas con Node.js 22 y mínimo de instancias en cero. Las doce rechazaron la solicitud sin sesión con HTTP 401. Se conservó la referencia de Activos a la categoría Computadora.

| Función                        | Revisión anterior                        | Revisión publicada                       |
| ------------------------------ | ---------------------------------------- | ---------------------------------------- |
| `bootstrapAuthorization`       | `bootstrapauthorization-00011-wiz`       | `bootstrapauthorization-00012-hos`       |
| `createAuthorizedUser`         | `createauthorizeduser-00007-tih`         | `createauthorizeduser-00008-wun`         |
| `listAreas`                    | `listareas-00007-hat`                    | `listareas-00008-wec`                    |
| `listAssetModels`              | `listassetmodels-00008-huq`              | `listassetmodels-00009-vup`              |
| `listAuthorizedUsers`          | `listauthorizedusers-00009-fur`          | `listauthorizedusers-00010-peg`          |
| `listCampuses`                 | `listcampuses-00007-jix`                 | `listcampuses-00008-nuh`                 |
| `listCategories`               | `listcategories-00011-bit`               | `listcategories-00012-jah`               |
| `listInventoryAssets`          | `listinventoryassets-00018-geg`          | `listinventoryassets-00019-boj`          |
| `listManufacturers`            | `listmanufacturers-00007-qov`            | `listmanufacturers-00008-pok`            |
| `listResponsivas`              | `listresponsivas-00005-lef`              | `listresponsivas-00006-vil`              |
| `setAuthorizedUserPermissions` | `setauthorizeduserpermissions-00007-teq` | `setauthorizeduserpermissions-00008-qes` |
| `updateAuthorizedUser`         | `updateauthorizeduser-00007-wal`         | `updateauthorizeduser-00008-sog`         |

## Etapa 3. Criterios de aceptación

- MAN-005: buscar por placa y programar una computadora con o sin custodio. Probar sin permiso de Activos, fuera de área, con permiso retirado y con un bien archivado o de otra categoría. <!-- trace:required -->
- MAN-006: comprobar en emuladores y navegador el alta y el cambio de fecha, versión, fechas inválidas, solicitudes repetidas y competencia entre operadores. Verificar una sola visita y la conservación de los cambios. <!-- trace:required -->

## Verificación de la etapa 3 en staging

La agenda se integró mediante el [PR a desarrollo](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/102) y el [PR a main](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/103). La validación del commit integrado aprobó 199 pruebas Angular, 62 unitarias de Functions, 77 de emuladores, 8 de contrato y 26 recorridos de Chromium. [GitHub Actions del commit publicado](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/48622266729).

En la interfaz de staging, con una sesión administrativa, se abrió la ficha de una PC compartida de prueba. Antes de publicar se comprobó que la ficha mostraba su elegibilidad. Después, el enlace precargó la placa y mostró el equipo sin custodio. Se programó para el 11 de diciembre de 2026 y se cambió al 14 de diciembre. La nueva fecha persistió al recargar. Desde Mantenimiento → Programar visita se consultó una laptop con custodio y se programó para el 11 de diciembre. Las consultas de un proyector y de un equipo archivado devolvieron el mismo aviso de equipo no disponible.

En el primer guardado de la PC compartida, Cloud Run rechazó la solicitud antes de invocar la función. La interfaz mantuvo la fecha y permitió reintentar. El segundo envío confirmó la visita. Firestore contenía una visita por equipo, dos eventos para la PC y uno para la laptop, con las fechas, el área y la custodia esperadas. Se retiraron los 16 documentos sintéticos y se comprobó su ausencia.

En Emulator Suite se programó con el permiso Programar y sin Ver de Activos. Se comprobó el rechazo de equipos ajenos, archivados y de otra categoría, de una sesión anónima, de un usuario con solo Registrar y de fechas inválidas. Dos peticiones concurrentes dejaron una sola visita. Repetir el envío conservó la visita y sus eventos. Se rechazaron una versión anterior y la reutilización del identificador con un contenido distinto. Firestore denegó la lectura directa. A 320 px en Chromium, el operador programó, reprogramó, verificó la fecha tras recargar y regresó al Dashboard al perder Programar.

Se desplegó la función manageMaintenanceSchedule en Node.js 22, región us-central1, revisión `managemaintenanceschedule-00001-yus`, con mínimo de instancias en cero. La comparación con las 47 funciones anteriores confirmó que conservaron sus revisiones. La URL directa y la ruta de Hosting devolvieron HTTP 401 sin sesión. Hosting pasó de `aa1eeeaf800249cf` a `3091b90e0dea3075` a las 14:03 de Cancún. Los 25 archivos HTML, JS y CSS verificados coincidieron con la compilación de `d9360a8`.

## Etapa 4. Criterios de aceptación

- MAN-007: comprobar admin, Ver generales sin acceso a Activos, varias áreas, sin cobertura, permiso personal aislado y revocación. Trasladar un activo y verificar que solo el área actual lo ve. Excluir referencias inconsistentes, equipos archivados y equipos sin visita. <!-- trace:required -->
- MAN-008: probar orden, búsqueda automática por valores visibles, filtro de área, total y paginación. Comprobar custodia y equipo compartido, estados vacíos, acceso por menú y URL, revocación en sesión y presentación a 320 px. <!-- trace:required -->

### Verificación local

La prueba de emuladores comprobó que un traslado retira la visita y sus totales de la cobertura anterior en la siguiente consulta. Chromium mostró doce visitas repartidas en dos páginas con un lector de dos áreas. El filtro redujo el listado a un equipo y la búsqueda por custodio funcionó sin acentos. Para la pantalla de 320 px se ajustó la distribución de los campos y se repitió el recorrido completo hasta la revocación. Las 200 pruebas Angular aprobaron, incluida una respuesta tardía al cambiar de áreas.

## Verificación de la etapa 4 en staging

Se integró el [PR a desarrollo](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/105) y después el [PR a main](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/106). La validación de main aprobó 200 pruebas Angular, 62 unitarias de Functions, 78 de emuladores, 8 de trazabilidad y contrato, y 27 de Chromium. La auditoría de runtime registró cinco avisos moderados y cero altos o críticos. En desarrollo, la prueba preexistente MOD-036 de reemplazo concurrente de imágenes falló en la primera ejecución y aprobó al repetirse sobre el mismo commit. [Repetición de desarrollo](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/48641407546/attempts/2). [GitHub Actions del commit desplegado](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/48643797400).

Antes de publicar, el menú mostraba «Ver mantenimientos generales» deshabilitado con «Próximamente». Tras recargar en la sesión administrativa de staging, el enlace abrió el listado. La búsqueda por placa mostró dos visitas en orden cronológico. Filtrar por Norte dejó la PC compartida del 15 de diciembre de 2026, sin custodio. En Sur se encontró la laptop del 16 de diciembre por el nombre del custodio.

Se trasladó la PC sintética de Norte a Sur manteniendo la visita abierta. Al volver a consultar con el filtro Norte, la pantalla mostró cero coincidencias. Con Sur apareció la misma PC con fecha 15 de diciembre y la búsqueda de ambas placas mostró dos visitas. La consulta indexada en Firestore confirmó las dos placas en Sur y ninguna en Norte. El documento original conservó la fecha, la versión y el área registrada al programar. Se retiraron los nueve documentos sintéticos y se comprobó su ausencia en Firestore y en la búsqueda de la app.

El aislamiento entre operadores se probó con identidades de emulador. Se validaron cobertura por varias áreas, perfil sin áreas, permiso personal independiente, revocación, acceso directo a la ruta y rechazo de respuestas tardías. La sesión administrativa de staging verificó la navegación, los filtros, la custodia y el traslado.

El índice de Activos por área y visita programada quedó listo. La nueva función listMaintenanceVisits se publicó en us-central1 con Node.js 22, revisión `listmaintenancevisits-00001-doy` y mínimo cero. Las 48 funciones anteriores conservaron sus revisiones. Tanto el acceso directo como la ruta de Hosting devolvieron HTTP 401 a solicitudes sin sesión. Hosting pasó de `3091b90e0dea3075` a `085c6f316cf4b8e2` a las 15:58 de Cancún. Los 26 archivos comprobados coincidieron byte por byte con la compilación local.

## Selección múltiple · Criterios de aceptación

- MAN-009: listar computadoras elegibles con Programar, buscar y combinar área y situación, seleccionar varias placas y mantener la selección entre páginas y filtros. Verificar acceso desde la ficha, equipo compartido y retiro de permisos. <!-- trace:required -->
- MAN-010: confirmar una fecha para tres equipos, reprogramar un subconjunto y comprobar visitas e historial independientes. Probar cambio de área, versión concurrente, reintento y resultado parcial sin sobrescritura. <!-- trace:required -->

## Registro de actividades · Criterios de aceptación

- MAN-011: abrir desde la agenda, mostrar las nueve actividades en orden, guardar avances, exigir el motivo de No aplica, reabrir, corregir y conservar la visita programada. Probar teclado y pantalla de 320 px. <!-- trace:required -->
- MAN-012: cubrir permisos independientes, área vigente y traslados, equipo compartido, visitas anteriores, reprogramación, datos inválidos, edición simultánea y reenvío idempotente. <!-- trace:required -->

## Verificación de la etapa 5 en staging

El 11 de diciembre de 2026 se publicó `f245bd1` desde la rama de trabajo `feat/mantenimiento-registro-actividades`, base `33f3b80`. [PR a desarrollo](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/110) · [PR a main](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/111) · [CI de main](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/48801577984).

En GitHub Actions pasaron 202 pruebas de Angular, 62 unitarias de Functions, 79 integrales en emuladores, 8 de trazabilidad y contrato y 29 de Chromium. Se aprobaron formato, lint, comprobación visual y ambas compilaciones. La auditoría de runtime registró cinco avisos moderados y cero altos o críticos.

En emuladores se comprobó el permiso Registrar separado de Programar, la lectura de visitas anteriores, el rechazo de equipos archivados o ajenos, el traslado entre áreas y la revocación. Dos escrituras simultáneas sobre la misma versión produjeron un éxito y un conflicto. Un reenvío idéntico produjo un único evento. Completar las nueve actividades mantuvo la visita programada. En Chromium se comprobó teclado, formulario a 320 px, motivo obligatorio, reapertura de avances y retirada del editor al revocar Registrar.

En staging se programaron tres computadoras sintéticas para el 17 de diciembre. En una compartida se abrió el formulario con las nueve actividades pendientes. Se marcó la limpieza como realizada y Office LTSC como No aplica. Guardar permaneció deshabilitado hasta escribir el motivo. Tras reabrir se marcó también la revisión de cables como realizada y se guardó la corrección. Se reprogramaron dos equipos al 18 de diciembre. El tercero conservó su fecha del 17. Al volver a abrir el equipo compartido permanecieron dos actividades realizadas, seis pendientes y una No aplica con su motivo. Firestore confirmó tres visitas abiertas, cinco eventos de agenda y dos guardados de actividades. Se retiraron los 22 documentos sintéticos y se verificó su ausencia.

Hosting pasó de `085c6f316cf4b8e2` a `bd8b63dde99c689f` a las 09:32 de Cancún. Los 27 archivos servidos comprobados coincidieron con la compilación local. La revisión `managemaintenanceschedule-00002-yos` de manageMaintenanceSchedule quedó activa en us-central1, con mínimo cero. Se comprobó HTTP 401 sin sesión en la función y a través de Hosting. Las otras 48 revisiones conservaron su versión.

## Etapa 6. Plantilla configurable

- MAN-013: comprobar acceso exclusivo de Administración, dos logotipos, edición, orden, límites, vista previa adaptable, borrador, confirmación, conflicto de revisión y recuperación sin sustituir el original. <!-- trace:required -->
- MAN-014: verificar visitas anteriores, altas con borrador y con versión publicada, captura según la lista correspondiente, rechazo de listas ajenas, cambios posteriores y reprogramación sin pérdida. <!-- trace:required -->

## Verificación de la etapa 6 en staging

El 14 de diciembre de 2026 se integró la rama `feat/mantenimiento-plantilla-configurable` desde `cf06b6d`. Implementación `ee9f624`, [PR 113 a desarrollo](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/113) en `e3984fa`, [PR 114 a main](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/114) en `b2dc690`. La [CI de main](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/49357081946) pasó con los 30 recorridos de navegador.

### Regresiones y publicación de prueba

- Pasaron 204 pruebas de Angular, 62 unitarias de Functions, ocho controles de trazabilidad y permisos, tres integraciones y tres recorridos de Chromium seleccionados con MAN-01. Formato, lint, estándar visual, compilaciones y auditoría de runtime al umbral alto aprobados. Quedan cinco avisos moderados. Se conservaron dependencias y lockfile.
- MAN-013. En emuladores se verificaron dos logotipos, formatos inválidos, límites, sesión revocada, borrador, revisión, publicación y recuperación de la versión inicial. Dos publicaciones con la misma revisión generaron una sola versión. La prueba a 320 px comprueba el nuevo orden antes de quitar otra fila.
- MAN-014. En emuladores se generaron dos publicaciones. La visita de la primera conservó su lista y avances al reprogramarse tras la segunda. Las listas ajenas y referencias rotas fueron rechazadas. Se mantuvo la captura de visitas anteriores y la comprobación por área actual.

### Comprobación en inventario-stg

Hosting pasó de `bd8b63dde99c689f` a `50067cce7d323b33` a las 13:21 de Cancún. Los 28 archivos comprobados coincidieron con el build. Las revisiones `managemaintenancesettings-00001-pub` y `managemaintenanceschedule-00003-nin` quedaron activas en us-central1 con Node.js 22 y mínimo cero. Ambas rechazaron solicitudes anónimas con HTTP 401, incluida la ruta de agenda por Hosting. Las otras 48 revisiones permanecieron iguales.

Con sesión administrativa y configuración inicialmente vacía, el editor rechazó una actividad sin texto. Se cambió el título, se agregó una décima actividad, se subió a la novena posición y se editaron instrucciones y firma. Tras revisar la vista previa se volvió a editar, se guardó el borrador y se recuperaron los cambios al recargar. La plantilla vigente conservó las nueve actividades iniciales. La publicación se limitó a emuladores para preservar la configuración institucional.

Se programó una computadora sintética para el 18 de diciembre. Ver mantenimientos generales abrió las nueve actividades vigentes sin la del borrador. Firestore confirmó versión 0, una visita, un evento de agenda y ninguna captura. Se retiraron y se comprobó la ausencia de los siete documentos sintéticos, incluido el borrador. No se emitieron documentos ni se enviaron notificaciones.

## Etapa 7. Hoja de mantenimiento en PDF

- MAN-015: verificar la autorización administrativa y por área, permisos incompletos, revocación, cambios de área o de fecha, integridad de la visita y versiones inicial, fijada, posterior y ausente por error. Comprobar que generar no realiza escrituras. <!-- trace:required -->
- MAN-016: validar el PDF de una visita, campos manuales vacíos incluso con avances, equipo sin custodio, textos, logotipos, paginación y firmas. Probar vista, descarga e impresión, teclado, 320 px y descarte por cierre o pérdida de acceso. <!-- trace:required -->

## Verificación de la etapa 7 en staging

El 14 de diciembre de 2026 se integró la rama `feat/mantenimiento-pdf-visita` desde `1f57955`. Implementación `906aee8`, [PR 116 a desarrollo](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/116) en `9a395e0`, [PR 117 a main](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/117) en `2aeb000`. Pasó la [validación de main](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/49368297915) con 31 recorridos de navegador.

### Pruebas de la hoja de campo

- Pasaron 204 pruebas Angular, 65 unitarias de Functions, tres integraciones en emuladores y cuatro recorridos locales de Chromium con MAN-01, además de ocho controles de trazabilidad y permisos. Formato, lint, primitivas visuales y compilaciones aprobados. La auditoría de runtime conserva cinco avisos moderados, sin altos ni críticos. No hubo cambios de dependencias.
- MAN-015. Los emuladores comprobaron Administración y perfil con cobertura y ambos permisos, ausencia de sesión, pérdida de Registrar, equipo archivado, cambio de área y de fecha. Una visita reprogramada conservó los logotipos de su primera versión tras una segunda publicación. Se rechazaron la versión impuesta por el cliente y la referencia rota. La visita anterior mantuvo la plantilla inicial.
- MAN-016. Se revisaron con Poppler la plantilla inicial en una hoja carta y una muestra de 30 actividades extensas y dos logotipos en cuatro páginas. Se verificaron encabezados, orden, filas sin cortes, numeración, campos manuales y firmas juntas. Chromium a 320 px comprobó apertura por teclado, misma URL temporal en visor y descarga, archivo PDF y nombre por placa y fecha, botón Imprimir, reapertura y revocación. La prueba activó la impresión sin enviar un trabajo a una impresora física.

### Resultado en inventario-stg

Hosting pasó de `50067cce7d323b33` a `d6d980eecbc82e51` a las 14:17 de Cancún. Los 28 archivos comprobados coincidieron con la compilación. La revisión `managemaintenanceschedule-00004-dal` quedó activa en us-central1 con Node.js 22 y mínimo cero. La operación visitPdf sin sesión devolvió HTTP 401 en la función y por Hosting. Las otras 49 revisiones permanecieron sin cambios.

Desde una sesión administrativa se programó una computadora sintética sin custodio para el 18 de diciembre. En Ver mantenimientos generales se abrió el PDF desde Acciones y se comprobó la indicación de plantilla inicial y los controles Descargar PDF e Imprimir. El navegador integrado perdió la conexión al comprobar la descarga. El archivo descargado y la acción de impresión se verificaron en Chromium local y en CI. Firestore mantuvo la misma fecha de actualización de la visita antes y después, versión 0, un solo evento de agenda y cero capturas. Se retiraron los seis documentos sintéticos y se verificó su ausencia. La configuración institucional quedó intacta.

## Etapa 8. Horario semanal y cupos

- MAN-017: probar acceso administrativo, revisión concurrente, días, límites, traslapes y edición a 320 px. <!-- trace:required -->
- MAN-018: probar fecha sola antes de activar, disponibilidad por día en Cancún, franjas obligatorias, cupos por equipo compartidos entre áreas, grupos, búsqueda y presentación en agenda y PDF. <!-- trace:required -->
- MAN-019: disputar el último cupo, repetir solicitudes y reprogramar dentro del día y entre fechas. Verificar rechazo de revisiones obsoletas, conservación de plantilla y avances, reversión ante errores y pérdida de acceso. <!-- trace:required -->

## Verificación de la etapa 8 en staging

El 14 de diciembre de 2026 se integró `feat/mantenimiento-franjas-cupos` desde `36d57c7`. La implementación `bc9de46` pasó por el [PR 119 a desarrollo](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/119) en `0f627aa` y el [PR 120 a main](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/120) en `6343895`. La [CI de main](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/49392603941) aprobó las regresiones completas, incluidos los 32 recorridos de Chromium.

### Pruebas locales y en emuladores

Pasaron 205 pruebas Angular, 69 unitarias de Functions, cuatro integraciones y cinco recorridos de Chromium seleccionados con MAN-01, más ocho controles de trazabilidad y permisos. La ejecución de Angular se repitió por separado después de un tiempo de espera al iniciar Vitest. En Chromium local se amplió solo la espera de arranque de los servidores. Formato, lint, primitivas visuales y compilaciones aprobados. La auditoría de ejecución mantiene cinco avisos moderados sin altos ni críticos. No se modificaron dependencias.

- MAN-017. Solo Administración activa pudo guardar. De dos ediciones simultáneas de la misma revisión se aceptó una. Se comprobaron intervalos contiguos, duplicados, traslapes y límites de día y cupo. El editor funcionó a 320 px.
- MAN-018. Se confirmó el modo por fecha sin configuración, el bloqueo de días sin servicio y de franjas iniciadas en hora de Cancún, y el descarte de respuestas tardías. Para dos equipos, Chromium bloqueó la opción de un cupo y aceptó la de dos. Se comprobaron la búsqueda por hora, la impresión de la franja y el rechazo de un PDF con horario obsoleto.
- MAN-019. Dos equipos de áreas distintas disputaron una plaza y solo uno obtuvo reserva. Repetir la solicitud conservó un evento y un cupo. Un destino lleno conservó la reserva de origen. Tras cambiar el cupo, la revisión anterior se rechazó y la nueva permitió mover una visita dentro del día y luego a otra fecha. La plantilla y el avance se conservaron. Se verificó la ocupación de intervalos anteriores solapados.

### Resultado en inventario-stg

A las 16:17 de Cancún, Hosting pasó de `d6d980eecbc82e51` a `5dbc1d23b5b3c496`. Los 31 archivos cotejados coincidieron con la compilación de main. Las revisiones `managemaintenanceschedule-00005-xuq` y `listmaintenancevisits-00002-wal` están activas en us-central1 con Node.js 22 y mínimo cero. Ambas rechazaron solicitudes anónimas con HTTP 401. Se verificó el mismo rechazo en la ruta de programación por Hosting. Las otras 48 revisiones no cambiaron.

En sesión administrativa aparecieron los siete días sin configurar. El viernes, el editor rechazó 09:00–10:00 con tres lugares y 09:30–11:00 con uno por traslape. Se canceló la edición sin activar un horario global. Se programó una computadora sintética sin custodio para el 18 de diciembre únicamente por fecha. La consulta general devolvió una fila por placa. Firestore confirmó que seguía sin horario configurado, con una visita sin franja, plantilla inicial, un evento y cero capturas en el lote. Se retiraron los seis documentos sintéticos y se comprobó su ausencia.

La activación, la reserva con cupos y las carreras entre áreas se probaron en emuladores. Para activar el horario en staging, Administración debe guardar sus franjas reales en [Horarios de mantenimiento](https://inventario-stg.web.app/configuraciones/horarios-mantenimiento). Desde el primer guardado solo se puede programar en días configurados. Las visitas previas conservan su fecha.

## Etapa 9. Aviso de programación por correo

- MAN-020: verificar titular sin áreas, custodia devuelta o sustituida, usuario inactivo o ausente, dominio, destinatario único, fecha sola, franja local y contenido de una reprogramación. <!-- trace:required -->
- MAN-021: simular sin despacho, comprobar el transporte con datos ficticios y destinatario restringido, idempotencia ante repetición concurrente, rechazo de entradas manipuladas, conflictos y áreas ajenas. Confirmar independencia entre reserva y transporte. <!-- trace:required -->
- MAN-022: verificar en Programar mantenimiento el resultado de un lote mixto, la reprogramación, pantalla de 320 px, retiro al perder acceso y ausencia de correos en la respuesta. <!-- trace:required -->

- MAN-023: comprobar manualmente la recepción en la casilla autorizada de un aviso de programación y otro de reprogramación del mismo equipo sintético. Confirmar fechas, horario si corresponde y ausencia de duplicados. [Aceptada el 15 de diciembre de 2026](#recepción-en-gmail). <!-- trace:required -->

## Verificación de la etapa 9 en staging

El 14 de diciembre de 2026, la rama `feat/mantenimiento-aviso-programacion` partió de `84ed198`. Se integró `79f3d51` por el [PR 122 a desarrollo](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/122) en `d9b0d9a` y el [PR 123 a main](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/123) en `7891754`. La [CI de main](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/49405256712) aprobó las regresiones completas, incluidos 33 recorridos de Chromium.

### Pruebas locales y en emuladores

Pasaron 205 pruebas de Angular, 74 unitarias de Functions, cinco integraciones de mantenimiento, seis recorridos de Chromium seleccionados y ocho controles de trazabilidad y permisos. La primera integración agotó los cinco segundos predeterminados. Al aplicar el mismo límite de 60 segundos de las otras pruebas de agenda se aprobó el conjunto. Pasaron formato, lint, control visual y compilaciones. Se añadió Nodemailer 10.6.7 solo a Functions. La auditoría de ejecución conserva cinco avisos moderados, sin altos ni críticos.

- MAN-020. Se construyó un mensaje MIME local con destinatario único, sin copias ni adjuntos. Se comprobó el contenido por fecha, con franja de Cancún y al reprogramar. Se verificaron perfiles sin áreas, ausentes e inactivos, cambios de titular, custodia devuelta y rechazo de direcciones externas o múltiples.
- MAN-021. Dos solicitudes iguales concurrentes dejaron un solo evento. Al repetir se obtuvo el resultado original. Se rechazaron entradas de correo impuestas por el cliente y equipos fuera de cobertura. Un transporte simulado probó aceptación, rechazo y respuesta incierta sin reenvío automático. Se probaron los bloqueos por proyecto, lote, versión y falta de credencial.
- MAN-022. Chromium a 320 px mostró los resultados del lote por separado, cambió el aviso al inactivar al titular y retiró la información al perder acceso.

### Resultado en inventario-stg

A las 17:23 de Cancún, Hosting pasó de `5dbc1d23b5b3c496` a `ddfb5c1fd491c1e2`. Los 31 archivos cotejados coincidieron con la compilación. La revisión `managemaintenanceschedule-00006-kof` quedó activa en us-central1, con Node.js 22 y mínimo cero. La solicitud anónima devolvió HTTP 401 tanto en la función como por Hosting. Las otras 49 revisiones permanecieron iguales.

Desde una sesión administrativa se programaron dos equipos ficticios para el 18 de diciembre de 2026. El equipo con custodio activo sin áreas mostró «Correo simulado. No se envió». El compartido indicó «Sin custodio. No se envió correo». Al mover solo el primero al 21 de diciembre, apareció una confirmación y un solo aviso simulado. Firestore conservó dos visitas, tres eventos de agenda sin dirección de correo y cero capturas. Se retiraron los doce documentos de prueba y se confirmó su ausencia.

### Recepción en Gmail

El 15 de diciembre de 2026 se ejecutó MAN-023 desde `main` en `af706d0` ([CI aprobada](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/49411278107)). Pasaron las cinco pruebas de `maintenance-notification.spec.ts` y la compilación de Functions. Se activó temporalmente el [canal de prueba](../integraciones.md) en `manageMaintenanceSchedule`, revisión `managemaintenanceschedule-00007-xuk`, con la versión 1 del secreto. La única casilla autorizada fue la de Inventario, como remitente y destinataria.

Desde Programar visita se seleccionó solo `QA-MAN9-GMAIL`, con custodia activa de un usuario ficticio sin áreas. El horario institucional seguía sin configurar. Ambos mensajes indicaron que aún no había franja definida.

| Operación   | Fecha de visita | Aceptación SMTP registrada en hora de Cancún |
| ----------- | --------------- | -------------------------------------------- |
| Programar   | 18/12/2026      | 09:34:11                                     |
| Reprogramar | 21/12/2026      | 09:34:53                                     |

La interfaz mostró la aceptación del servicio en ambos casos. Firestore registró una visita, dos eventos con estado `aceptado` y cero capturas. Ningún evento incluyó una dirección de correo. El responsable de la casilla confirmó por separado la recepción de ambos mensajes con las fechas correctas y sin duplicados. **Prueba MAN-023 aceptada.**

Se retiraron los nueve documentos ficticios y se verificó su ausencia. La revisión `managemaintenanceschedule-00008-tix` quedó activa en simulación, sin indicador de prueba ni vínculo al secreto. Se retiró el permiso temporal de acceso al secreto y se conservó su versión 1 habilitada en Secret Manager. Ambas revisiones mantuvieron el mínimo de instancias en cero y rechazaron solicitudes anónimas con HTTP 401 por función y por Hosting. Hosting y las otras 49 funciones conservaron sus versiones. No se envió correo a custodios reales ni se modificó producción.

## Etapa 10. Respuesta del custodio

- MAN-024: comprobar «Invitación de mantenimiento» en asunto, texto y HTML de programación y reprogramación. Verificar el enlace de origen fijo, el botón, el requisito explícito de entrar en Inventario para cambiar el horario, el acceso institucional y el retorno seguro. Probar sesión ajena, falta de sesión, perfil inactivo, custodia sustituida o cerrada, enlace antiguo y equipo no elegible. <!-- trace:required -->
- MAN-025: verificar aceptación, cambio por fecha o franja, límites de Cancún, última plaza concurrente, revisión obsoleta, reintentos y conservación de la cita, plantilla y actividades. <!-- trace:required -->
- MAN-026: comprobar en navegador desde 320 px el retorno del acceso institucional, confirmación explícita sin permisos ni áreas, cancelación, reapertura, respuesta visible en la agenda y descarte de respuestas tardías. <!-- trace:required -->

En staging se autoriza una invitación adicional a la casilla de Inventario con una computadora ficticia. Comprobar que otra sesión no pueda responder, retirar el lote y restaurar la simulación. Los cambios de cupo y las respuestas del titular se prueban en emuladores.

## Verificación de la etapa 10 en staging

El 15 de diciembre de 2026 se publicó `276d217` en `inventario-stg` tras los PR [#126](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/126) y [#127](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/127). [Validación de main](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/49581411109).

En local pasaron 206 pruebas Angular, 76 unitarias de Functions, 6 integraciones seleccionadas en emuladores y 8 recorridos Chromium de Mantenimiento. La ejecución local de Angular interrumpida en paralelo terminó correctamente con dos trabajadores. Pasaron también formato, lint, controles visuales, permisos, trazabilidad y compilaciones. En main pasaron las 83 pruebas de integración y los 34 recorridos de navegador, las compilaciones y el control de auditoría de runtime. Antes de integrar se repitieron dos validaciones por MOD-036, una por tiempo y otra por limpieza de imagen. En el PR a main Playwright repitió un caso de Responsivas. Los controles pasaron sobre el mismo código y main aprobó al primer intento.

**MAN-024.** Una sola programación ficticia de QA-MAN10-GMAIL para el 22/12/2026, sin franja, produjo un evento y un aviso aceptado por Gmail hacia la casilla de Inventario. La aceptación SMTP se verificó por separado de la recepción en bandeja, que no se comprobó en esta ejecución. La agenda general mostró «Pendiente». Al abrir el enlace antes de retirar el lote, otra sesión institucional con rol de administrador recibió «Invitación no disponible», sin datos del equipo ni controles de respuesta. Se verificó que la visita mantuvo su versión 1, fecha, marca de modificación y único evento. En emuladores se denegó además responder con una identidad distinta, una custodia reemplazada o una invitación anterior.

**MAN-025 y MAN-026.** La respuesta del titular y la competencia por el último cupo se verificaron en emuladores. Una confirmación registra un evento, libera el cupo anterior al cambiar y conserva la reserva original ante un conflicto. A 320 px, un custodio sin áreas ni permisos volvió a la invitación después del acceso institucional. Se probaron cancelación, aceptación, reapertura en lectura, cambio de franja y consulta de la respuesta en la agenda por personal autorizado.

Hosting pasó de `ddfb5c1fd491c1e2` a `3b5a1e3eaaff5f40` con 33 archivos verificados contra la compilación de main. Quedaron activas `listmaintenancevisits-00003-pif` y `managemaintenanceschedule-00010-ted`. La revisión temporal de envío fue `managemaintenanceschedule-00009-fuy`. Ambas funciones mantuvieron el mínimo de instancias en cero y rechazaron solicitudes anónimas con HTTP 401 por URL directa y Hosting. Las otras 48 funciones conservaron sus revisiones.

Se retiraron los ocho documentos sintéticos y se comprobó su ausencia. La agenda volvió a simulación, sin indicador de lote, vínculo al secreto ni permiso directo temporal. La versión 1 del secreto sigue habilitada. Se conservaron los usuarios y horarios reales. Producción quedó intacta.

## Etapa 11. Cierre y hallazgos

- MAN-027: comprobar fecha, plantilla, actividades completas, motivo de No aplica, observaciones opcionales, cierre sin respuesta ni custodio, invalidación de invitación y nueva programación. <!-- trace:required -->
- MAN-028: comprobar varios hallazgos, nota obligatoria, resolución individual, filtros, lectura sin Registrar y conservación del área de realización tras trasladar el activo. <!-- trace:required -->
- MAN-029: probar cierres y soluciones concurrentes, reintentos, cupos, versiones, revocación, cancelación y recorrido a 320 px. <!-- trace:required -->

En staging usar solo una visita sintética, verificar los resultados y retirar sus documentos. Sin correos, cambios de usuarios, horarios o datos institucionales.

## Verificación de la etapa 11 en staging

El 15 de diciembre de 2026 se publicó `f24f3cc` en `inventario-stg` tras los PR [#129](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/129) y [#130](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/130). [Validación de main](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/49613433903).

**Controles.** Pasaron formato, lint, guardia visual, compilaciones, 76 pruebas unitarias de Functions, 8 de trazabilidad y permisos y 9 recorridos locales de Mantenimiento en Chromium. Tras un SIGTERM de un proceso de pruebas, las 207 pruebas Angular pasaron en serie. La auditoría local de runtime registró cinco moderadas y ninguna alta o crítica. El primer intento de CI de main falló en MOD-036 al limpiar una imagen de Modelo. Al repetir sobre el mismo commit pasaron las 85 integraciones y los 35 recorridos de navegador, además de las compilaciones y la auditoría de runtime.

**MAN-027 a MAN-029 en emuladores y Chromium.** Se verificó el cierre de equipos compartidos y asignados, con o sin hallazgos, la invalidación de una invitación sin respuesta y la posibilidad de programar otra visita. Se rechazaron fechas futuras, actividades pendientes, motivos vacíos, versiones obsoletas y permisos insuficientes. En dos cierres concurrentes se liberó un solo cupo. Dos soluciones simultáneas del mismo hallazgo dejaron un único evento. La nueva área no obtuvo acceso al registro cerrado. A 320 px se probaron cancelación, cierre, seguimiento, retiro de permisos y consulta en lectura.

**Prueba en staging.** La sesión administrativa abrió QA-MAN11, una computadora ficticia sin custodio. La visita indicaba una actividad pendiente de nueve y el cierre estaba bloqueado. Se guardó la novena y se confirmó el 15/12/2026 con observación y dos hallazgos. El equipo salió de Programadas. La solución exigió nota y el recuento pasó de dos a uno y luego a cero. La visita salió de Con hallazgos pendientes y quedó en Realizadas. La búsqueda «Todos resueltos» devolvió la fila. Al reabrir se conservaron las nueve actividades, la observación y ambas soluciones. Se confirmó versión de agenda 4, captura 2 y cuatro eventos (captura, cierre y dos soluciones), sin correo. Se retiraron los nueve documentos ficticios y se confirmó su ausencia.

Hosting pasó de `3b5a1e3eaaff5f40` a `7139bae6446860e7`. Se cotejaron 32 archivos con la compilación. Quedaron activas `listmaintenancevisits-00004-wih` y `managemaintenanceschedule-00011-vom`, con mínimo cero y HTTP 401 anónimo por URL directa y Hosting. Las otras 48 funciones conservaron sus revisiones. No se activó el correo ni se modificaron usuarios, horarios, datos reales o producción.

## Etapa 12. Aviso de conclusión

- MAN-030: comprobar custodio vigente sin áreas, cambio desde la programación, correo institucional, texto mínimo con y sin observaciones, exclusión de información interna y aislamiento del envío sintético. <!-- trace:required -->
- MAN-031: probar cierre único, competencia y repetición, solución posterior, ausencia de custodio, perfil inactivo o correo inválido, rechazo e incertidumbre sin revertir ni reenviar. Verificar evento y detalle sin datos adicionales de contacto. <!-- trace:required -->
- MAN-032: comprobar advertencia y resultado del aviso al cerrar y consultar en Realizadas a 320 px, revocación de acceso y compatibilidad con cierres anteriores. En staging comprobar un único aviso sintético, retirar el lote y verificar el retorno a simulación. <!-- trace:required -->

## Verificación de la etapa 12 en staging

El 15 de diciembre de 2026 se publicó `e46118f` en `inventario-stg` tras los PR [#132](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/132) y [#133](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/133). [Validación de main](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/49630928173).

**Controles.** Pasaron formato, lint, guardia visual, compilaciones, 78 pruebas unitarias de Functions y 8 de trazabilidad y permisos. En local se verificaron cinco casos en emuladores y nueve recorridos en Chromium, incluido el cierre a 320 px. El primer proceso local de Angular agotó el tiempo de arranque antes de ejecutar pruebas. Las 207 pasaron al repetir la ejecución de forma aislada. La auditoría de ejecución registró cinco moderadas y ninguna alta o crítica. GitHub Actions validó el commit integrado al primer intento, incluidas 86 pruebas en emuladores y 35 pruebas de navegador.

**MAN-030 a MAN-032.** Las pruebas comprobaron el destinatario tras un cambio de custodia, la ausencia de áreas, el formato con y sin observaciones, el rechazo de campos de correo inyectados y la exclusión de datos internos. Se cubrieron custodia devuelta o ausente, cuenta inactiva, dirección externa, cierre concurrente y repetido, solución posterior, lectura de cierres anteriores y retiro de permisos. Se simularon rechazo SMTP, respuesta incierta y fallo al guardar el resultado sin repetir el intento.

**Prueba en staging.** Se confirmó una sola vez el cierre de `QA-MAN12-GMAIL`, con un custodio ficticio activo sin áreas y una observación general. Gmail aceptó un único aviso para la casilla autorizada. La recepción en bandeja quedó sin verificar. En Realizadas se comprobó el estado al consultar y al resolver un hallazgo. Se verificaron dos eventos, un cierre y una solución. Solo el cierre registró aviso, con la misma hora que la visita. Se retiraron y comprobaron ausentes los nueve documentos sintéticos.

Hosting pasó de `7139bae6446860e7` a `b499696e09d7e942`. Se cotejaron 33 archivos con la compilación. La revisión de prueba `managemaintenanceschedule-00012-bec` de `manageMaintenanceSchedule` se sustituyó por `managemaintenanceschedule-00013-duc` con simulación, mínimo cero, sin vínculo con el secreto y sin acceso temporal de la cuenta de ejecución. Se comprobó HTTP 401 anónimo directo y por Hosting. Las otras 49 funciones conservaron sus revisiones. Sin cambios en datos reales ni producción.

## Etapa 13. Mis mantenimientos

- MAN-033: verificar sesión, perfil único, rol, Ver propios sin áreas, administración limitada a sí misma, rechazo de filtros de terceros y separación de la consulta general. <!-- trace:required -->
- MAN-034: probar entrega vigente, devolución, reasignación, visitas sin invitación, invitación ajena, vencida o respondida y apertura de la propia sin confirmar ni consumir cupos. <!-- trace:required -->
- MAN-035: comprobar identidad al cierre distinta de la cita, conservación tras devolución o reasignación, exclusión de homónimos y registros sin evidencia, proyección mínima y sin notas internas. <!-- trace:required -->
- MAN-036: verificar guard, menú, vistas, búsqueda, orden, paginación, vacío, reintento, revocación, respuestas tardías y navegación a 320 px. Comprobar en staging aislamiento de datos ficticios y simulación sin correo. <!-- trace:required -->

## Verificación de la etapa 13 en staging

El 15 de diciembre de 2026 se publicó `86e8fe8` en `inventario-stg` tras los PR [#135](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/135) y [#136](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/136). [Validación de main](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/49649515285).

**Controles.** Tras registrar la ruta personal en la revalidación del guard, pasaron formato, lint, guardia visual, compilaciones, 209 pruebas de Angular, 78 unitarias de Functions y 8 de trazabilidad y permisos. Se verificaron seis casos de agenda y custodia en emuladores y once recorridos de Mantenimiento en Chromium. La auditoría de ejecución registró cinco moderadas y ninguna alta o crítica. El primer intento de [CI del PR #135](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/49645354815) falló en la limpieza concurrente de imágenes de Modelos (MOD-036). Pasó al repetir sobre el mismo SHA sin cambios en Modelos. La CI del código integrado en main pasó al primer intento con 87 pruebas en emuladores y 36 de navegador.

**MAN-033 a MAN-036.** Una cuenta sin áreas con Ver propios pudo abrir la invitación sin contestarla y consultar sus observaciones. Se rechazaron filtros de terceros, perfiles inactivos o duplicados, roles discrepantes y la lectura personal con solo Ver generales. La entrega, la devolución y el cambio de custodio determinaron la cita visible. Se excluyeron las invitaciones de otra entrega y los cierres sin titular comprobable. El historial personal permaneció con el custodio al cierre tras una devolución y un cambio de área. Las pruebas incluyeron búsqueda sin acentos, once registros en dos páginas, reintento, respuestas tardías, retiro de permisos, protección de la ruta y uso a 320 px.

**Prueba en staging.** Se abrió la ruta personal desde el menú y por URL con la sesión administrativa. Se buscó `QA-MAN13-PERSONAL`, asignada a un perfil ficticio distinto sin áreas. La cita y luego su cierre aparecieron en la consulta general. La misma búsqueda personal no devolvió coincidencias en Programadas ni en Realizadas. Se comprobaron el titular y la entrega persistidos, un único evento de cierre y el aviso simulado. Se retiraron los ocho documentos de prueba y se comprobó su ausencia. El acceso positivo del custodio sin áreas y su invitación se probaron en emuladores con Chromium. No se usó una segunda identidad institucional en staging.

Hosting pasó de `b499696e09d7e942` a `724603e84364e940`. Se cotejaron 36 archivos con la compilación. Quedaron activas `listmaintenancevisits-00005-pej` y `managemaintenanceschedule-00014-qus` con mínimo cero. Ambas devolvieron HTTP 401 sin sesión por URL directa y Hosting. Las otras 48 funciones conservaron sus revisiones. El correo siguió en simulación sin secreto vinculado. Sin cambios de reglas, índices, dependencias, datos reales ni producción.

## Etapa 14. Historial en Activos

- MAN-037: comprobar sesión, permisos combinados, administración, cobertura actual y de cada cierre, traslados, revocación y rechazo de filtros ajenos. <!-- trace:required -->
- MAN-038: verificar referencia de visita vigente, cambio de categoría, archivo, proyección mínima, orden y páginas sin filtrar totales de otras áreas. <!-- trace:required -->
- MAN-039: validar programación, respuesta del custodio, actividades, cierre, Mis mantenimientos, resolución de hallazgos y nueva visita sin duplicados. Comprobar que consultar no escribe ni notifica. <!-- trace:required -->
- MAN-040: probar la ficha con y sin permisos, apertura a demanda, vacío, paginación, error y reintento, cambio de contexto, respuesta tardía, revocación y 320 px. Comprobar el historial en staging con datos sintéticos y correo simulado. <!-- trace:required -->

## Verificación de la etapa 14 en staging

El 16 de diciembre de 2026 se publicó `5d6f488` en `inventario-stg`. La rama `feat/historial-mantenimiento-activos` partió de `834105e`. El [PR #138](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/138) integró `df8bb2c` en [desarrollo](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/49822631336) como `c7e95c2`. El [PR #139](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/139) lo llevó a [main](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/49825568582).

**MAN-037 y MAN-038.** En emuladores se rechazaron accesos anónimos, perfiles inactivos, permisos incompletos, vistas equivocadas y parámetros de terceros. El traslado exigió cobertura actual y mantuvo el área de cada cierre. De doce cierres, once autorizados se distribuyeron en páginas de diez y uno. El cierre ajeno más reciente quedó fuera del total y de ambas páginas. Se conservaron los cierres al cambiar de categoría y archivar. Se excluyeron las citas sin vínculo vigente y de equipos no elegibles.

**MAN-039.** El ciclo de emuladores partió de una ficha sin historial. El custodio sin áreas cambió la cita desde la invitación en Mis mantenimientos. Se validaron el PDF, las nueve actividades, el cierre repetido sin duplicación, la vista personal, el resumen del hallazgo, su solución, la devolución y una nueva visita sin perder el cierre. Las lecturas conservaron la versión del documento y el recuento de eventos.

**MAN-040.** Angular verificó carga a demanda, reintento de la página fallida y descarte de respuestas ante cambios de ficha, cobertura, titular, sesión o permisos. Chromium comprobó teclado, vacío, paginación, ficha histórica y revocación. La primera lectura de ancho coincidió con la transición del menú. Se ajustó el espacio móvil y se confirmó que documento y tabla caben a 320 px.

**Prueba en staging.** Con sesión administrativa se programó una visita para el 16 de diciembre sin franja. Al abrir la placa ficticia `QA-MAN14-HISTORIAL`, la ficha mostró la cita y ningún cierre. Se generó la vista previa del PDF con plantilla versión 1, se guardaron las nueve actividades y se cerró con una observación y un hallazgo. Durante la recarga del listado dos intentos de navegación agotaron la espera. La ruta directa mostró «1 de 1 pendiente». Tras resolver el hallazgo se volvió a entrar desde el resultado de búsqueda y apareció «Todos resueltos» en un único cierre con fecha real, técnico, área y observación general. La ficha omitió la nota por actividad, el contenido del hallazgo y la solución. La lista personal del administrador excluyó el cierre de otro custodio.

Se verificaron cuatro eventos, una sola visita realizada, cero pendientes, la entrega y ambos avisos simulados. Se retiraron los once documentos sintéticos y se comprobó su ausencia. El cambio de horario por el titular sin áreas y las restricciones territoriales de usuarios ordinarios se probaron en emuladores. No hubo correos reales ni impresión física.

**Controles.** Pasaron formato, lint, guardia visual, compilaciones y la CI de main al primer intento con 211 pruebas de Angular, 78 unitarias de Functions, 89 de emuladores, 37 de Chromium y 8 de trazabilidad y permisos. En la laptop se ajustó el arranque de Vitest y Functions, se dio margen a las dos nuevas pruebas de integración tras agotar cinco segundos en frío y se repitió Angular con un trabajador tras una interrupción. El [primer intento del PR #139](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/49822671688/attempts/1) falló en MOD-036, limpieza concurrente de imágenes de Modelos. La [repetición](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/49822671688/attempts/2) pasó sin cambios de código. La instalación completa en CI informó 29 vulnerabilidades moderadas y tres altas. La auditoría de ejecución indicó seis moderadas y ninguna alta o crítica. El incremento no modifica dependencias.

**Publicación.** Hosting pasó de `724603e84364e940` a `789f658bb520deec`. Se cotejaron 37 archivos con la compilación. Solo cambió `listMaintenanceVisits` a `listmaintenancevisits-00006-goz`, activa con mínimo cero y HTTP 401 sin sesión tanto directamente como por Hosting. Las otras 49 funciones conservaron sus revisiones, incluida la de agenda en simulación sin secreto de correo. Sin cambios en reglas, índices, datos reales ni producción.

## Integración de los avisos de invitación y respuesta

- MAN-041: verificar el título, la cita y el único acceso seguro a Inventario en las versiones de texto y HTML. Exigir sesión y confirmación. Comprobar que el aviso a Sistemas omite datos privados y no incluye el enlace del custodio. <!-- trace:required -->
- MAN-042: verificar destinatario de la invitación vigente tras reprogramación por otra persona, sesión del custodio sin áreas, actualización de agenda, aceptación, horario anterior y nuevo al cambiar, concurrencia, idempotencia, perfiles ausentes o revocados, cobertura actual y tratamiento de fallos sin segundo intento. Comprobar el aislamiento de la prueba y del canal institucional frente a emuladores, cierres y otros proyectos. <!-- trace:required -->

Validación local de MAN-041 y MAN-042. Las 80 pruebas unitarias de Functions y las 9 integraciones de Mantenimiento seleccionadas en Emulator Suite pasaron. Se comprobaron un custodio sin áreas, dos programadores, el cambio del responsable de la agenda, la pérdida de cobertura, la carrera por el último cupo, la doble aceptación y el rechazo de destinatarios inyectados. Se verificaron el contenido y los destinatarios del correo con SMTP simulado. La prueba local de construcción MIME superó los cinco segundos en frío. Se amplió únicamente su espera a veinte segundos y la suite completa de Functions pasó en la repetición.

## Verificación de invitaciones y respuestas en staging

El 16 de diciembre de 2026 se integró la rama `feat/avisos-respuesta-mantenimiento` mediante los PR [#141](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/141) y [#142](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/142). El [control de main sobre `ce3776d`](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/49867255258) pasó al primer intento con 211 pruebas de Angular, 80 de Functions, 90 de emuladores, 37 de Chromium y 8 de trazabilidad. También pasaron lint, formato, compilación y la auditoría de runtime con seis moderadas y ninguna alta o crítica. El conjunto con desarrollo reportó tres altas. No se cambiaron dependencias.

**Prueba controlada.** La revisión `managemaintenanceschedule-00015-hiv` limitó Gmail al lote ficticio `QA-MAN-RESPUESTA` y a la casilla autorizada. Una misma sesión administrativa actuó como programador y custodio de prueba. Se reservó un cupo para el martes 12 de enero de 2027 de 08:00 a 18:00 en Cancún. Desde Mis mantenimientos se abrió «Revisar y responder» en la misma ruta que ofrece el correo. Consultar el horario del día 13 y cancelar conservó la fecha. Se confirmó la aceptación del día 12, se recargó la invitación sin opción de volver a responder y Ver mantenimientos generales mostró «Aceptada». La visita siguió programada con versión 2 y un solo cupo.

Solo se registraron los eventos de programación y aceptación. Gmail aceptó un mensaje por evento a `inventario@tecplayacar.edu.mx` a las 13:20 y 13:21 en hora de Cancún. El usuario confirmó en la bandeja de prueba que recibió «Invitación de mantenimiento» y «Mantenimiento aceptado» una sola vez cada uno y con los datos correctos. La prueba del cambio confirmado entre dos horarios y la de perfiles distintos se realizaron con emuladores y transporte simulado. Se retiraron y verificaron los nueve documentos de prueba, incluida la reserva. El enlace de la visita retirada dejó de estar disponible.

**Configuración final.** Solo se desplegó `manageMaintenanceSchedule` en `inventario-stg`. La revisión `managemaintenanceschedule-00016-sul` quedó activa con mínimo cero, canal institucional para invitaciones y respuestas, secreto vinculado y sin el indicador de prueba. Los cierres siguen en simulación. La respuesta sin sesión devolvió HTTP 401 directamente y por Hosting. Las otras 49 Functions y Hosting `789f658bb520deec` conservaron sus revisiones. Sin cambios en perfiles, horarios, reglas, datos reales ni producción.

## Cierre sin anomalías y correos institucionales

- MAN-043: validar declaración y fecha obligatorias, cancelación, vuelta al registro detallado, ausencia de confirmación masiva tras cualquier avance y detalle cerrado en móvil. <!-- trace:required -->
- MAN-044: verificar autorización, plantilla de la visita, confirmación en una transacción, rechazo de hallazgos, fecha futura, captura previa, pérdida de área, conflicto de versiones, carreras y repetición exacta. <!-- trace:required -->
- MAN-045: comprobar las cinco variantes HTML y texto, escape de entradas, acceso seguro exclusivo de la invitación, privacidad, envío de conclusión y aislamiento de la prueba. En staging comprobar una invitación, una aceptación y una conclusión ficticias solo a la casilla autorizada y retirar el lote. <!-- trace:required -->

## Verificación del cierre sin anomalías y correos HTML en staging

El 16 de diciembre de 2026 se verificaron MAN-043 a MAN-045. La rama `feat/cierre-sin-anomalias-correos-html` (`2631218`) pasó por [#144](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/144) a desarrollo (`ce4ad69`) y [#145](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/145) a main (`9bff6d5`). [GitHub Actions sobre main](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/49903317490) pasó al primer intento con 212 pruebas Angular, 82 unitarias de Functions, 91 de emuladores, 38 de Chromium y 8 de trazabilidad. En el PR inicial, una prueba de Responsivas pasó al reintentar.

**Comprobación local.** Pasaron formato, lint, ambas compilaciones, trazabilidad, las unitarias de Functions, diez casos de emuladores, cuatro recorridos en Chromium a 320 px y los dos casos de la fachada de cierre. El primer arranque local de Angular agotó el plazo antes de ejecutar pruebas. La repetición aislada pasó sin modificar los límites. Se probaron los conflictos con una captura concurrente, permisos por área, reintentos, rechazo de avances previos y el uso de la plantilla propia de la visita. Se revisaron los cinco diseños HTML a 320 y 680 px, también con una observación de mil caracteres. La reprogramación y el cambio de horario se probaron sin correo real.

**Prueba de la visita.** En `inventario-stg`, una sesión administrativa actuó como programador, custodio de prueba y técnico de la computadora ficticia `QA-MAN-HTML`. Se reservó un cupo del viernes 18 de diciembre de 08:00 a 18:00 en Cancún. Se accedió desde «Mis mantenimientos» a la misma ruta de la invitación y se confirmó la aceptación. La agenda general mostró «Aceptada». Con nueve pendientes, se abrió «Registrar actividades» y se canceló sin guardar. Al volver, «Confirmar mantenimiento» permaneció inactivo hasta marcar la declaración. Se confirmó con fecha real del 16 de diciembre y la observación «Prueba de cierre sin anomalías. Equipo listo para su uso.».

En «Realizadas» se comprobaron la observación, la fecha real, las nueve actividades realizadas y cero hallazgos. En Firestore quedó una sola visita en versión 3 con tres eventos, confirmación sin anomalías y cupo liberado. Gmail aceptó una invitación, una aceptación y una conclusión únicamente a `inventario@tecplayacar.edu.mx`, a las 16:18:16, 16:18:48 y 16:19:33 de Cancún. El usuario confirmó en la bandeja que los tres mensajes llegaron una sola vez, con el diseño HTML correcto y con la observación general esperada en el aviso de conclusión.

**Publicación.** Hosting pasó de `789f658bb520deec` a `e81df26652f5e471`. Los 37 archivos comprobados de HTML, JavaScript y CSS coincidieron byte por byte con la compilación. La revisión de prueba `managemaintenanceschedule-00017-jim` acotó los envíos ficticios a la casilla autorizada. Se retiraron los nueve documentos temporales y se comprobó la ausencia de reservas del lote. La revisión definitiva `managemaintenanceschedule-00018-xab` de `manageMaintenanceSchedule` quedó sin el indicador temporal, con los avisos institucionales activos, incluido el de conclusión, y mínimo cero. El cierre sin sesión devolvió HTTP 401 directamente y por Hosting. Las otras 49 Functions conservaron sus revisiones. Se mantuvieron intactos los perfiles, horarios, reglas, datos reales y producción.

**Auditoría.** Las dependencias de ejecución reportaron seis alertas moderadas y ninguna alta o crítica. La auditoría completa reportó 28 moderadas, tres altas (`minimatch`, `tar`, `ws`) y dos críticas (`vite` y `@angular/build` por dependencia). Se deja su revisión para un cambio separado. Los manifiestos y el archivo de bloqueo se conservaron sin cambios respecto a `4a3f049`.

## Acceso a Programar mantenimiento

- MAN-046: comprobar el enlace principal desde Ver mantenimientos generales por teclado a 320 px, el menú, los títulos de página y pestaña y los diálogos. Verificar acceso administrativo y con Programar sin permiso de Activos, ausencia con solo lectura o registro, revocación en sesión y bloqueo de la ruta. Abrir desde la lista sin arrastrar filtros ni crear visitas. Conservar la placa al entrar desde Activos. <!-- trace:required -->

**Verificación local del 17 de diciembre de 2026.** Pasaron 21 pruebas de Angular, ocho de trazabilidad, lint, normalización visual y compilación de staging. Los cinco recorridos de Chromium con emuladores comprobaron la pantalla vacía, el acceso con Enter y el ancho de 320 px, el menú, los diálogos, la consulta por área, la revocación sin cerrar sesión y el enlace de Activos con la placa. El primer inicio del servidor de Playwright y el arranque simultáneo de los procesos de Vitest agotaron el tiempo de espera antes de ejecutar casos. Las repeticiones con caché de compilación y los cuatro grupos de Angular por separado pasaron sin ampliar límites.

**Integración.** La rama `feat/acceso-programar-mantenimiento` (`b721f36`) pasó por [#158](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/158) a desarrollo (`a289809`) y [#159](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/159) a main (`fd67fd6`). La [ejecución de desarrollo](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/50174677922) pasó al repetir el mismo commit después de un fallo de limpieza de imágenes de Modelos en MOD-036. [Actions de main](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/50176994741) aprobó 440 pruebas. Pasaron 214 de Angular, 86 de Functions, 92 con emuladores, ocho de trazabilidad y 40 de navegador. En Chromium, 39 pasaron directamente y la prueba de emisión y descarga de Responsivas pasó al reintentar. La auditoría de ejecución reportó seis avisos moderados y ninguno alto o crítico. La instalación completa reportó 26 moderados, tres altos y dos críticos. Las dependencias permanecen sin cambios.

**Staging del 17 de diciembre de 2026.** Solo se publicó Hosting de `inventario-stg`, de `23e10ceb20cd0d59` a `aea370c7755f95f8`. El índice, los scripts y las hojas de estilo coincidieron con los 37 archivos cotejados de la compilación. Las 50 funciones conservaron su revisión y configuración de instancias. La agenda sigue en `managemaintenanceschedule-00018-xab` con mínimo cero.

**Verificación visual.** En la sesión administrativa a 1280 px se comprobó «Programar mantenimiento» en el menú y a la derecha del encabezado de Ver mantenimientos generales. A 320 px el botón se situó bajo el título y mantuvo más de 44 px de alto. La página y el destino no presentaron desplazamiento horizontal. El clic en escritorio y Enter en móvil abrieron `/mantenimiento/programar` con el nuevo título de página y pestaña, la búsqueda vacía, cero equipos seleccionados y sin diálogo abierto. Volver restituyó la consulta general. No se crearon ni modificaron visitas, no se reservaron cupos ni se enviaron correos en staging. Las pruebas de permisos y de escritura se realizaron en emuladores.

## Detalle del mantenimiento

- MAN-051: comprobar desde Realizadas y Con hallazgos pendientes el resumen de cierre, fechas, custodio, observaciones, correo, actividades plegadas y motivos de No aplica. Verificar estados vacíos, hallazgos mixtos, resolución individual, cancelación, permiso de consulta, revocación y ausencia de escrituras al consultar. Revisar teclado, textos largos y ancho en escritorio y a 320 px. <!-- trace:required -->

**Validación local.** Pasaron 14 pruebas de Angular sobre consulta y cierre, ocho de trazabilidad y tres recorridos de Chromium con emuladores. Se comprobó la lectura por el área de realización después de trasladar el equipo, la ausencia de acciones de resolución con solo Ver, el foco de la nota, la cancelación sin eventos, la solución individual y el retiro del diálogo por revocación. Se verificaron textos largos, el motivo de No aplica, Enter, Espacio, Escape y retorno del foco. Hubo revisión visual en escritorio y a 320 px.

En el primer arranque el servidor de pruebas agotó el tiempo antes de ejecutar casos. Al repetir apareció una discrepancia de singular y plural en el resumen mixto. Se separaron los conteos de pendientes y resueltos en el detalle. La repetición final pasó sin ampliar límites.

**Integración del 18 de diciembre de 2026.** El [PR #173](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/173) integró `678c629` en [desarrollo, `942369e`](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/50387301753). La [primera ejecución del PR](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/50385057908) falló en MOD-036, sobre concurrencia de imágenes de Modelos. El reintento pasó sobre el mismo código. El [PR #174](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/174) llevó el cambio a [main, `dad6911`](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/50388943955). Pasaron 462 pruebas (234 Angular, 87 Functions, 92 de emuladores, 8 de trazabilidad y 41 Chromium). Una prueba de Responsivas pasó al reintentar la espera de «Cerrada sin emisión». Pasaron formato, lint, control visual y compilación de staging. Sin cambios de dependencias. La auditoría de ejecución mantuvo seis avisos moderados y ninguno alto o crítico.

**Publicación y revisión visual.** Se publicó solo Hosting en `inventario-stg`, versión `6ea7f68e3ae1fca3`. Los 37 archivos HTML, JS y CSS coincidieron con la compilación de `dad6911`. Las 50 funciones conservaron sus revisiones y Mantenimiento mantuvo el mínimo de instancias en cero. En Brave de escritorio se consultaron dos cierres sintéticos con la versión 2 de la plantilla de nueve actividades.

- En Realizadas, QA-DETALLE9-A mostró las fechas de cita y realización por separado, «Sin custodio», «Sin observaciones», «Sin hallazgos» y nueve actividades realizadas. Escape cerró el detalle.
- En Con hallazgos pendientes solo quedó QA-DETALLE9-B de la muestra. Se verificaron «1 pendiente · 1 resuelto», la acción de resolver el pendiente y la solución con autor y fecha del resuelto. Al desplegar las ocho realizadas y una no aplicable se leyeron una nota y el motivo de No aplica. El aviso de conclusión quedó separado al pie.

Ambos registros conservaron su versión y se retiraron sin eventos asociados ni envíos de correo. Se confirmó su ausencia y que la plantilla se mantuvo intacta durante la prueba. La resolución con escritura y la revisión a 320 px se hicieron en emuladores.

## Aviso de mantenimiento realizado

- MAN-050: verificar que únicamente un cierre confirmado muestre el aviso verde con icono, placa, fecha realizada, indicación de Realizadas y estado del correo independiente. Cubrir cierre rápido y detallado, cancelación, errores, revocación, respuesta tardía y retirada del aviso. Comprobar anuncio accesible, visibilidad y ancho en escritorio y a 320 px. Verificar en staging con visitas sintéticas sin custodio y retirar la muestra. <!-- trace:required -->

**Validación local.** Se aprobaron las 12 pruebas de la fachada de cierre, ocho de trazabilidad y dos recorridos en Chromium con emuladores. Se comprobaron los nueve estados de correo y la ausencia del dato, el descarte de respuestas tardías, los conflictos y la revocación. A 320 px ambos cierres mostraron la placa y la fecha realizada en el aviso de éxito, separado del resultado «Sin custodio. No se envió correo». La notificación quedó visible sin desplazamiento horizontal y se retiró al cambiar de vista. Pasaron lint, la guardia visual y la compilación de staging.

**Integración del 18 de diciembre de 2026.** La rama `feat/mantenimiento-aviso-de-cierre` (`4c817a1`) pasó por [#170](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/170) a [desarrollo, `7e4d45d`](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/50363091388) y por [#171](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/171) a [main, `a0cc234`](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/50365247642). Las 461 pruebas de main pasaron al primer intento, con 234 de Angular, 87 de Functions, 92 en emuladores, ocho de trazabilidad y 40 de Chromium. La auditoría de ejecución mantuvo seis avisos moderados. La instalación completa registró 26 moderados, tres altos y dos críticos. Las dependencias se conservaron.

**Revisión visual en inventario-stg.** En Brave de escritorio se cerró `QA-CIERRE8-A` por confirmación sin anomalías y `QA-CIERRE8-B` con las nueve actividades ya registradas. En ambos casos se vio el icono y «Mantenimiento realizado correctamente» en verde, con la placa, la fecha realizada del 18/12/2026 y la indicación de consultar «Realizadas». La cita era del 17/12/2026. El resultado del correo quedó debajo, fuera del recuadro. La primera confirmación se retiró al abrir la segunda visita. La segunda se mantuvo tras actualizar la lista vacía y desapareció al cambiar a Realizadas, donde aparecieron ambos registros. La revisión a 320 px se hizo en Chromium con emuladores.

**Despliegue y retirada de la muestra.** Se publicó exclusivamente Hosting, de `aeec19857ce35b77` a `4bda50a47b30786f`. Los 37 archivos HTML, JavaScript y CSS coincidieron byte a byte con la compilación. Se conservaron las 50 revisiones de Functions y la agenda mantuvo el mínimo de instancias en cero. Se comprobó un solo evento de cierre por visita y el resultado `sin_custodio` en cada cierre y evento. Se verificó la retirada de los siete documentos de prueba y los dos eventos. La plantilla y su versión siguieron intactas. No se utilizaron cupos, correos ni equipos reales.

## Confirmación de mantenimiento

- MAN-049: comprobar a 1280 y 320 px la identificación de la visita, fecha real, observaciones y privacidad. Verificar lista desplegable, declaración explícita, cancelación sin escritura, captura pendiente sin cierre rápido y cierre detallado con hallazgos. Revisar foco, ancho, validación, guardado único y revocación. Confirmar cierres solo en emuladores. <!-- trace:required -->

**Validación local.** Pasaron lint, compilación de staging, ocho pruebas de trazabilidad, dos de la fachada de cierre y dos recorridos Chromium con emuladores. Se comprobó la lista desplegable con teclado, la devolución del foco al cancelar y el bloqueo de la confirmación sin declaración expresa. A 320 px se probó el paso al registro manual, la protección de avances previos, ambos cierres y el seguimiento de hallazgos con revocación de permisos.

**Integración del 18 de diciembre de 2026.** `feat/mantenimiento-confirmacion-compacta` (`c7c3e37`) pasó por [#167](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/167) a [desarrollo, `55e7f28`](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/50351942945) y por [#168](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/168) a [main, `57134bf`](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/50353757945). Actions terminó en verde con 451 casos aprobados, incluidos 224 de Angular, 87 de Functions, 92 de emuladores, ocho de trazabilidad y 40 de Chromium. En Chromium, 39 pasaron directamente y uno de Responsivas necesitó un reintento automático al esperar «Cerrada sin emisión». La auditoría de ejecución registró seis avisos moderados. La instalación completa mantuvo 26 moderados, tres altos y dos críticos. Se conservaron las dependencias.

**Revisión visual en inventario-stg.** Se publicó únicamente Hosting, de `ccce4b76145944ac` a `aeec19857ce35b77`. Los 37 archivos HTML, JS y CSS coincidieron byte a byte con la compilación. Se conservaron las 50 revisiones de Functions y la agenda mantuvo el mínimo de instancias en cero. En Ver mantenimientos generales se revisaron tres visitas ficticias a 1280 y 320 px. El diálogo ocupó 672 y 288 px respectivamente, sin desbordamiento horizontal y con desplazamiento vertical en móvil.

| Visita            | Comprobación                                                                                                                                  |
| ----------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| Sin avances       | Enter desplegó las nueve actividades. Marcar la declaración habilitó «Confirmar mantenimiento». Cancelar devolvió el foco al botón de origen. |
| Con avances       | «Actividades pendientes: 2 de 9» ofreció continuar por «Registrar actividades» y protegió el avance frente al cierre rápido.                  |
| Registro completo | Se distinguieron observaciones y hallazgos internos. Agregar un hallazgo vacío deshabilitó «Confirmar cierre».                                |

Se cancelaron los tres recorridos. Se verificó que los nueve documentos temporales conservaran su versión antes de retirarlos y se comprobó su ausencia posterior. La plantilla y su versión 1 permanecieron intactas. No se consumieron cupos ni se enviaron correos. Los cierres efectivos se probaron en emuladores.

## Hoja de campo con dos logotipos

- MAN-048: comparar muestra y PDF con Placa.pdf. Verificar carga, sustitución, retirada y posición independiente de logotipos sin nombres impresos ni editables, versiones anteriores sin migrar, título en propiedades, datos de la visita, orden de actividades, observaciones en blanco y firmas. Revisar una y varias hojas, 320 px, autorización y ausencia de cambios en la visita al imprimir. <!-- trace:required -->

**Verificación local del 18 de diciembre de 2026.** Pasaron cinco pruebas del PDF, dos de Angular, una de integración con emuladores, dos recorridos de Chromium y ocho controles de trazabilidad. Se verificaron lint, guardia visual y compilaciones de Functions y Angular para staging. Antes de la ejecución se corrigieron la alineación tipada de PDFKit, la lectura UTF-16BE del título en la prueba y la invocación local de los ejecutables de emulación y navegador.

Se comparó la hoja carta renderizada con el boceto usando sus imágenes solo en una muestra local. Caben nueve actividades y dos firmas. Con 30 actividades largas se revisó la paginación de cinco hojas. Se probaron ambos logos, cada uno por separado, ninguno, la sustitución, retirada y la recuperación desde borrador a 320 px. La plantilla anterior se leyó sin reescribirla y la generación conservó la visita. Chromium comprobó la descarga del mismo archivo de la vista previa, la impresión y la retirada al perder acceso.

**Integración y despliegue del 18 de diciembre de 2026.** `feat/mantenimiento-formato-dos-logos` (`1687c1d`) pasó por [#164](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/164) a [desarrollo, `b896b37`](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/50334235727) y por [#165](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/165) a [main, `0177946`](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/50335715864). Pasaron en el primer intento las 451 pruebas de main, incluidas 224 de Angular, 87 de Functions, 92 de emuladores, ocho de trazabilidad y 40 de Chromium. La auditoría de ejecución mantuvo seis avisos moderados. La instalación completa informó 26 moderados, tres altos y dos críticos. No hubo cambios de dependencias.

En `inventario-stg` se cotejaron 37 archivos de Hosting `ccce4b76145944ac`. Las revisiones `managemaintenancesettings-00002-jil` y `managemaintenanceschedule-00021-rim` quedaron activas con mínimo cero. Ambas rechazaron la consulta anónima con HTTP 401, también la agenda por Hosting. Se conservaron las otras 48 revisiones, el envío institucional y los permisos del secreto.

**Revisión visual.** Antes del despliegue la muestra de la versión 1 imprimía nombres y título junto al logo institucional. Después, se probó también el logo derecho en la vista previa, con ambos visibles en sus extremos a 1280 y 320 px y sin desbordamiento horizontal. Se descartó la edición. La visita ficticia `QA-PDF-MAN06` generó su PDF desde Ver mantenimientos generales con la versión 1. El visor incrustado del navegador de prueba quedó en blanco. Se descargó el archivo de 47 709 bytes y se revisó renderizado en una página carta. Se verificaron el logo institucional único de esa versión, las nueve actividades, área, fecha realizada y observaciones en blanco, y los rótulos guardados «Firma del responsable» y «Firma del administrativo». La inicial usa «Firma del custodio» para la segunda firma. No se imprimió en papel. Se retiraron los cinco documentos temporales tras verificar sus versiones y se comprobó que la configuración y su publicación permanecieran intactas. No se utilizaron cupos ni se enviaron correos.

## Notificación de invitación enviada

- MAN-047: verificar «Invitación enviada» únicamente con aceptación del servicio, incluida la reprogramación. Comprobar fecha y franja, placa y recuentos en lotes completos, mixtos y con conflictos. Descartar el éxito ante simulación, falta de custodio o dirección, desactivación, procesamiento, fallo, incertidumbre y ausencia de registro. Verificar el anuncio accesible y la visibilidad a 320 px, el retiro de resultados al revocar el permiso y la ausencia de envíos adicionales. <!-- trace:required -->

**Verificación local del 18 de diciembre de 2026.** Pasaron 12 pruebas de Angular sobre la agenda, cinco recorridos de Chromium con emuladores, ocho controles de trazabilidad, lint, guardia visual y compilación de staging. Se contrastaron los resultados del servicio de correo con el total de visitas guardadas y los conflictos por placa. El recorrido a 320 px comprobó que al reprogramar se reemplaza el aviso anterior y que la simulación y la falta de custodio no muestran éxito de envío. Se mantuvo la retirada al revocar permisos. El primer arranque de Vitest y del servidor de Playwright agotó el tiempo antes de ejecutar casos. Las repeticiones pasaron sin ampliar límites.

**Integración.** La rama `feat/aviso-invitacion-enviada` (`e9b4b8f`) pasó por [#161](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/161) a [desarrollo, `0f05bc6`](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/50313400648) y por [#162](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/162) a [main, `1096ed2`](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/50314863601). En main se aprobaron 450 pruebas en el primer intento, con 224 de Angular, 86 de Functions, 92 en emuladores, ocho de trazabilidad y 40 de navegador. La auditoría de ejecución reportó seis avisos moderados y ninguno alto o crítico. La instalación completa registró 26 moderados, tres altos y dos críticos. Se conservaron los manifiestos y el archivo de bloqueo.

**Staging y revisión visual del 18 de diciembre de 2026.** En `inventario-stg` se programó una sola vez la computadora ficticia `QA-MAN-AVISO-05` para el 15/01/2027 de 08:00 a 18:00, hora de Cancún. Al cerrarse el diálogo se vio el aviso verde con el icono de confirmación, «Invitación enviada», fecha, franja, placa y «Mantenimiento programado». Se comprobó el mismo resultado a 1280 y 320 px, visible sin desplazamiento horizontal y con anuncio de estado. La agenda registró una visita, un cupo, un evento de programación y un envío aceptado por Gmail, dirigido exclusivamente a `inventario@tecplayacar.edu.mx`. La invitación quedó sin responder.

**Despliegue y retirada.** Hosting pasó de `aea370c7755f95f8` a `3b7a8fe4debeeff3` y coincidieron los 37 archivos cotejados de HTML, JavaScript y CSS. La revisión temporal `managemaintenanceschedule-00019-riv` empleó la opción de muestra existente. Se retiraron ocho documentos con comprobación de versiones, incluida la reserva exclusiva de la prueba. Se verificó que no quedaran documentos ni cupos del lote. La revisión definitiva `managemaintenanceschedule-00020-mir` quedó sin la excepción, con correo institucional y de conclusión activos, y mínimo de instancias cero. La consulta sin sesión devolvió HTTP 401 directamente y por Hosting. Se conservaron las otras 49 revisiones, la política de acceso al secreto, los horarios y los perfiles.

## Etapa 3.5 · AUD-FUN-001 y AUD-DAT-002

`users-emulator.spec.ts` AUD-FUN-001 y MAN-027 contrastan reserva, reintentos, actividad concurrente, cancelación y acceso histórico. `general.facade.spec.ts` verifica motivo, doble clic y cambio de cobertura.

## Etapa 3.7 · Rendimiento y costos

Comprobar elegibilidad, cambios de área y permiso, fechas y reservas con las regresiones de agenda.

[Expediente de 3.7](../auditorias/etapa-3-7-rendimiento-costos.md).

## CAL-012 · Regresión

Contrastar plantilla, programación, cierre y consultas con MAN-039, MAN-046 y MAN-051. [Registro común de mediciones y pruebas pendientes](../auditorias/etapa-3-8-accesibilidad-documentacion.md).
