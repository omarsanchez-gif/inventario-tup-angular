# Activos individuales · pruebas propuestas

MOD-073 · El [cotejo posterior](../migracion/etapa-4-8-revision.md) verificó las 27 unidades en staging. La matriz privada automatizada recorrió 336 páginas y probó placas al inicio, centro y final, serie, filtros, casos con y sin imagen y recarga. La inspección en escritorio y móvil se hizo por muestreo. En la aplicación ordinaria se comprobó que las placas en revisión quedaban fuera de la búsqueda y que los seis filtros devolvían exclusivamente resultados preexistentes. Los escenarios con perfiles de área distintos se acreditaron en emulador.

MOD-073 · RESP-010 y RESP-011 deben esperar la ficha y comprobar el valor asociado al término Responsiva. La opción Pendiente de Estado y una celda de la lista no son evidencia de la ficha. Tras revocar el permiso comprobar que desaparecen término y valor. La repetición integral en serie acreditó 119 de 119 en emuladores, sin ampliar límites.

MOD-073 · Nueve pruebas con node --test scripts/migracion/pruebas-activos-local.mjs. Ensayo independiente sobre emulador aislado. Restauración de 160 documentos, 27 marcas nuevas y dos intactas, concurrencia, interrupción previa, reanudación por contenido, 27 unidades conciliadas, acceso anónimo denegado y reversión con huella de partida. Validar que una reserva de revisión impide altas aun después del cotejo. Verificar totales y cobertura sin publicar las fichas.

MOD-072 · Laboratorio local del 2 de enero de 2027. Pasaron las 246 pruebas Angular, 116 unitarias de Functions, 7 del adaptador, 8 de trazabilidad y 15 recorridos dirigidos de Chromium. Las 119 de integración tienen evidencia de éxito consolidada. Tras corregir el cursor anterior, la ejecución conjunta acreditó 108 y se cubrieron los 11 restantes al separar las bases de prueba de Modelos y Usuarios. Ejecutar los archivos de integración en serie con un solo trabajador para que un reinicio del emulador no borre datos de otra prueba. Capturas privadas a 1440, 390 y 320 px. Sin verificación visual remota.

MOD-072 · Verificar alcance antes de contar, selección múltiple, serie y número con ceros, nombre de fabricante y categoría, asignaciones, denegación, revocación, páginas tardías y cursores no reutilizables entre filtros. Probar móvil, teclado y respuestas sustituidas. Referencias ejecutables en `functions/src/inventory-filters.spec.ts`, `functions/src/users-emulator.spec.ts`, `inventory.facade.spec.ts` y `e2e/inventory.spec.ts` (MOD-072). Inspeccionar también las referencias de modelo tras renombrar el fabricante y las opciones de un área sin cobertura. Validar el ensayo privado y la compatibilidad en lectura.

MOD-071 · Comprobar el balance por ID, reservas entre vistas, reintentos y recuperación, aislamiento territorial y del expediente, búsqueda global y proyección de costos del [laboratorio de 4.8](../migracion/etapa-4-8-activos-local.md).

Resultado del 2 de enero de 2027. Pasaron seis pruebas del adaptador y 28 de Functions sobre consulta, caché, serie, imágenes y custodia. El emulador comprobó dos escritores, corte y reanudación, repetición sin altas, retorno con protección de cambios y denegación de acceso directo. El laboratorio de escala alcanzó 30.000 filas sintéticas. El cotejo privado del corte y la interfaz sin conexión constan en el expediente externo. Sin verificación operativa remota.

MOD-069 · Alta y edición. Probar coincidencias tardías, selección preservada fuera del filtro, ausencia de coincidencias, exclusión de inactivos y de notas, separación de contextos y alcance territorial del listado. [Resultados compartidos](../modulo-modelos-activos/pruebas.md#mod-069--búsqueda-global).

CA-08, CA-20 y CA-21 · [Prueba local A/B](../migracion/etapa-3-3.md#validación-complementaria-del-pr-181) de IDs, contadores, caché, selección, entrega, traslado, devolución y alcance tras revocar permisos.

3.3.4–5 · Validar ocho recorridos, competencia, fechas y reintentos. [Casos CA-06 y CA-20](../migracion/etapa-3-3.md) en `users-emulator.spec.ts`.

3.3 · [Protocolo sintético](../migracion/etapa-3-3.md). `custody-history.spec.ts` contrasta emparejamiento, vigencia, duplicados y referencias sin cuenta.

## Etapa 4 de Responsivas

[Resultados en staging desde `1246b46`](../modulo-responsivas/pruebas.md#verificación-de-la-etapa-4).

[RESP-011](../modulo-responsivas/spec.md#etapa-4-ver-responsivas) incorpora el estado de la custodia vigente en tabla y ficha, con verificación por área de entrega y permiso general independiente.

## Etapa 3 de Responsivas

[Comprobado en staging desde `91276e1`](../modulo-responsivas/pruebas.md#etapa-3-categorías-y-custodia).

[RESP-002 a RESP-004](../modulo-responsivas/pruebas.md#etapa-3-categorías-y-custodia) cubren el registro de la decisión, la única creación de un expediente cuando se exige y la conservación del formulario y las garantías de custodia.

Casos de aceptación del [módulo de Activos](spec.md). Las entregas de consulta, alta y edición de estado tienen criterios independientes. La migración tiene sus propios casos de aceptación. Los ejemplos y el volumen de prueba son sintéticos.

| Escenario                                 | Resultado que se deberá verificar                                                                                                                                                                                                                                                                                       |
| ----------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Campos de la ficha                        | Consultar un bien operativo y otro archivado desde un área autorizada. Verificar los diez campos de la ficha, una placa con ceros iniciales y dos bienes del mismo modelo con distinta placa. Categoría y fabricante se obtienen del Modelo y Campus del Área.                                                          |
| Serie y fechas opcionales                 | Dar de alta e importar bienes sin serie ni fechas. Verificar que se aceptan y que los campos siguen vacíos al consultar la ficha. Probar cada fecha por separado y comprobar que una edición ordinaria conserva la fecha de la última verificación física, incluso si está vacía.                                       |
| Precio de compra                          | En altas e importaciones, comprobar un importe positivo, un cero documentado y un precio desconocido. En Inventario activo e Histórico el importe positivo conserva su valor, el cero se muestra como cero y el precio desconocido sigue vacío, incluso tras repetir la carga.                                          |
| Una, varias o cero áreas asignadas        | Con permiso de consulta aparecen solo las filas autorizadas, una vez cada una. Con cero áreas aparecen cero filas. Un usuario con áreas y sin permiso de Activos recibe acceso denegado.                                                                                                                                |
| Acceso fuera de alcance                   | Listado, filtros, búsqueda por etiqueta, totales, cursor de otra área y detalle por ID protegen los bienes ajenos aunque el cliente modifique el filtro.                                                                                                                                                                |
| Acceso al histórico por área              | Con archivados de tres áreas y un usuario autorizado en dos, comprobar listado, búsqueda, totales, cursor y ficha por ID para las dos áreas autorizadas. Cambiar de vista o usar un enlace directo no revela bienes de la tercera. Verificar ambas vistas con cero áreas y al revocar una asignación durante la sesión. |
| Revocación en sesión                      | Tras retirar un área con la pantalla abierta, la siguiente lectura del servidor excluye sus bienes. La interfaz descarta las filas afectadas y las respuestas antiguas al actualizar el alcance.                                                                                                                        |
| Etiqueta y asignación                     | Con tres bienes sintéticos de etiqueta «Utilizable», distinguir asignado, sin asignar y dato omitido según la fuente. Con un cuarto de etiqueta «Utilizable Asignados-», conservar el guion y verificar que su nombre por sí solo no activa la condición.                                                               |
| Etiquetas institucionales                 | Conservar «No asignable» como etiqueta y «No utilizable» como tipo. Dos etiquetas del mismo tipo se podrán filtrar por separado. Una etiqueta ausente o con tipo sin resolver queda para revisión con el valor recibido.                                                                                                |
| Actualización de estado                   | Cambiar un estado con permiso conserva el área y la referencia de origen, registra el cambio y actualiza listado y ficha. Un usuario sin permiso de edición o ajeno al área recibe denegación. El filtro por estado solo cuenta y devuelve bienes de las áreas autorizadas.                                             |
| Estado durante la clasificación           | Un bien «No asignable» o «Pendiente» sin área conserva su etiqueta mientras espera clasificación y al incorporarse. Repetir la carga conserva una corrección manual. El informe concilia por etiqueta y condición de asignación.                                                                                        |
| Ubicación omitida, vacía o contradictoria | Simular ubicaciones actuales y predeterminadas coincidentes, distintas y omitidas, además de un campo presente vacío. Comprobar equivalencias por identificador y Campus. Una discrepancia de área sin resolver o la sola presencia de un custodio dejan el bien pendiente y fuera de las consultas ordinarias.         |
| Clasificación válida                      | Una equivalencia aprobada asigna el ID correcto aun con áreas homónimas en Campus distintos. Una resolución manual identifica a su responsable. Si se inactiva el destino antes de incorporar, el bien sigue pendiente. Un alta manual sin área se rechaza.                                                             |
| Reintento o interrupción de carga         | Repetir el lote conserva el bien, la resolución manual y los contadores una sola vez. Dos IDs con la misma etiqueta quedan señalados para revisión, sin sobrescribir el bien existente.                                                                                                                                 |
| Inventario activo e Histórico             | En un lote sintético con un bien «Utilizable», uno «No asignable» y dos «Archivado» de la misma área, la vista inicial devuelve dos bienes y el Histórico devuelve los otros dos. Búsqueda, paginación y totales respetan la vista. Cada bien incorporado cuenta una sola vez en Campus y Categoría.                    |
| Archivado con área desconocida            | Un archivado sin área válida queda en revisión y figura como pendiente histórico en la conciliación. Ambas consultas ordinarias lo excluyen. Al asignarle un área validada aparece solo en el Histórico de esa área. Repetir la carga conserva identidad y totales.                                                     |
| Conciliación y cierre                     | Conciliar contra el corte del lote sintético por separado para archivados y demás estados. En cada grupo, incorporadas, pendientes y exclusiones justificadas suman las filas de origen. Un duplicado remite al bien conservado. Ningún bien único se descarta por estar archivado.                                     |
| Referencias en uso                        | Un área con activos o coberturas vigentes no puede eliminarse ni moverse a otro Campus eludiendo la comprobación de referencias.                                                                                                                                                                                        |
| Volumen y primera apertura                | Con unos 3 500 activos y áreas de distinto tamaño, comprobar paginación estable y ausencia de bienes ajenos. Medir tiempo hasta la primera fila en frío y al repetir con mínimo de instancias cero, anotando versión, filas, tamaño de página y número de muestras.                                                     |

## Consulta inicial aprobada

Verificar admin global, usuario multiarea, cero áreas, revocación con sesión activa, áreas homónimas, página y total por vista, búsqueda y ficha ajena. Comprobar que conceder consulta por sí sola mantiene el bien en modo de lectura. Las altas deben rechazar placas duplicadas incluso entre áreas o vistas, exigir nombre y admitir notas vacías.

- ACT-001: la consulta y la ficha respetan la vista, los permisos actuales y la unión de áreas asignadas. El administrador ve todas las áreas. La revocación se aplica en la siguiente lectura. <!-- trace:required -->
- ACT-002: en Usuarios el administrador puede seleccionar varias áreas y conceder consulta independientemente de edición. <!-- trace:required -->

## Validación de la primera entrega

El 4 de diciembre, en la laptop, aprobaron 173 pruebas de Angular, 53 unitarias de Functions, ocho de trazabilidad y 13 recorridos de Chromium. Con emuladores sin preparación pasaron 55 de 57 integraciones. ACT-001 pasó. MOD-036 devolvió un error de reconciliación de imagen en reemplazos simultáneos y el recorrido general de permisos de Usuarios agotó sus 20 segundos. En la repetición completa con los servicios preparados pasaron las 57 integraciones. También pasaron formato, lint y las compilaciones. La auditoría de runtime registró cinco avisos moderados, cero altos y cero críticos.

ACT-001 utilizó tres áreas y treinta bienes de prueba. El usuario de dos áreas recibió 28 bienes operativos en páginas de 25 y 3, más un archivado en Histórico. La cuenta administrativa recibió 29 operativos y el registro sintético sin área quedó fuera del total. Tras retirar un área se denegó la ficha archivada con el mismo token. Al retirar ambas áreas se obtuvieron cero resultados. En Chromium se comprobó que al volver el foco desaparecía la ficha revocada. ACT-002 comprobó cómo el administrador asigna dos áreas homónimas de Campus distintos concediendo solo consulta.

La entrega pasó por el [PR #27 a desarrollo](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/27) y el [PR #28 a main](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/28). GitHub Actions aprobó el commit integrado de [desarrollo](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/47380285118) y el commit integrado de [main](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/47381274603).

## Verificación en staging

El 4 de diciembre de 2026 a las 12:03:54 de Cancún, Hosting publicó la versión `f82848465824c843` del commit `a5c1ab9b14372beb04526429f024b69a14056a80` en `inventario-stg`. Los dos índices compuestos de Activos figuraban como `READY` antes de publicar el cliente. La nueva revisión `listinventoryassets-00001-nok` recibió el 100 % del tráfico, con Node 22 y mínimo cero tanto en el servicio como en la revisión. Se creó una Function y se actualizaron trece. Las otras 25 Functions conservaron su revisión.

Las dos rutas devolvieron el HTML compilado de main. El contenido de los 16 archivos de HTML, JavaScript y CSS comprobados coincidió por SHA-256. La autorización de navegación y los dos listados devolvieron HTTP 401 a solicitudes anónimas.

En una sesión administrativa real, el menú abrió Inventario activo e Histórico por separado. Cada vista presentó cero resultados en la página 1. El filtro de inventario ofreció las dos áreas de staging y permitió seleccionar una. En **Usuarios → Asignar permisos → Activos** se observaron los controles «Ver», «Editar» y las dos casillas de área. Se cerró con «Cancelar». Las pruebas con bienes y con revocación utilizaron exclusivamente los emuladores. La carga de los bienes de Snipe-IT, incluidos los 1.630 archivados identificados, sigue pendiente. La prueba de rendimiento con 3.500 bienes también queda pendiente.

## Casos del alta manual

- ACT-003: un usuario con Ver y Crear puede dar de alta únicamente en un área asignada y vigente. Ver o Editar por sí solos no habilitan el alta. <!-- trace:required -->
- ACT-004: una placa equivalente ya registrada, incluso en Histórico o en otra área, impide el alta sin alterar contadores. Dos peticiones concurrentes conservan un solo bien. Se exigen nombre y área y se admiten notas vacías. <!-- trace:required -->

## Alta manual en staging

El 4 de diciembre de 2026 la implementación pasó por el [PR #30 a desarrollo](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/30) y el [PR #31 a main](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/31). GitHub Actions aprobó los commits integrados de [desarrollo](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/47391274959) y [main](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/47392874158). El primer intento del PR a main falló en MOD-036, reemplazo concurrente de imágenes, incidencia registrada ya en la entrega de consulta. La repetición aprobó el mismo código.

En la laptop pasaron 173 pruebas de Angular, 53 unitarias de Functions, 59 de integración con emuladores, ocho de trazabilidad y 14 recorridos de Chromium. Dos intentos de Angular en el entorno aislado agotaron el tiempo al iniciar el proceso de Vitest. La repetición local con el worker disponible pasó las 173. También aprobaron formato, lint y ambas compilaciones. La auditoría de runtime encontró cinco avisos moderados, cero altos y cero críticos.

Con una cuenta ordinaria en emuladores, Ver y Editar dieron HTTP 403 al crear. Tras conceder Ver y Crear se ofreció solo el área asignada. El servidor rechazó el alta en otra área y volvió a rechazarla al retirar la cobertura en la misma sesión. Dos solicitudes simultáneas con la misma placa normalizada devolvieron 200 y 409. Solo la ganadora incrementó los contadores. Se rechazaron la placa, el nombre y el área vacíos, un precio negativo y una fecha inválida. La ficha conservó los opcionales vacíos y aceptó el precio cero explícito.

Hosting publicó la versión `48e7533fa348e61d` desde `f4c7613bf4ee4022828004cee038f90eea412681` a las 13:06:02 de Cancún. Las revisiones `createinventoryasset-00001-yay` y `getinventoryassetcreatecatalogs-00001-daz` recibieron el 100 % del tráfico con mínimo cero y Node.js 22. Las doce Functions previstas quedaron activas. Se verificaron el contenido publicado, ambas rutas del inventario y el rechazo HTTP 401 de las dos nuevas funciones al acceder sin sesión.

En Usuarios, el administrador guardó Ver y Crear con una sola área en el perfil temporal. Firestore confirmó esas dos acciones, el área A y la ausencia de Editar. El formulario marcó como obligatorios placa, nombre, área, modelo y estado. Con esos controles vacíos bloqueó el envío. El alta de un bien utilizable en A abrió su ficha con notas y precio vacíos. Firestore confirmó ambos campos nulos.

En Histórico se observó previamente una placa del área B que carecía de reserva. Al introducir esa placa en A con otra capitalización y espacios exteriores, apareció «La placa ya está registrada». Desde dos pestañas se enviaron también dos altas equivalentes con otra placa. Una abrió la ficha y la otra mostró el aviso de duplicado. El listado mostró dos bienes operativos en A y un archivado en B, con dos reservas nuevas. Los contadores del Campus y la Categoría pasaron de uno a tres. Tras la retirada, tanto Inventario activo como Histórico mostraron cero resultados.

La sesión institucional disponible pertenecía al administrador. La comprobación autenticada del rechazo fuera de área para un usuario ordinario se hizo en emuladores. El perfil sintético de staging sirvió para comprobar la asignación administrativa de permisos.

Se retiraron 19 documentos sintéticos y se comprobaron 20 rutas con cero documentos remanentes. Activos y reservas de placa volvieron a cero. Los totales de Usuarios, Áreas, Campus, Categorías, Fabricantes y Modelos coincidieron con la lectura previa.

## Serie, estados y búsqueda

- ACT-005: con un corte sintético terminado en 0099, el primer bien recibe 0100 con el mismo prefijo. Verificar concurrencia, reintento del corte, colisión y captura previa. <!-- trace:required -->
- ACT-006: comprobar que las tres etiquetas de objetos quedan fuera del selector y que el servidor rechaza cada una. <!-- trace:required -->
- ACT-007: escribir y borrar sin pulsar Buscar, cambiar de campo y página, y consultar ambas vistas con cobertura territorial. Verificar el paginador común y el ancho móvil. <!-- trace:required -->

## Publicación de la serie y la búsqueda dinámica

El 4 de diciembre de 2026 el [PR #33](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/33) llevó el cambio a desarrollo y el [PR #34](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/34) lo integró en main. GitHub Actions aprobó ambos commits. [Desarrollo](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/47416718089) · [Main](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/47418431868).

El ensayo usó la última placa sintética `QA-0099`. Dos altas distintas recibieron `QA-0100` y `QA-0101`. Una petición repetida devolvió la misma ficha. Repetir el corte conservó el último número y un intento de reemplazarlo por otro lote se rechazó. Una colisión con una placa archivada detuvo la siguiente alta y conservó el contador. El cliente probó tanto la captura anterior al corte como el alta automática. Las pruebas comprobaron las tres etiquetas excluidas, las áreas consultables, el filtrado al escribir y al borrar, los cambios de campo y la vuelta a la primera página. Pasaron las dos pruebas unitarias de la serie, 59 integraciones con emuladores y 14 recorridos de Chromium.

Hosting publicó `1c43ad3158416680` del commit `6384bdb73c8478c32a4163fbb4b491b67bc7c786`. Se verificaron las dos rutas y sus artefactos compilados. Las únicas Functions actualizadas fueron `createinventoryasset-00002-gok`, `getinventoryassetcreatecatalogs-00002-qey`, `listinventoryassets-00003-buf`. Las tres recibieron el 100 % del tráfico con mínimo cero.

En staging se consultaron once bienes operativos y un archivado sintéticos. La primera página mostró diez y la segunda uno. Desde la segunda página, escribir parte de la placa en minúsculas filtró automáticamente a una fila y volvió a la primera página. Cambiar el campo a nombre, buscar el undécimo equipo, escribir un valor sin coincidencias y borrar el texto produjo los resultados esperados. En Histórico se encontró el archivado por prefijo y la búsqueda de placas operativas quedó vacía.

El alta ofreció Utilizable, No asignable, Pendiente, Archivado y la etiqueta histórica «Utilizable Asignados-». El selector excluyó los tres nombres de objetos. Antes de activar el corte, el formulario mantuvo la captura manual de placa. En escritorio la barra y el campo de búsqueda midieron ambos 768 px. Con viewport de 320 px, ambos midieron 244 px. El documento y su contenido midieron 305 px útiles, y el desplazamiento horizontal quedó dentro de la tabla.

La primera ejecución de Actions sobre desarrollo encontró la incidencia preexistente MOD-036 en el reemplazo concurrente de imágenes. La repetición aprobó el mismo commit. La primera lectura del CDN después de la publicación devolvió otro contenido para el índice. La segunda lectura confirmó por SHA-256 los 16 archivos de HTML, JavaScript y CSS y el HTML servido por las dos rutas.

La limpieza retiró 36 documentos sintéticos y comprobó 37 rutas, con cero documentos remanentes. Los recuentos posteriores coincidieron con los previos. La migración real y la activación de la serie quedan para el corte definitivo.

## Edición del estado en staging

- ACT-008: cambiar el estado desde la tabla y la ficha con Editar en el área, archivar y restaurar, cancelar, comprobar auditoría y conservación de datos. Verificar rechazo por falta de Editar, área ajena o revocada, etiqueta inválida y conflicto concurrente. Repetir la solicitud y comprobar un único movimiento. <!-- trace:required -->

### Aceptación del 4 de diciembre de 2026

El [PR #36](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/36) integró la edición en desarrollo y el [PR #37](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/37) la promovió a main. Los dos commits integrados pasaron GitHub Actions. En el primer intento del PR #36 falló MOD-036, una prueba concurrente de imágenes de Modelos. Pasó al repetir el mismo commit. [Validación de desarrollo](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/47429620426) · [Validación de main](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/47430586408).

En inventario-stg se publicó el commit `4593dadeade4a4ffa2423ff33056258a752684f5`. La versión de Hosting `dc10a795d8783769` se liberó a las 16:44, hora de Cancún. Se cotejaron 16 archivos con la compilación local y las dos rutas de inventario. Cloud Run dirigió todo el tráfico a `updateinventoryassetstatus-00001-lin`, en us-central1, con Node.js 22 y mínimo de instancias en cero. La nueva función devolvió HTTP 401 a la solicitud anónima.

| Prueba en la interfaz de staging           | Resultado observado con la sesión administrativa                                                                                                                                                                                                           |
| ------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Abrir el editor desde la tabla             | La primera consulta recibió HTTP 401. «Volver a consultar» devolvió 200 y mostró las cinco etiquetas. El registro disponible no precisa la causa del primer rechazo.                                                                                       |
| Seleccionar Archivado y cancelar           | La fila conservó Utilizable. El botón de guardar estaba deshabilitado mientras la etiqueta seleccionada coincidía con la actual.                                                                                                                           |
| Guardar Archivado desde la tabla           | El diálogo avisó del traslado. Se abrió la ficha histórica con la misma placa y el bien apareció únicamente en el listado Histórico.                                                                                                                       |
| Guardar Pendiente desde la ficha histórica | El diálogo indicó el regreso al inventario activo. La ficha y la tabla activa mostraron Pendiente. El segundo bien de control siguió archivado.                                                                                                            |
| Revisar los datos                          | Hubo dos movimientos, Utilizable → Archivado y Archivado → Pendiente, con versiones 1 y 2, el mismo autor autenticado y fecha del servidor. Los demás campos de las fichas, la reserva de placa y ambos contadores coincidieron con los valores iniciales. |
| Retirar el lote sintético                  | Se retiraron 18 documentos, incluidos ambos movimientos. Se verificaron 19 rutas y quedaron cero documentos de prueba. Los recuentos de las ocho colecciones revisadas coincidieron con los iniciales.                                                     |

**Permisos y concurrencia.** Staging disponía de una sesión administrativa. En Emulator Suite se ejercitó un usuario ordinario con Ver y Editar sin Crear, otro alcance territorial, la retirada del área entre apertura y guardado, una solicitud sin Editar, el intento de aportar un área distinta y una etiqueta inválida. Dos solicitudes repetidas generaron un movimiento. Dos cambios independientes sobre la misma versión dejaron un ganador y un conflicto. Chromium comprobó la ausencia del botón con solo Ver y el recorrido de archivo y restauración con Editar en el área. Pasaron 60 pruebas de integración y 15 de navegador.

## Búsqueda general e imágenes

- ACT-009: buscar fragmentos en todas las columnas de datos, palabras repartidas entre columnas y texto con acentos. Combinar búsqueda y área, paginar, borrar y comprobar el aislamiento entre áreas y vistas. <!-- trace:required -->
- ACT-010: comprobar la miniatura en lista y ficha con Ver en el área, modelos sin foto y rechazo de imágenes ajenas, archivadas en otra vista o revocadas. <!-- trace:required -->
- ACT-021: comprobar reutilización entre bienes del mismo modelo en lista y ficha, lotes parciales, versiones, errores, expulsión y aislamiento por sesión, áreas, permiso y vista. Contrastar la recarga y cinco regresos desde un área vacía, la visibilidad de la fila y la foto y los POST de miniaturas en staging. <!-- trace:required -->

En la primera publicación de este incremento, una petición inicial de miniaturas devolvió HTTP 401. La búsqueda siguió disponible y al cambiar la consulta aparecieron las fotos. ACT-010 incluye ahora un 401 inicial simulado en Chromium para comprobar que la miniatura se recupera en la misma tabla sin intervención.

### ACT-025 · Autorización inicial en frío

- ACT-025: iniciar el paquete de Activos en un proceso limpio contra Auth y Firestore emulados. Verificar el mínimo cero y que el transporte quede incluido. Comprobar identidad, áreas vigentes, consulta fuera de área, revocación y rechazo de solicitudes inválidas y anónimas. Comparar en staging el primer POST, la primera fila y la foto con las cinco recargas siguientes. <!-- trace:required -->

La referencia es la serie de ACT-024 del 7 de diciembre de 2026 a las 22:48:53 UTC en `listinventoryassets-00011-wus`. Cloud Monitoring registró cero instancias y Cloud Logging un inicio a las 22:48:55,004. La comprobación de disponibilidad pasó a las 22:48:58,468 y la verificación de la solicitud a las 22:48:58,646. Arrancar la instancia consumió 3.464 de los 4.001 ms del POST inicial. Este intervalo incluye el arranque de la plataforma y la carga del código. No equivale al tiempo dedicado exclusivamente a leer permisos.

#### Comprobación local del paquete

Se alternaron cinco pares de procesos nuevos de Node 22 con los dos archivos de entrada, invirtiendo el orden en cada par. Se midió el tiempo de importar el paquete hasta obtener la callable, sin petición ni red. Antes se observaron 1.414, 1.500, 1.593, 1.497 y 1.498 ms (mediana 1.498 ms). Después se observaron 5.640, 629, 604, 732 y 625 ms (mediana 629 ms). Se incluye la primera ejecución lenta de la versión nueva. El archivo pasó de 1.230.721 a 5.129.746 bytes y las entradas en `require.cache` al importarlo directamente pasaron de 530 a una. La comparación en la laptop no predice la latencia de Cloud Run.

Pasaron las cuatro pruebas de `users-emulator.spec.ts` seleccionadas por `ACT-02` en `demo-inventario-tup`. En un proceso con `FUNCTION_TARGET=listInventoryAssets`, ACT-025 validó perfil, permisos, acceso registrado y áreas. Se retiró la cobertura, luego Ver y por último se inactivó al usuario conservando el mismo proceso y token. Se comprobó el rechazo y la retirada de claims. La función devolvió 401 sin sesión y 400 al intentar imponer áreas en la autorización. ACT-024 también obtuvo la miniatura autorizada y comprobó la carga diferida de Storage.

#### Publicación de la función y método de medición

El [PR #60](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/60) integró desarrollo en main `a158b0a`. Aprobaron [desarrollo](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/47946253432), [PR](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/47946263296) y [main](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/47947462588). El primer intento del PR falló únicamente en MOD-036 por la limpieza de una imagen durante el reemplazo concurrente. La repetición aprobó sobre el mismo commit. En main pasaron 186 pruebas Angular, 58 unitarias de Functions, 64 con emuladores, 8 de trazabilidad y 17 de Chromium.

Se publicó exclusivamente `functions:listInventoryAssets` con `--project staging`. En `inventario-stg` la revisión cambió de `listinventoryassets-00011-wus` a `listinventoryassets-00012-wiz`. El servicio quedó activo en Node 22 con mínimo cero. Las otras revisiones y Hosting `36334e31040ed167` permanecieron iguales. La operación de autorización sin sesión respondió 401 por URL directa y por Hosting. La prueba administrativa devolvió una fila con foto, cero filas al filtrar por un área vacía y de nuevo una al quitar el filtro. Los ensayos de revocación se limitaron al emulador.

Se abrió directamente `/activos` desde Dashboard en el navegador integrado con sesión administrativa y una fila sintética. El reloj del navegador midió desde abrir o recargar hasta el enlace de placa visible y la imagen visible, que se comprobó completa a 256 × 256. Incluye red y sondeo. Los tiempos del POST de autorización y del intervalo entre inicio y disponibilidad de la instancia proceden de Cloud Logging. El segundo intervalo forma parte del primero. Se contrastaron los inicios con la métrica de instancias activas y ociosas de Cloud Monitoring. No se enviaron llamadas de calentamiento.

En cinco recargas adicionales con servicio disponible a las 23:27:54 UTC se midieron medianas de 155 ms en autorización, 1.381 ms hasta la fila y 1.878 ms hasta la foto. Se excluyen de las series desde cero, al igual que la apertura inmediatamente después del despliegue a las 23:48:44 UTC (756, 2.837 y 3.521 ms). En esa apertura el despliegue ya había iniciado dos instancias.

#### Resultados en frío y en las cinco repeticiones

Las tres entradas se midieron el 7 de diciembre de 2026 en Cancún (UTC−5). La última corresponde al 8 de diciembre en UTC. Se muestran por separado las dos observaciones de la versión anterior para reflejar la variación del arranque.

| Inicio local desde cero                  | Instancia lista desde el inicio | POST de autorización | Hasta la fila | Hasta la foto |
| ---------------------------------------- | ------------------------------: | -------------------: | ------------: | ------------: |
| Antes, referencia ACT-024 a las 17:48:53 |                        3.464 ms |             4.001 ms |      5.810 ms |      6.707 ms |
| Antes, control inmediato a las 18:46:08  |                        1.861 ms |             2.641 ms |      4.797 ms |      5.422 ms |
| Después, ACT-025 a las 19:05:58          |                        1.282 ms |             2.089 ms |      4.076 ms |      4.818 ms |

En el control inmediato, la revisión anterior llegó a cero a las 18:45. Arrancó a las 18:46:10,041 y quedó lista a las 18:46:11,902. La nueva registró cero instancias activas y ociosas a las 19:04. Arrancó a las 19:05:59,512, quedó lista a las 19:06:00,794 y verificó la solicitud a las 19:06:00,905. En cada una de las dos series hubo un solo inicio y 24 POST con HTTP 200 entre la apertura y las cinco recargas.

Frente al control inmediato, el arranque se acortó 579 ms y la autorización completa 552 ms (20,9 %). La fila apareció 721 ms antes (15,0 %) y la imagen 604 ms antes. El resto del POST, descontando el intervalo hasta la disponibilidad, pasó de 780 a 807 ms. El cambio observado se concentra en iniciar el servicio. Los permisos siguen comprobándose en el servidor.

| Cinco recargas con instancia disponible, en orden | Antes                             | Después                           |
| ------------------------------------------------- | --------------------------------- | --------------------------------- |
| POST de autorización en ms                        | 201, 158, 154, 164, 181           | 214, 166, 177, 171, 189           |
| Fila en ms                                        | 1.484, 1.249, 1.299, 1.240, 1.229 | 1.512, 1.330, 1.381, 1.355, 1.355 |
| Foto en ms                                        | 1.875, 1.625, 1.567, 1.526, 1.622 | 1.791, 1.726, 1.650, 1.618, 1.634 |
| Medianas de autorización, fila y foto             | 164, 1.249 y 1.622 ms             | 177, 1.355 y 1.650 ms             |

En estas repeticiones las medianas aumentaron 13, 106 y 28 ms, respectivamente. No se observó mejora sostenida con el servicio disponible. Una sola apertura posterior desde cero y una fila de prueba no bastan para predecir resultados con 3.500 activos o asegurar una reducción fija. El mínimo cero conserva la posibilidad de nuevos arranques.

### ACT-024 · Primera miniatura de Activos

- ACT-024: comprobar el paquete desplegable en un proceso nuevo, autorización por lote, rechazo anónimo, entradas inválidas, área ajena, archivado, revocación, versión y WebP. Verificar la caché, recuperación de 401 y transporte separado de Histórico en Chromium. Contrastar instancias y tiempos de la fila y la foto en staging. <!-- trace:required -->

El 7 de diciembre de 2026 se midieron seis recargas de `/activos` con la misma sesión administrativa y una fila de prueba. Cada recarga vacía la caché de miniaturas de Angular. Se cronometra desde recargar hasta detectar el enlace de la placa y después la imagen visible. Se comprueba que la foto esté completa y mida 256 × 256. Los tiempos incluyen la red y el sondeo. Cloud Logging permite distinguir arranques efectivos de simples recargas.

Antes, en Hosting `0adf567bcc6a80eb`, de 21:58:10 a 21:58:24 UTC, se observaron 1.621 ms hasta la fila y 4.956 ms hasta la foto. La función de la lista estaba activa y la de miniaturas arrancó en frío. El POST de la foto tardó 2.920 ms y la espera adicional en pantalla fue de 3.335 ms. En las cinco repeticiones la espera adicional fue de 357, 247, 250, 367 y 246 ms, con mediana de 250 ms.

El paquete de `listInventoryAssets` pasó de 1.223.387 a 1.230.721 bytes. En el proceso de prueba se comprobó que el cliente de Storage seguía sin cargar tras listar y que después se obtuvo el WebP esperado desde el emulador. La prueba comprobó la omisión de activos de otra área o archivados, la pérdida de cobertura, el cambio de versión, los límites de lote y el rechazo anónimo o sin permiso Ver. En Chromium el recorrido aislado agotó sus 30 s al esperar la foto de Histórico. Al repetir ACT-023 y ACT-024 en el orden de CI, sin modificar límites, ambos pasaron en 19,6 y 16,6 s. Se comprobó la recuperación de un 401 simulado, la reutilización de la imagen y el uso de la función anterior solo para Histórico.

#### Publicación y primera descarga

El [PR #58](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/58) llevó ACT-024 de desarrollo a main `f7a783a`. Aprobaron las validaciones de [desarrollo](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/47930636684), [PR](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/47930649545) y [main](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/47931825588). En main pasaron 186 pruebas de Angular, 58 unitarias de Functions, 63 con emuladores, 8 de trazabilidad y 17 de Chromium.

En `inventario-stg` se publicó primero `listInventoryAssets` (revisión `listinventoryassets-00011-wus`) y después Hosting `36334e31040ed167`. Los 16 archivos HTML, JS y CSS comprobados coincidieron byte a byte con la compilación. La función de consulta, `bootstrapAuthorization` y `getInventoryAssetThumbnails` siguieron activas con Node.js 22 y mínimo cero. Solo cambió la revisión de consulta. La operación de miniaturas sin sesión devolvió 401 por URL directa y por Hosting. Se conservaron los permisos, las reglas y los datos de staging.

La nueva versión pide la imagen después de los datos y vuelve a validar Ver y las áreas. En la primera apertura directa desde Dashboard y seis recargas entre 22:18:37 y 22:19:13 UTC, los identificadores de instancia de Cloud Logging vincularon las siete respuestas de imagen (HTTP 200, 6.704 bytes) con el mismo proceso que sirvió la lista. No hubo peticiones al servicio independiente de miniaturas. Al pasar a un área sin resultados y regresar a todas a las 22:19:18 UTC se recuperó la foto de memoria sin volver a descargarla.

| Escenario                                            | Hasta la fila | Hasta la imagen | De fila a imagen |
| ---------------------------------------------------- | ------------: | --------------: | ---------------: |
| Antes, lista disponible y servicio de imagen en frío |      1.621 ms |        4.956 ms |         3.335 ms |
| Después, primera imagen tras publicar                |      3.394 ms |        4.103 ms |           709 ms |
| Antes, mediana de cinco repeticiones                 |      1.225 ms |        1.560 ms |           250 ms |
| Después, mediana de cinco repeticiones cronometradas |      1.290 ms |        1.542 ms |           348 ms |

En la primera descarga el POST de imagen pasó de 2.920 a 474 ms. El despliegue ya había iniciado dos instancias a las 22:16:03 y 22:16:06 UTC. La entrada posterior incluyó además una autorización general y otra consulta de datos. Esta comparación mide la primera imagen con la lista disponible. La espera adicional disminuyó 2.626 ms, aunque en las repeticiones aumentó 98 ms. Cada columna usa su propia mediana. Las cinco repeticiones posteriores dieron 1.389, 1.290, 1.163, 1.306 y 1.132 ms hasta la fila, con esperas adicionales de 361, 252, 367, 348 y 157 ms.

Una recarga adicional intercalada tras la segunda repetición agotó la espera del localizador de la placa. La comprobación siguiente encontró la fila y la imagen visibles. Entre el inicio del POST de autorización de las 22:18:45,796 UTC y el de datos de las 22:19:03,691 UTC transcurrieron 17,895 s. El POST de imagen posterior tardó 435 ms. No se pudo determinar la causa de esa pausa previa a los datos ni medir los dos instantes de pantalla. Se registró el incidente fuera de las medianas y se completaron las cinco repeticiones.

#### Comparación desde cero instancias

Se tomó como referencia la primera entrada de ACT-023 del mismo día a las 19:20:48 UTC, con la versión anterior de Hosting y la misma fila de prueba. Se volvieron a consultar los registros. Hubo un arranque de la consulta a las 19:20:49,857 y otro de la función de miniaturas a las 19:20:53,938 UTC.

Tras publicar ACT-024 se esperó al escalado natural, sin llamadas de calentamiento. A las 22:47 UTC Cloud Monitoring registró cero instancias activas y cero ociosas en la revisión nueva. A las 22:48:53,861 UTC se abrió directamente `/activos`. Cloud Logging registró un único inicio a las 22:48:55,004 UTC. La misma instancia autorizó y sirvió las áreas, la página y la imagen. En la apertura y las cinco recargas se observaron 24 POST con HTTP 200 y seis imágenes completas de 256 × 256.

| Desde cero, una apertura por versión       |    Antes |  Después |
| ------------------------------------------ | -------: | -------: |
| Arranques de instancia observados          |        2 |        1 |
| POST de autorización, incluido el arranque | 2.805 ms | 4.001 ms |
| Hasta ver la primera fila                  | 5.537 ms | 5.810 ms |
| POST de miniatura                          | 3.472 ms |   759 ms |
| Espera de la fila a la foto                | 3.788 ms |   897 ms |
| Hasta ver la foto desde la apertura        | 9.325 ms | 6.707 ms |

La espera entre fila y foto bajó 2.891 ms (76,3 %) y el tiempo total hasta ver la foto bajó 2.618 ms (28,1 %). La fila tardó 273 ms más. El mayor tiempo observado sigue siendo la autorización de entrada con el arranque de la función de consulta.

Las cinco recargas siguientes entre 22:49:00 y 22:49:08 UTC tardaron 1.120, 1.243, 1.133, 1.131 y 1.074 ms hasta la fila y 1.493, 1.487, 1.383, 1.381 y 1.324 ms hasta la imagen. Sus medianas fueron 1.131 y 1.383 ms, con una mediana de 250 ms entre fila y foto. Se mantienen separadas de las cinco repeticiones inmediatamente posteriores al despliegue.

La mejora observada en frío consiste en evitar arrancar un segundo servicio para la imagen. El mínimo cero permite que vuelva a arrancar el primero. La plataforma puede repartir solicitudes entre instancias. Un solo episodio en frío por versión con un bien de prueba no predice el tiempo habitual ni el de una página con varios modelos o un inventario de 3.500 activos.

### ACT-023 · Apertura directa de Activos

- ACT-023: comprobar con sesión restaurada que se autoriza una vez, que se comprueba el token y se fuerza su renovación ante cambios o discrepancias. Verificar cambio de sesión, navegación sustituida, acceso denegado sin lecturas y nueva autorización al regresar. Comparar recargas de staging tras correlacionar las peticiones de ambas funciones. <!-- trace:required -->

En la recarga de ACT-022 del 7 de diciembre de 2026 a las 18:35:39,669 UTC, la primera petición registrada llegó a `bootstrapAuthorization` a los 1.328 ms. El OPTIONS tardó 3.386 ms con inicio de instancia confirmado y el POST otros 782 ms. Angular esperaba también una renovación forzada del token. La autorización de `listInventoryAssets` empezó a los 6.122 ms y la fila se detectó a los 6.801 ms. Los dos servicios ejecutan el mismo `authorizeRequest`. La foto inició su propia petición después de la lista.

La referencia de seis recargas directas de las 19:02:15 a las 19:02:28 UTC en Hosting `b41a6e436470f07c` registró seis POST a `bootstrapAuthorization`, dos OPTIONS y seis autorizaciones adicionales en `listInventoryAssets`. No se registraron inicios de instancia en esa serie. La mediana hasta detectar la fila fue de 1.600,5 ms.

#### Comparación de la entrada directa en staging

El [PR #56](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/56) llevó el cambio de desarrollo a main `99b3577`. Se publicó únicamente Hosting en `inventario-stg`, versión `0adf567bcc6a80eb`. Se compararon con la compilación de main el HTML y los archivos JS y CSS publicados, 16 archivos en total. Ninguna revisión de Functions cambió. Se comprobaron Node.js 22, estado activo y mínimo cero en `bootstrapAuthorization`, `listInventoryAssets` y `getInventoryAssetThumbnails`. La autorización anónima por URL directa y por Hosting devolvió 401.

El 7 de diciembre de 2026 se recargó `/activos` en el mismo navegador integrado con sesión administrativa y una fila de prueba. El cronómetro del navegador se inició justo antes de cada recarga. Se registró el enlace visible de la placa y luego la miniatura visible antes de repetir. Los tiempos incluyen red y sondeo de la interfaz. Cloud Logging permitió distinguir las autorizaciones, las respuestas de áreas y lista y el inicio de instancias por servicio. Los intervalos entre POST usan el reloj del servidor. Los tiempos de llegada desde el inicio de la recarga combinan dos relojes y son aproximados. No miden el instante exacto en que el navegador envió los paquetes.

| Medianas con servicios activos                                          | Antes, 6 recargas | Después, 11 recargas |
| ----------------------------------------------------------------------- | ----------------: | -------------------: |
| Primer POST registrado entre las funciones observadas                   |          ≈ 809 ms |             ≈ 871 ms |
| Primer POST a Activos desde la recarga                                  |        ≈ 1.275 ms |             ≈ 871 ms |
| Del primer POST de autorización al POST de la lista, reloj del servidor |            826 ms |               413 ms |
| Fila visible                                                            |        1.600,5 ms |             1.330 ms |
| Miniatura visible                                                       |        2.000,5 ms |             1.791 ms |

La autorización del módulo pasó a ser la primera llamada. La espera hasta contactar cualquier función observada no bajó. Se eliminó la ronda intermedia, con un 50 % menos de tiempo entre la primera autorización y la consulta de datos en estas muestras. La fila apareció un 16,9 % antes con las funciones activas. La prueba desde Dashboard y el cambio a un área vacía y de vuelta mostraron el resultado esperado.

| Serie UTC                  | Fila visible en ms, en orden             | Foto visible en ms, en orden             |
| -------------------------- | ---------------------------------------- | ---------------------------------------- |
| Antes, 19:02:15–19:02:28   | 2.134, 1.614, 1.580, 1.688, 1.587, 1.492 | 2.506, 2.088, 1.925, 2.059, 1.942, 1.742 |
| Después, 19:20:48–19:21:08 | 5.537, 1.426, 1.301, 1.489, 2.617, 1.504 | 9.325, 1.894, 1.791, 1.859, 2.987, 1.867 |
| Después, 19:21:11–19:21:22 | 1.306, 1.372, 1.232, 1.330, 1.158, 1.187 | 2.026, 1.739, 1.489, 1.706, 1.518, 1.459 |

En las 12 recargas posteriores hubo 48 POST con HTTP 200, cuatro por recarga, correspondientes a autorización, áreas, lista y foto. No hubo llamadas a `bootstrapAuthorization` durante las series. La mediana de las 12 filas fue de 1.351 ms. En el segundo lote completo sin arranques fue de 1.269 ms. La comparación con servicios activos incluye las 11 repeticiones, también la de 2.617 ms.

#### Arranque en frío y límites

En la primera recarga posterior, `listInventoryAssets` recibió el primer POST aproximadamente a los 1.750 ms y tardó 2.805 ms con inicio de instancia confirmado. La fila apareció a los 5.537 ms. La petición de miniatura tuvo otro arranque y duró 3.472 ms. La foto apareció a los 9.325 ms. El episodio previo de 6.801 ms tuvo un arranque en otra función, la de autorización general. Son episodios individuales con distintas instancias frías y no permiten prometer una reducción porcentual en frío. El mínimo cero permite que esta espera reaparezca. La muestra tampoco representa un inventario completo de 3.500 bienes.

La validación de [desarrollo](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/47898978652) y la [del PR](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/47898992883) aprobaron. Se comprobó que el árbol integrado coincidía con el de desarrollo. La prueba ACT-023 de Chromium con emuladores verificó una única autorización sin renovación forzada con token coincidente, una nueva comprobación al volver desde Dashboard, la pérdida de Ver sin lecturas y la redirección de una cuenta inactiva al inicio de sesión. Las pruebas unitarias cubrieron sustitución de navegación, cierre de sesión, perfil ajeno y renovación de token. En staging se mantuvieron los permisos y datos existentes.

#### Verificación local y contingencia de GitHub

Las primeras ejecuciones de la evidencia del [PR #57](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/57) terminaron con `startup_failure` antes de crear trabajos. GitHub rechazó su reintento y publicó una [incidencia de Actions](https://www.githubstatus.com/incidents/53t083fsgv4t). En ese momento no figuraba una ejecución separada del merge `99b3577`. El flujo de CI permaneció sin cambios.

Se verificaron localmente formato, lint, primitivas visuales, compilaciones de Functions y staging, 186 pruebas de Angular, 58 unitarias de Functions, ocho de trazabilidad y 17 de Chromium. En la suite de emuladores pasaron 61 de 63 en el primer intento. La comprobación del administrador canónico y la aplicación inmediata de permisos agotaron los límites de 15 y 20 segundos. Se inició de nuevo Emulator Suite en `demo-inventario-tup`, se enviaron OPTIONS locales a las funciones de catálogos y administración y se repitieron los nueve archivos completos sin cambiar límites ni aserciones. Pasaron las 63 pruebas. La auditoría de ejecución informó cinco vulnerabilidades moderadas y ninguna alta o crítica. No cambiaron las dependencias.

### ACT-022 · Caché de consultas

- ACT-022: comprobar aciertos, caducidad fija, límites, separación de consultas, usuarios y áreas, revocación con el mismo token, páginas, totales, cambios de modelo, estado y custodia. Repetir en staging la misma serie de filtros y búsquedas con autorización y mínimo cero. <!-- trace:required -->

La prueba de origen de Angular debe verificar con transporte simulado el POST de `listInventoryAssets` y de las demás funciones en los dos dominios oficiales de staging, en localhost y en el proyecto de demostración. Se inspecciona la URL elegida por el SDK sin depender del orden de importación de los módulos ni realizar llamadas externas.

El 7 de diciembre de 2026 se usó una sesión administrativa en el navegador integrado con una fila de prueba. Se recarga desde un área vacía y se mide hasta ver el enlace de la placa. Con la foto ya cargada se alternan diez veces el área vacía y Todas mis áreas. Se alternan después seis búsquedas sin coincidencia y por la misma placa. Se mide desde seleccionar el filtro o rellenar Buscar hasta detectar la fila, incluidos red, sondeo y 250 ms de espera del buscador. Se espera la foto antes del siguiente paso, fuera del cronómetro. La recarga del navegador no demuestra un arranque en frío de la función.

Antes del cambio, la serie completa de 17:59:29 a 17:59:47 UTC registró una recarga de 1.826 ms. Los regresos tardaron 423, 386, 408, 394, 388, 721, 372, 363, 382 y 387 ms (mediana 387,5 ms). Las búsquedas tardaron 628, 603, 622, 619, 626 y 632 ms (mediana 624 ms). En una exploración anterior se cambió el filtro sin esperar las imágenes, con descargas adicionales. Otro intento agotó la espera de la placa. Ambos quedan fuera de la serie comparable.

#### Resultados en inventario-stg

El [PR #54](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/54) pasó de desarrollo a main `6a9de34`. Solo se publicó `listInventoryAssets` en us-central1, de `listinventoryassets-00009-bir` a `listinventoryassets-00010-yuf`. Se verificaron estado activo, Node.js 22 y mínimo de cero instancias. Las demás revisiones y Hosting `b41a6e436470f07c` siguieron iguales. La función directa y la ruta de Hosting rechazaron la consulta anónima con HTTP 401 y UNAUTHENTICATED.

| Tiempo en ms                                 | Antes | Después, serie 1 | Después, serie 2 |
| -------------------------------------------- | ----: | ---------------: | ---------------: |
| Recarga hasta la fila, una por serie         | 1.826 |            6.801 |            2.179 |
| Regreso a Todas mis áreas, mediana de 10     | 387,5 |              381 |              282 |
| Búsqueda por placa, mediana de 6             |   624 |              623 |            526,5 |
| Latencia HTTP del servidor en esos regresos  | 131,7 |             85,5 |             58,5 |
| Latencia HTTP del servidor en esas búsquedas | 130,9 |             77,7 |             55,6 |

- Serie 1, 18:35:39,669 a 18:36:04,556 UTC. Regresos de 396, 604, 487, 385, 377, 403, 281, 281, 285 y 287 ms. Búsquedas de 619, 627, 601, 633, 616 y 634 ms.
- Serie 2, 18:37:07,120 a 18:37:22,386 UTC. Regresos de 283, 297, 273, 267, 312, 295, 307, 267, 281 y 265 ms. Búsquedas de 635, 518, 495, 535, 512 y 576 ms.
- Entre ambas, otro intento agotó los 20 s de espera de la fila durante la alternancia. La tabla mostraba «Cargando activos» y luego se recuperó. Los POST registrados en ese intervalo devolvieron 200. Se excluye la serie incompleta y queda sin determinar la causa de la pausa.

Cloud Logging registró 35 POST con HTTP 200 por serie completa, incluidos dos de autorización y áreas. Se asociaron las respuestas con fila por orden, hora y tamaño. Se excluyeron los eventos del filtro preparatorio anteriores al primer POST de recarga. De 33 consultas por serie, la primera tuvo 29 aciertos y cuatro cálculos nuevos. La segunda también tuvo 29 aciertos y cuatro cálculos nuevos. El evento de las 18:37:21,391 apareció con retraso en los registros y confirmó el último acierto pendiente. En ambas series se recalcularon la lista inicial, el área vacía y las dos búsquedas distintas. La fila y su foto reaparecieron tras cada regreso y búsqueda con coincidencia.

Al agrupar las dos series posteriores, la mediana del navegador bajó a 291 ms en 20 regresos y a 608,5 ms en 12 búsquedas. La mejora fue mayor en el servidor que en pantalla. La recarga completa empeoró en las dos muestras. En la primera pasaron unos 6,1 s hasta el primer POST a esta función. No hubo eventos de inicio de instancia en las ventanas medidas. Estos datos no demuestran una mejora del arranque en frío ni permiten extrapolar a 3.500 activos o calcular ahorro de facturación. Los aciertos siguen requiriendo red y lecturas para comprobar acceso y vigencia.

#### Verificación de permisos y regresión

En emuladores se comprobó la revocación de cobertura con el mismo token, el aislamiento de vistas, la paginación y la actualización de datos relacionados. En staging se usó únicamente el perfil administrador y consultas de lectura. Las pruebas unitarias cubrieron límites y vencimiento. Tras un fallo del espía de módulos en la primera versión del PR, se verificó el transporte simulado del SDK. [GitHub Actions de main](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/47890649378) pasó con 181 pruebas Angular, 58 de Functions, 63 con emuladores, ocho de trazabilidad y 16 de navegador. La auditoría de ejecución informó cinco moderadas, ninguna alta o crítica. La instalación con desarrollo informó 21 moderadas y tres altas. Este incremento no modificó las dependencias.

### ACT-021 · Comparación de miniaturas

El 7 de diciembre de 2026 en `inventario-stg`, se midió con la sesión administrativa del navegador integrado y una fila de prueba con imagen WebP de 256 × 256. Se recargó la página completa y se alternó cinco veces desde un área sin resultados a Todas mis áreas. Cada muestra parte de la acción y registra la detección de la placa y de la imagen visible, comprobando su decodificación. Son tiempos de observación del navegador, con sondeo y red incluidos. La recarga vacía la memoria del cliente y no acredita un arranque en frío del servidor.

Antes, en main `0e71bde`, Hosting `b0c86b1741fe08b2`, de 16:50:35 a 16:50:50 UTC, la recarga tardó 2.519 ms hasta la fila y 2.988 ms hasta la imagen. Los cinco regresos tardaron 489, 394, 492, 380 y 290 ms hasta la fila y 850, 742, 743, 632 y 646 ms hasta la imagen. La mediana hasta la foto fue 742 ms y la mediana de la espera adicional fue 348 ms. Cloud Logging registró seis POST de miniaturas con HTTP 200 de 6.644 bytes cada uno y trece POST de lista, autorización y áreas.

El [PR #52](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/52) integró desarrollo en main `30112c66d5e9782200bd0d5a0483fd319574c72b`. A las 17:19:48 UTC se publicó la release de Hosting `b41a6e436470f07c`. Coincidieron los 16 archivos comprobados con el build de main. Solo cambiaron las revisiones `listinventoryassets-00009-bir` y `getinventoryassetthumbnails-00002-bot`, ambas activas en Node.js 22 con mínimo cero. El acceso anónimo a las miniaturas recibió HTTP 401 tanto directo como por Hosting.

| Medición en ms                                 | Antes | Después | Repetición de control |
| ---------------------------------------------- | ----: | ------: | --------------------: |
| Recarga hasta la fila                          | 2.519 |   2.375 |                 1.932 |
| Recarga hasta la foto                          | 2.988 |   2.754 |                 2.294 |
| Mediana hasta la fila al regresar              |   394 |     393 |                   395 |
| Mediana hasta la foto al regresar              |   742 |     420 |                   419 |
| Mediana del intervalo entre fila y foto        |   348 |      23 |                    24 |
| POST de miniaturas en recarga y cinco regresos |     6 |       1 |                     1 |

La primera serie completa después del despliegue comenzó a las 17:21:29 UTC. Los regresos tardaron 600, 393, 503, 393 y 381 ms hasta la fila y 623, 420, 527, 413 y 404 ms hasta la imagen. En el control de las 17:21:41 UTC fueron 397, 379, 295, 606 y 395 ms hasta la fila y 420, 401, 320, 641 y 419 ms hasta la imagen. Se calcula la mediana de los cinco intervalos individuales. En cada serie Cloud Logging registró trece POST de la función de lista y uno de miniaturas de 6.704 bytes. Abrir la ficha tras el control mostró la misma foto decodificada sin otro POST de miniaturas.

En el primer intento a las 17:20:41 UTC, la recarga tardó 7.530 ms hasta la fila y 8.780 ms hasta la imagen. El primer regreso fue de 408 y 432 ms, respectivamente. En el segundo, el navegador agotó la espera de la placa y se observó «Cargando activos». El servidor registró un POST de lista con HTTP 200 en 239 ms a las 17:20:56.991 UTC y ninguna nueva descarga de miniatura. Se desconoce la causa de la espera del cliente. Se reinició el protocolo completo y se conservó el incidente fuera de las medianas de series completas.

La mediana hasta la foto bajó un 43,4 % en los regresos y la espera adicional un 93,4 %. Se evitaron cinco descargas de seis. El tiempo hasta la fila fue similar. La muestra corresponde a un bien y una sesión. No permite extrapolar la mejora al arranque en frío ni a todo el inventario.

[GitHub Actions en main](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/47875424726) aprobó 180 pruebas Angular, 55 unitarias de Functions, 63 de emuladores, ocho de trazabilidad, 16 de navegador, formato, lint, compilación y auditoría de runtime sin altas ni críticas. Quedaron cinco moderadas de runtime. La instalación completa informó 21 moderadas y tres altas. El piloto no modificó dependencias. En desarrollo se repitió el mismo commit tras un fallo de las pruebas de origen de llamadas de catálogo. La repetición, el PR y main pasaron. Chromium local completó el recorrido en 46,2 s al ampliar el límite solo en la línea de comandos tras agotar los 30 s iniciales.

## Edición de la ficha completa

- ACT-011: editar los campos de un activo en ambas vistas, conservar la placa y comprobar obligatorios, asignación independiente, opcionales vacíos, cobertura de origen y destino, concurrencia, contadores y persistencia. <!-- trace:required -->

En la laptop, ACT-011 pasó contra Auth, Functions y Firestore Emulator. Cubrió los diez campos, un cambio entre campus y categorías, el rechazo de placa o acceso inválido y la repetición concurrente. Chromium comprobó cancelación, traslado, asignación desconocida, archivo y restauración en 31,5 s. El control de runtime de la primera ejecución de GitHub encontró una alta en la versión transitiva websocket-driver 0.8.2 y requirió el parche 0.8.3.

### Publicación y aceptación en staging del 5 de diciembre de 2026

La edición completa pasó de desarrollo a main en b595cd6f74137f781592c25252a93cf3cbb40db6. Hosting publicó la versión 7404f71767aa38ab. Las revisiones updateinventoryassetstatus-00003-qih y listinventoryassets-00005-dej recibieron el 100 % del tráfico con mínimo cero. Se cotejaron las dos rutas y los archivos de Hosting contra el build. [PR #42](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/42) · [Actions de main](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/47534464007)

Una sesión administrativa abrió la edición de un bien sintético, confirmó la placa de solo lectura y cambió nombre, área, estado, asignación, serie, notas, precio y ambas fechas. Al guardar, el bien pasó al área de destino en Histórico y conservó la placa y su reserva. Firestore registró un movimiento con la versión, los nueve campos cambiados, ambas áreas, el autor y la fecha. Los dos contadores permanecieron en 12 porque el área de destino pertenecía al mismo campus y se conservó el modelo.

El cambio de modelo y el traslado entre campus y categorías se verificaron en emuladores con un usuario ordinario. Se comprobaron ambos contadores de origen y destino, autorizaciones, reintentos y conflicto de versión. Chromium también comprobó la cancelación, el archivo y el regreso al inventario activo. En staging se utilizó la sesión administrativa disponible.

Se eliminó el movimiento de prueba, la miniatura y los 36 documentos sintéticos del lote. La comprobación de 37 rutas encontró cero documentos residuales. Los recuentos finales de las ocho colecciones coincidieron con los iniciales.

En desarrollo pasaron 174 pruebas Angular, 55 unitarias de Functions, 62 integraciones, 8 pruebas de trazabilidad y 15 recorridos Chromium. Con el parche websocket-driver 0.8.3 pasaron npm ci, la comprobación del workspace y un intercambio de texto local que cerró con código 1000. La auditoría de runtime de cada lockfile dio cinco moderadas y cero altas o críticas. El primer intento de CI con el parche falló en la prueba concurrente de Modelos MOD-036. El mismo commit pasó al repetirla.

### Aceptación de la búsqueda y las miniaturas

El 4 de diciembre de 2026 el PR #39 llevó la búsqueda y las imágenes a desarrollo. El PR #40 integró el código en main, commit 67e4ef22021a0d6d39ee751b4ed3ed901119acb6. Se verificaron lectura de miniaturas y revocación con un usuario ordinario en emuladores y el recorrido administrativo en staging.

En la laptop pasaron 61 pruebas de integración y 15 recorridos de Chromium. El primer intento local superó el límite de tiempo del caso de Usuarios. En el primer intento del PR #39 falló MOD-036 al reemplazar imágenes simultáneamente. Los controles pasaron al repetirlos.

En el emulador se prepararon 3.500 bienes de una sola área y modelo. La consulta sin texto devolvió la primera página en 390 ms. La primera búsqueda general coincidió con los 3.500 en 1.620 ms. Con la proyección de área vigente, un término que coincidió con un bien tardó 156 ms. Repetir la búsqueda amplia tardó 135 ms. Se midió la llamada HTTP autenticada desde la laptop hasta recibir la respuesta y el total. La prueba de volumen corresponde al emulador y cada página devolvió como máximo diez bienes.

La primera versión en staging mostró las imágenes tras buscar, aunque la primera consulta de miniaturas recibió HTTP 401. El [PR #41](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/41) corrigió la ruta de lectura y el reintento. El 5 de diciembre se verificó la imagen sintética de 8 × 8 en la primera carga de Activos, la búsqueda por el texto de campus y área, la ficha histórica y el indicador «Sin imagen» después de retirar la foto de prueba. La corrección quedó publicada con la versión 7404f71767aa38ab.

## Asignación y devolución de activos

En la primera release de custodia, el servidor de Cloud Run respondió 401 a la primera búsqueda autenticada antes de ejecutar la función. La corrección incorpora la ruta del mismo origen de Hosting y el reintento con revalidación. ACT-013 incluye un 401 inicial de prueba durante la búsqueda en Chromium.

La prueba de Emulator Suite comprobó que una persona activa sin áreas, sin permisos y sin UID recibió dos bienes. La carrera entre dos entregas produjo un solo registro. La devolución fue posible después de desactivar a la persona. Un traslado hizo que el operador del área anterior perdiera acceso. Se conservaron los contadores. Escenarios de aceptación para emuladores y navegador con perfiles y bienes sintéticos. La implementación tiene pruebas de integración en Firebase Emulator Suite y un recorrido de entrega y devolución en Chromium.

- ACT-012: con Ver y Asignar en el área A, un operador sin Crear ni Editar puede entregar y recibir la devolución de una PC de A. Con solo Ver y Editar, con Asignar revocado o sobre un bien fuera de cobertura, el servidor rechaza la operación y el selector. El administrador activo puede operar en ambas áreas. <!-- trace:required -->
- ACT-013: Rosario activa, sin áreas, permisos de inventario ni UID, puede recibir dos bienes bajo el mismo ID. Los roles y permisos de Rosario y los datos patrimoniales del bien coinciden antes y después. Un destinatario inactivo o desactivado después de abrir el selector queda excluido al confirmar. <!-- trace:required -->
- ACT-014: desde la ficha, cancelar conserva los datos. Entregar una PC disponible, devolverla y asignarla a otra persona deja una sola custodia vigente e historial con ambas identidades, fechas y operadores. Dos entregas rivales tienen un ganador y repetir la solicitud confirmada conserva una sola anotación. Una devolución repetida no cierra una entrega posterior. <!-- trace:required -->
- ACT-015: un equipo de tipo pendiente, no asignable, archivado o ya entregado rechaza una nueva entrega. Se puede devolver tras desactivar al destinatario. El archivo desde la ficha y desde el cliente anterior requiere cerrar la custodia. <!-- trace:required -->
- ACT-016: una ficha antigua marcada Asignado sin persona indica responsable pendiente y la desconocida conserva su condición. Editar permite guardar otros campos compatibles y rechaza cambios manuales de custodia en servidor, incluso desde una pestaña anterior. Un conflicto de versión conserva el historial. <!-- trace:required -->
- ACT-017: al mover el activo entre dos áreas autorizadas se conserva la entrega. El operador que solo cubría el área de origen pierde acceso a la ficha, el historial y la devolución. El operador con Ver y Asignar en destino puede devolverlo. <!-- trace:required -->
- ACT-020: la columna Asignado a muestra al responsable de entregas nuevas y anteriores con permiso Ver en el área. La búsqueda general encuentra su nombre solo mientras la custodia esté abierta. Verificar filas sin asignación y asignaciones sin responsable conocido. <!-- trace:required -->
- ACT-019: desde una fila con permiso Asignar, entregar y devolver sin abrir la ficha. Comprobar el icono de persona con signo más al asignar y la flecha de retorno al devolver. Cada botón debe mostrar solo el icono, con ayuda al pasar el puntero y un nombre accesible que identifique la operación y el activo. Activarlo con el teclado debe abrir el diálogo correspondiente. Comprobar que la columna Asignar y la columna Acciones con Editar dependan de sus respectivos permisos. El desplegable Destinatario debe iniciar sin selección, ofrecer todos los usuarios activos al abrirlo y ser el único campo para elegir a una persona. Verificar selección explícita, responsable en la devolución y conservación de la vista. <!-- trace:required -->
- ACT-018: dos personas activas con el mismo nombre pueden distinguirse en el selector. Al retirar el permiso o área del operador mientras selecciona, la confirmación falla, se descartan las respuestas tardías y el historial y los contadores conservan su valor. <!-- trace:required -->

## Selector único y responsable en la tabla

El 5 de diciembre de 2026 se verificó el commit `51ac11e` en emuladores y Chromium. El selector completo incluyó destinatarios posteriores al décimo registro y excluyó los inactivos. La prueba de lectura recuperó al responsable de una entrega anterior desde su movimiento, permitió buscarlo con Ver en su área y lo ocultó fuera de ella. Tras devolver el equipo, la búsqueda dejó de encontrarlo por ese nombre. En Chromium pasaron tanto la entrega y devolución desde la fila como el caso de un bien marcado como asignado con responsable pendiente de identificar.

## Custodia desde la tabla en staging

El 5 de diciembre de 2026 se verificó ACT-019 en la tabla de Activos de `inventario-stg` con una sesión administrativa, un bien sintético y una persona activa de prueba sin áreas, permisos ni primer inicio de sesión. [PR #48](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/48). [GitHub Actions en main](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/47548531726).

| Paso                           | Resultado                                                                                                                                                                                                                                                                  |
| ------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Buscar el bien y abrir Asignar | La fila mostró Editar y Asignar. El diálogo ofreció cuatro usuarios con el buscador vacío. Confirmar entrega estaba deshabilitado hasta seleccionar a una persona.                                                                                                         |
| Entregar desde la fila         | Se eligió al destinatario sintético sin escribir. La tabla conservó la búsqueda y mostró Registrar devolución. Firestore registró una sola custodia abierta, versión 1, a las 17:41:51 UTC.                                                                                |
| Registrar devolución           | El diálogo identificó al responsable. Tras confirmar, la misma fila volvió a mostrar Asignar y conservó el filtro por placa en `/activos`. A las 17:42:09 UTC se cerró el mismo movimiento, con versión 2. La placa, el área y los contadores del catálogo se conservaron. |
| Retirar el lote                | Se retiraron los ocho documentos de prueba y el movimiento de custodia. Se comprobó la ausencia de los nueve.                                                                                                                                                              |

La release de Hosting `2b1df80b7fb2d919` coincide con los 16 archivos comprobados del build de main `6fc0bd7fbdaea27ad6f0573bcf5d58f7817f8c3d`. Las funciones `listInventoryAssets` y `manageInventoryCustody` quedaron activas con mínimo cero. Las peticiones anónimas a custodia recibieron HTTP 401 tanto en la función como en Hosting.

En emuladores se probó el directorio con más de diez destinatarios, la segunda página, el filtro de una letra, la exclusión de usuarios inactivos y el rechazo fuera del área. Chromium recorrió la entrega y la devolución con un operador con Ver y Asignar que carecía de Editar. La paginación del directorio se verificó en emuladores. La sesión de staging mostró cuatro personas en una sola página.

## Pruebas de custodia en staging

El 5 de diciembre de 2026, desarrollo se integró en main mediante el [PR #45](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/45) y el [PR #46](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/46) para la corrección de Hosting. [GitHub Actions](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/47544896075) aprobó el commit `adddd2ce74f3866a6f6f0634221f11ac4e09b5fe`. La release `73e9df00c6fdabac` sirvió los 16 archivos comprobados contra el build de main. Las doce Functions publicadas en inventario-stg quedaron activas con mínimo cero. Una llamada anónima a la función de custodia recibió HTTP 401.

| Paso                   | Resultado observado                                                                                                                                                                                                                                                                |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Destinatario           | Registro sintético activo de Usuarios con cero áreas, cero permisos y sin primer inicio de sesión.                                                                                                                                                                                 |
| Entrega desde la ficha | La sesión administrativa seleccionó a la persona por su nombre y correo y confirmó la entrega. La ficha mostró el responsable y el historial. Se verificó en Firestore una sola entrega vigente y versión 1. El servidor registró la entrega a las 2026-12-05T17:03:38.765Z (UTC). |
| Devolución             | El diálogo identificó al responsable. Tras confirmar, la ficha mostró Sin asignar. Se cerró la misma entrega, con fecha y operador, y la versión subió a 2. El servidor registró la devolución a las 2026-12-05T17:04:02.796Z (UTC).                                               |
| Integridad             | La placa, el área, el estado, el modelo, la reserva y los contadores de campus y categoría se conservaron. El destinatario conservó su rol y su acceso.                                                                                                                            |
| Retirada               | Se retiraron los ocho documentos sintéticos y su movimiento de custodia. Se comprobaron nueve rutas y se encontraron cero residuos.                                                                                                                                                |

La primera publicación recibió un 401 de Cloud Run en la búsqueda autenticada. El PR #46 la encaminó por Hosting y añadió revalidación de sesión. La ruta de Hosting rechaza las solicitudes anónimas. La validación inicial de desarrollo también requirió repetir las pruebas de imágenes de Modelos y el tiempo límite de Fabricantes. Los checks se repitieron sobre el mismo código.

Las pruebas de permisos de operador ordinario se realizaron en emuladores. Cubrieron la entrega sin Editar ni Crear, la revocación con el diálogo abierto, los límites por área, el traslado con custodia vigente, la desactivación del destinatario, la protección del historial ante eliminación, las solicitudes simultáneas y los reintentos. Chromium verificó la cancelación, la entrega y la devolución. La comprobación autenticada de staging usó el perfil administrador.

La cobertura del historial de la ficha corresponde a [MAN-037 a MAN-040](../modulo-mantenimiento/pruebas.md#etapa-14-historial-en-activos).

## Etapa 3.5 · CA-08, CA-20 y CA-21

`users-emulator.spec.ts` ACT-001, ACT-011 y CA-20 prueban alteración del cursor, cambio de cobertura, revisiones, entregas, reintentos y carreras. La prueba CA-21 de 7.000 activos verifica extremos y totales.

## 3.6 · ACT-009, ACT-010, ACT-021, ACT-022 y ACT-024

Probar las combinaciones de DEC-MIG-014 en inventory-photo-resolver.spec.ts. Exigir una lectura del modelo para diez filas. Comprobar alcance, cambios y revocación en users-emulator.spec.ts. Verificar en InventoryFacade el uso de claves por bien del mismo lote y descarte de respuestas tardías o alternativas por daño. En Chromium comprobar el cambio a marcador y que tabla y ficha no exponen la vista secundaria. [Evidencia](../auditorias/etapa-3-6-estabilidad-imagenes.md).

## Etapa 3.7 · Rendimiento y costos

Verificar carga con áreas y filtro, vencimiento, concurrencia, cambio de versiones, revocación, búsquedas multicolumna y acceso con cero áreas. Contrastar ambos inventarios y cada tamaño con la matriz E/C.

[Expediente de 3.7](../auditorias/etapa-3-7-rendimiento-costos.md).

## CAL-012 · Regresión

Probar creación, edición, consulta, imagen alternativa, custodia y consulta histórica sin variar los filtros de alcance. [Registro común de mediciones y pruebas pendientes](../auditorias/etapa-3-8-accesibilidad-documentacion.md).

## CAL-013 · Regresión de fase 3

Cubrir firma, anulación, términos mixtos y pérdida de cobertura. Comparar firmas de todas las páginas de prueba con la línea base, incluso con caché y sesiones distintas. [Evidencia y límites](../auditorias/etapa-3-9-regresion-cierre.md).
