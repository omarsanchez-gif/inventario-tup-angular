# Responsivas

3.3.5 · RN-RESP-016 aplica también a transferencias. Conservar expediente, folio, área, PDF, titular y estado registrado a la salida. Solo una nueva entrega personal con categoría marcada inicia un pendiente. Ningún destino físico ni hecho importado reserva un folio.

Las etapas 1 a 9 cubren las nuevas entregas. La migración histórica de Sheets sigue diferida. Las correcciones generales de la etapa 3 actualizan la vista personal y el aviso de firma y entrega. [Verificación en staging](pruebas.md#consulta-personal-y-aviso-de-entrega).

[Plan de trabajo](tareas.md) · [Criterios de aceptación](pruebas.md) · [Datos](../modelo-datos.md#responsivas--etapa-4) · [Seguridad](../seguridad.md#responsivas--etapa-4) · [Contratos](../integraciones.md#responsivas--etapa-4)

El [seguimiento por etapa](tareas.md) enlaza las verificaciones. La [verificación de la etapa 9](pruebas.md#verificación-de-la-etapa-9) conserva el registro de ese despliegue.

## Objetivo y recorrido

Sustituir la recaptura en Sheets y Autocrat. Una persona puede tener varios equipos, cada uno con su propia responsiva por entrega. El sistema conserva el PDF original. La institución conserva el ejemplar firmado en papel.

**Ejemplo sintético.** Una operadora entrega una laptop a una persona sin áreas. La categoría exige responsiva. Al confirmar la asignación aparece un pendiente sin folio. La operadora revisa el estado físico, los accesorios, el valor y los firmantes, imprime el PDF y recaba las firmas. Tras confirmar firma y entrega, el receptor puede seguir consultando el mismo PDF. Si se devuelve la laptop y se entrega a otra persona, la primera conserva su documento en Histórico y la segunda obtiene un expediente distinto.

## Entrega y obligación documental

- **RN-RESP-001. Categoría.** En alta y edición de Categorías se agrega «Requiere responsiva», con ayuda y columna Sí/No. Se mantienen los permisos de Crear y Editar del catálogo. Las categorías nuevas inician desmarcadas. Un campo ausente en una categoría anterior equivale a falso. Editar otros campos desde un cliente anterior nunca desmarca una opción existente.
- **RN-RESP-002. Asignación.** Se mantiene «Destinatario» como único campo de selección en Asignar. El servidor usa el modelo y la categoría de la entrega. Si corresponde, crea exactamente un pendiente en la transacción de custodia aunque quien asigna no pueda gestionar documentos. Si no corresponde, registra la decisión sin crear pendiente ni reservar folio. Se conserva el resultado ante reintentos. Una referencia inválida no equivale a una exención.
- **RN-RESP-003. Identidad y continuidad.** La clave de negocio combina activo y custodia. Cambiar categoría, modelo, receptor en el directorio o configuración jamás reescribe entregas previas. Una reasignación exige devolución y nueva entrega, incluso al mismo titular. La regularización de custodias preexistentes se revisa por separado. «Asignado» sin titular conciliado no genera expediente.

### Etapa 3. Decisión al confirmar la entrega

1. Mantener el selector de destinatario y la confirmación de disponibilidad que ya se exige si se desconoce la asignación. El cliente no envía una decisión documental. Se comprueban el operador, el área, el destinatario activo, el estado, la versión y la disponibilidad en la transacción de custodia.
2. Leer el modelo actual del activo y su categoría, junto al área y su campus. Conservar en la custodia los identificadores y nombres de ese momento. Una categoría existente sin el campo se interpreta como falso. Un valor que no sea booleano o una referencia ausente o inválida impiden confirmar. El operador puede volver a intentar la entrega tras corregir los datos.
3. Registrar siempre la decisión. Solo un verdadero crea el expediente en estado `pendiente` para el par activo y custodia. El titular es el ID del destinatario de Usuarios, aunque no tenga UID, áreas o permisos. La custodia, el activo, el marcador del destinatario, la invalidación de búsqueda del área y el eventual pendiente se confirman juntos o se descartan juntos.
4. Un reintento idéntico autorizado conserva el resultado original, sin volver a consultar la configuración ni escribir. Reutilizar la clave con otros datos no sobrescribe la entrega. Una nueva asignación tras devolver genera otra custodia, incluso si se elige a la misma persona. Cambios posteriores de modelo, categoría o área no afectan a la decisión anterior.
5. Las custodias anteriores sin decisión quedan por revisar. No se crean expedientes retroactivos. La vigencia procede de la custodia, no del estado documental. Una devolución sigue cerrando solo la custodia. La consulta y proyección en Activos corresponden a la etapa 4 y el cierre documental a la 9. No se reservan folios ni se generan documentos.

## Acceso y navegación

- **RN-RESP-004. Menú.** «Responsivas» es un grupo desplegable del sidebar, con «Mis responsivas» y «Ver responsivas», en ese orden. Solo aparecen las rutas concedidas. Si el grupo queda vacío se oculta. «Configuraciones → Responsivas» queda reservado al administrador. Ninguna pantalla requiere un rol nuevo.
- **RN-RESP-005. Titular.** «Mis responsivas» muestra solo los documentos emitidos a la persona autenticada, incluidas sus entregas cerradas. No muestra pendientes sin emitir, notas internas, directorios ni documentos ajenos. La lectura personal solo permite consultar registros. No concede descarga, acceso al archivo ni confirmación. Incluso para un administrador, esta vista es personal. Un usuario activo sin áreas o sin UID aún puede recibir el bien. Para entrar necesita identidad vinculada y lectura propia. Recibir el bien no concede permisos.
- **RN-RESP-006. Gestión.** «Ver responsivas» muestra expedientes de las áreas autorizadas. El administrador activo tiene cobertura institucional. Generar, Confirmar entrega y Anular son independientes entre sí y requieren Ver generales. Ninguna sustituye Asignar o Editar de Activos. La comprobación del alcance se repite en el servidor para cada operación, incluidos totales, vista previa y descarga. Véase la [política de traslados](#decisiones-de-implantación-y-conciliación-pendiente).

| Control en Usuarios → Asignar permisos | Capacidad técnica              | Alcance                                       |
| -------------------------------------- | ------------------------------ | --------------------------------------------- |
| Ver propias                            | `misResponsivas.ver`           | Documentos del titular, sin requisito de área |
| Ver generales                          | `responsivas.ver`              | Expedientes por cobertura                     |
| Generar                                | `responsivas.generar`          | Preparar, previsualizar, emitir y reintentar  |
| Confirmar entrega                      | `responsivas.confirmarEntrega` | Registrar firma y entrega manuales            |
| Anular                                 | `responsivas.anular`           | Invalidar con motivo y conservar historial    |

Los dos ámbitos técnicos permiten aplicar ADR-007 sin conceder lectura general por error. Se presentan juntos como Responsivas en Usuarios. Todo permiso ordinario ausente se deniega.

### Etapa 2. Permisos y navegación

Solo el administrador asigna permisos a cuentas de rol usuario desde una única sección «Responsivas». Seleccionar una acción de gestión marca Ver generales. Retirar Ver generales desmarca las tres acciones sin cambiar Ver propias. Las áreas se administran en la sección Activos sin exigir acceso al inventario. Sin áreas, el permiso general da visibilidad a la opción pero ninguna cobertura documental. El administrador activo tiene las cinco capacidades.

El grupo desplegable muestra las opciones concedidas como controles deshabilitados con «Próximamente». No hay enlaces vacíos, rutas, configuración, consultas de documentos ni cambios en la custodia. Se habilitarán Ver responsivas en la etapa 4 y Mis responsivas en la 8. La actualización del perfil quita de inmediato las opciones revocadas y oculta el grupo al perder la última lectura.

## Etapa 4. Ver responsivas

- Habilitar solo «Ver responsivas» en `/responsivas/generales` con `responsivas.ver`, incluso sin permiso de Activos. «Mis responsivas» permanece deshabilitada hasta la etapa 8. Un usuario sin áreas ve una explicación y ningún registro. El administrador activo tiene cobertura institucional.
- Consultar exclusivamente expedientes pendientes sin emitir, con custodia vigente, decisión positiva y vínculo comprobado. Rige el área de entrega aunque el bien se traslade. Un cambio posterior de categoría o de nombre del destinatario no modifica la entrega. Una devolución retira la fila y una nueva entrega tiene otro ID.
- Mostrar el número de pendientes filtrados, folio como guion, fecha local de entrega, placa, activo, receptor, campus y área, estado y detalle de solo lectura en AppDialog. Incluir serie, categoría, modelo y marca en el detalle. Ordenar por fecha descendente e ID para desempatar. Diez por página.
- Buscar al escribir, sin distinguir acentos o mayúsculas, por los datos visibles y los del detalle. Combinar área, categoría y fechas inclusivas de Cancún. La única situación es vigente y el único estado es pendiente. Mostrarlos explícitamente, sin controles para valores que aún no existen. Conservar filtros y página al cerrar. Incluir carga, error recuperable, vacío y limpieza de filtros.
- En tabla y ficha del inventario activo mostrar «Responsiva» solo con lectura general. Usar «Pendiente», «No requiere», «Por revisar» para custodias anteriores y un guion sin custodia o sin alcance documental. Resolver en lotes y verificar las dependencias de caché. Sin enlaces de emisión, historial documental, archivos, folios, cambios de custodia ni nuevas escrituras.

## Pantallas

- **RN-RESP-007. Ver responsivas.** Mostrar indicadores autorizados de pendientes, por firmar y entregar, firmadas vigentes y cerradas. Ofrecer búsqueda dinámica única, filtros por área, categoría, situación, estado documental y fechas de entrega. Tabla con folio o guion, fecha de entrega, placa, activo, receptor, área, estado y acciones. Buscar por valores visibles, además de serie, modelo y marca. Paginación, totales e indicadores respetan el alcance y los filtros. Conservar página y filtros al cerrar un diálogo. Las anuladas se consultan por filtro específico.
- **RN-RESP-008. Mis responsivas.** Consulta sin acciones ni descarga en Vigentes e Histórico. El titular ve los registros emitidos a su nombre, incluidos los que están por firmar. Los anulados solo aparecen en Histórico. Las descargas del original se reservan a gestión por el área de entrega.
- **RN-RESP-009. Activos.** La tabla y ficha muestran el estado documental cuando el operador puede consultarlo. Distinguir «No requiere», «Pendiente», «Por firmar y entregar» y «Firmada y entregada». Sin custodia se muestra un guion. Una custodia anterior sin decisión se identifica como «Por revisar». Los accesos a Generar, Consultar o al historial siguen los permisos de Responsivas. Ocultar datos y acciones documentales a quien solo tiene acceso al inventario. No añadir una solicitud por fila ni esperar al PDF para mostrar los bienes.

Usar el [sistema de diseño](../design-system/spec.md), búsqueda sin botón, etiquetas además del color, estados de carga, vacío y error, teclado, foco restaurado, WCAG 2.2 AA y ancho de 320 px. Formularios y confirmaciones en `AppDialog`.

## Etapa 5. Configuración de responsivas

El administrador abre **Configuraciones → Responsivas** en `/configuraciones/responsivas`. Consulta el estado del borrador, versión publicada, siguiente folio proyectado e historial con autor y fecha. Un diálogo amplio agrupa cinco secciones y una vista previa con datos ficticios que cambia al editar.

1. **Identidad.** Nombre, razón social, dirección, ciudad, estado, moneda y formato de fecha. Permitir reemplazar o retirar el logotipo. Aceptar PNG, JPEG o WebP estático de hasta 1 MiB. Reducir y normalizar en el servidor antes de guardar. Sin URL externa.
2. **Textos.** Encabezado, recepción, título de descripción, responsabilidades, pérdidas o daños, despedida, observaciones y pie. Usar controles de negrita, cursiva, alineación y viñetas, saltos de línea y selector de variables `{{receptor}}`, `{{placa}}`, `{{modelo}}`, `{{area}}`, `{{fechaEntrega}}` y `{{valor}}`. Mostrar texto seguro sin ejecutar HTML. Admitir borradores incompletos. Revisar el contenido institucional antes de publicar.
3. **Firmantes.** Seleccionar otorgante y Vo. Bo. predeterminados de Usuarios activos, con nombre canónico, cargo y etiqueta por función. Etiqueta del receptor configurable. El destinatario real procederá de la custodia. Al emitir se muestran los firmantes, sus etiquetas y cargos en modo de lectura. El administrador publica una nueva versión para cambiarlos. No se cambia Usuarios ni se guardan firmas.
4. **Diseño.** Carta con márgenes, tipografía y tamaño, espaciado, ancho y alineación de logotipo, escala de imagen, firmas en columnas o filas y visibilidad de serie, valor, imagen, accesorios y observaciones. La muestra presenta dos columnas de datos, una ilustración de equipo y tres espacios de firma. Si el contenido crece, permitir desplazamiento sin cortar texto. La paginación definitiva se prueba con el PDF en la etapa 6.
5. **Folios.** Proponer prefijo TUP-SIS- y tres dígitos como mínimo de presentación, ambos configurables. Capturar el último consecutivo conciliado, incluido cero para una serie nueva. Iniciar sin corte, sin deducirlo de capturas. Mostrar el siguiente número sin consumirlo. Exigir confirmación expresa al publicar la serie o modificarla. Rechazar retrocesos, desbordamiento, colisiones y escritura concurrente obsoleta. No tocar la serie de placas.

Guardar borrador no publica ni consume folios. Publicar fija una versión inmutable y los nombres y cargos revisados. Recuperar una versión anterior la abre para revisión como borrador con la serie vigente. Su publicación crea otra versión. La vista previa usa exclusivamente datos ficticios, sin consultar bienes ni generar archivos. No inicializar datos institucionales durante el despliegue.

## Elaboración y documento

**RN-RESP-010. Datos.** El receptor procede de la custodia y nunca se vuelve a elegir al generar. Se presenta una vista previa con los siguientes datos.

| Dato                         | Origen y tratamiento                                                                                                                    |
| ---------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| Folio                        | Serie institucional independiente de las placas. Solo definitivo al emitir                                                              |
| Fecha de entrega y receptor  | Fecha registrada y nombre de la entrega. Guardar por separado la emisión y la confirmación                                              |
| Placa, nombre y serie        | Activo. Si falta la serie, indicar «Sin registrar» sin inventarla                                                                       |
| Equipo / Herramienta         | Clasificación documental que el operador selecciona al preparar cada emisión                                                            |
| Tipo, marca, modelo e imagen | Categoría, fabricante y modelo. Usar imagen institucional disponible, sin URL externa de Sheets. Si falta, mostrar «Sin imagen»         |
| Área y campus                | Contexto de entrega. Conservar la denominación histórica                                                                                |
| Estado físico                | Selección obligatoria entre Nuevo, Seminuevo, Usado y Con detalles. Independiente del estado operativo y la asignación                  |
| Valor y moneda               | Leer el precio de compra de Activos y la moneda de la plantilla oficial. Conservar el cero y mostrar «Sin registrar» si falta el precio |
| Accesorios entregados        | Obligatorios. Describir lo entregado o escribir «Sin accesorios» si no hubo ninguno                                                     |
| Observaciones de entrega     | Opcionales y visibles en el PDF. Separar las observaciones internas de la confirmación                                                  |
| Otorgante y Vo. Bo.          | Usuarios de la versión oficial publicada. Validar su vigencia y conservar sus nombres y cargos en la emisión                            |

**Correcciones generales · Etapa 2.** En Generar PDF, «Accesorios entregados» comienza vacío y se identifica como obligatorio. Se conserva el límite de 1500 caracteres y una ayuda permanente para indicar «Sin accesorios» de forma explícita. Si queda en blanco al salir, se anuncia el error junto al campo. Vacío o con solo espacios, tabulaciones o saltos de línea, se bloquean la vista previa y la emisión nueva desde el navegador. El servidor también valida ambos pasos. La captura se exige incluso cuando la plantilla oculta la línea en el PDF. Editar invalida la revisión. Recuperar una reserva o descargar un original conserva los datos ya revisados. [Verificación de la captura en staging](pruebas.md#accesorios-entregados-obligatorios).

- **RN-RESP-011. Configuración.** El administrador gestiona logotipo, nombre institucional, razón social, dirección, ciudad, estado, textos de recepción y responsabilidades, moneda, prefijo, firmantes y cargos. Cada publicación crea una versión. Revisar el texto institucional antes de habilitar la emisión. Los cambios solo afectan a nuevas emisiones.
- **RN-RESP-012. Vista previa.** Mostrar encabezado y logotipo, folio provisional, localidad y fecha, institución y dirección, declaración de recepción, datos en dos columnas, imagen centrada, observaciones, texto de responsabilidades y líneas de firma para receptor, otorgante y Vo. Bo. Usar tamaño carta, preferentemente una página. Si el contenido excede el espacio, paginar sin recortar y mantener juntas las firmas. Cancelar o previsualizar no consume folio. Al cambiar datos relevantes, exigir otra revisión.
- **RN-RESP-013. Emisión.** Una serie institucional `TUP-SIS-` continúa el último consecutivo conciliado. Si el último confirmado fuera 232, seguiría 233. No fijar el corte con la captura. Reservar el número de manera única, recuperable e idempotente. Si falla la generación, mostrar el fallo a gestión y reintentar el mismo folio. No publicar documentos incompletos ni reutilizar números.
- **RN-RESP-014. Original.** Conservar solo el PDF original privado generado por emisión y los datos históricos. La descarga recupera ese mismo archivo. Cambios de plantilla, foto, precio, nombres o área no alteran el documento. Sin carga de escaneos, firmas electrónicas, imágenes de firmas ni copias del PDF por descarga.

## Etapa 6. Emisión y descarga generales

En Ver responsivas, la persona con Ver y Generar prepara el documento de una custodia vigente de su cobertura. La persona con Ver puede descargar el original ya emitido. El servidor valida en cada operación la identidad activa, los permisos y el área histórica de la entrega. La pantalla ofrece filtro por estado, búsqueda por folio y descarga de los originales de custodias vigentes. En Acciones se usan iconos para ver detalle, generar, reintentar la emisión o descargar, según estado y permiso. Cada botón identifica la acción y la placa a tecnologías de asistencia y muestra una ayuda al enfocarlo o apuntarlo. Abrir Generar PDF solo prepara el formulario. [Verificación de estos ajustes en staging](pruebas.md#verificación-en-staging-de-los-ajustes).

El formulario fija receptor y datos de entrega. El operador completa clasificación, estado físico y accesorios. Las observaciones son opcionales. La pantalla presenta el precio de compra de Activos, la moneda, los nombres, las etiquetas y los cargos de la versión oficial como información de solo lectura. El servidor obtiene esos datos en cada revisión y reserva y rechaza sustituciones enviadas por el cliente. Si un firmante cambia de nombre o deja de estar activo, el administrador debe revisar y volver a publicar la plantilla. El precio desconocido se muestra como «Sin registrar» y un cero se imprime expresamente. El campo de precio del PDF respeta la visibilidad publicada. La variable existente `{{valor}}` representa el precio de compra en emisiones nuevas. La institución, el diseño, los bloques y sus variables proceden de la versión publicada. Las tipografías del PDF usan equivalentes portables de la familia con o sin serifas. La vista previa genera en memoria un PDF carta con la leyenda provisional. Su revisión es obligatoria y cualquier edición descarta esa revisión.

Al confirmar, el servidor comprueba que la vista previa sigue correspondiendo a la entrega, los datos del activo, la imagen institucional, los firmantes y la versión de la plantilla. Reserva el siguiente consecutivo en una transacción y conserva datos y recursos necesarios para recuperarse de una interrupción. El objeto original se crea una sola vez. Solo tras verificar su integridad y completar la emisión aparece «Por firmar y entregar». El reintento de una reserva incompleta recupera sus datos y folio. La descarga vuelve a validar el acceso y entrega los bytes originales. En staging se prueba la vista previa con una entrega sintética y la plantilla oficial. Las pruebas que necesitan reservar números utilizan la serie de emuladores.

## Firma, devolución y correcciones

| Estado documental     | Cómo se obtiene                | Acción disponible si la custodia está vigente         |
| --------------------- | ------------------------------ | ----------------------------------------------------- |
| Pendiente             | Entrega que exige documento    | Generar                                               |
| Por firmar y entregar | PDF original emitido           | Descargar y confirmar                                 |
| Firmada y entregada   | Confirmación manual registrada | Consultar el original                                 |
| Anulada               | Invalidación con motivo        | Consultar historial y preparar sustitución si procede |

- **RN-RESP-015. Confirmación manual.** Mostrar folio, placa, equipo y receptor. Exigir las dos casillas inicialmente vacías «Se recabaron las firmas correspondientes» y «Se entregaron el equipo y los accesorios». Pedir fecha efectiva, sin futuro ni anterior a la entrega, y permitir observaciones internas opcionales. Registrar operador, fecha y hora del servidor, fecha efectiva, versión y folio en una sola operación. Avisar que el PDF descargable es el original sin firmas y que el ejemplar firmado se conserva físicamente. Confirmar no vuelve a asignar el bien.
- **RN-RESP-016. Devolución.** La situación de la custodia (vigente o cerrada) es independiente del estado documental. La devolución ya existente cierra el expediente aunque no esté firmado. Conservar el último estado y señalar «Cerrada sin emisión» o «Cerrada sin confirmación» cuando corresponda. No simular una firma ni impedir la devolución. Una custodia cerrada no permite emisión ni confirmación ordinarias.
- **RN-RESP-017. Corrección.** Anular exige motivo, identidad y fecha. Conservar PDF y eventos, incluida una confirmación anterior. No devuelve ni reasigna el activo. Si la obligación y la entrega siguen vigentes, reaparece un pendiente de sustitución vinculado al documento anterior. Cada sustitución recibe folio nuevo y requiere su propia confirmación. Solo una versión puede estar vigente. Una simple reimpresión usa el mismo original.

- **RN-RESP-018. Aviso de firma y entrega.** Al pasar de «Por firmar y entregar» a «Firmada y entregada», enviar un único aviso al receptor activo de esa custodia, incluso sin áreas. Obtener su dirección institucional de Usuarios, nunca del navegador. Usar el folio confirmado y un enlace fijo a Mis responsivas con sesión y autorización normales. El aviso no concede permisos. Si se retiró la lectura propia, el aviso indica cómo solicitar acceso y omite el botón. Excluir adjuntos, direcciones de descarga, notas, precios, firmantes y datos de terceros.
- Registrar la intención en la misma transacción que confirma la entrega. Solo el intento que crea la confirmación puede contactar al proveedor, siempre después del commit. Un doble clic, una repetición idéntica, una edición, una consulta, una devolución o una anulación no reenvían. Una sustitución tiene su propia emisión y confirmación. La falta de destinatario, un error o una respuesta incierta no revierten la firma ni provocan reenvíos automáticos. No enviar por confirmaciones anteriores.

## Decisiones de implantación y conciliación pendiente

- **Traslados.** Se confirma el área de entrega para la lectura general, incluso tras un traslado. El operador del área actual podrá devolver el activo según RN-ACT-014, sin recibir por ello acceso a documentos de otra área. El titular conserva su lectura personal. La anulación exige el permiso correspondiente en el área de entrega.
- **Plantilla.** El operador selecciona «Equipo» o «Herramienta» por documento. El precio de compra procede de Activos y se muestra como «Sin registrar» si se desconoce. La emisión utiliza la moneda, los firmantes, el logotipo y los textos de la plantilla publicada.
- **Corte.** Conciliar último folio, huecos y documentos anteriores con el responsable de la hoja. Resolver los expedientes sin fecha o titular identificable antes de regularizarlos.

## Fuera del primer alcance

Migración automática desde Sheets, Autocrat o Snipe-IT, emisión retroactiva masiva, préstamos entre áreas, firma electrónica, captura de escaneos, comprobante adicional de devolución, Mantenimiento y cambio global de identidad. La futura conciliación priorizará placa y referencias verificables. Una serie ausente o repetida, un nombre coincidente o el estado «Asignado» no prueban identidad ni firma.

## Espaciado del documento de responsiva

La vista previa de Ver responsivas, las nuevas emisiones y la muestra escalable del editor comparten medidas en puntos de una hoja carta. Entre la última línea de dirección y el título se reservan al menos 14 pt, y después del título al menos 8 pt. Se respeta un espaciado general mayor y el margen configurado. Un título vacío omite sus separaciones especiales.

Las tres firmas tienen 36 pt libres para firmar, 6 pt desde la línea hasta el nombre en negrita y 5 pt entre nombre, cargo y función. Cargo y función se imprimen en letra regular. El receptor pasa directamente del nombre a su función. En columnas se alinean las líneas de firma y se mide cada nombre tras ajustar su texto al ancho disponible. En filas cada firma ocupa su altura real. Una despedida breve y las tres firmas pasan juntas a otra página si el espacio restante es insuficiente. La descarga recupera el original previamente emitido y la emisión de una entrega pendiente requiere una revisión del diseño vigente. [Pruebas y publicación](pruebas.md#verificación-del-espaciado-en-staging).

## Etapa 7. Confirmación manual de firma y entrega

Desde las acciones de Ver responsivas se abre «Confirmar firma y entrega» para una emisión vigente por firmar en el área original. El formulario muestra folio, placa, equipo y receptor. Ambas casillas parten desmarcadas. El operador indica la fecha civil en Cancún entre la entrega y hoy, inclusive, y puede dejar hasta 1500 caracteres de observaciones internas. Cancelar descarta la captura. La confirmación requiere Ver generales y Confirmar entrega, aun si quien opera puede generar documentos.

El servidor comprueba la custodia abierta, el original emitido y la versión vista. En una transacción registra las dos declaraciones, operador, hora del servidor, fecha efectiva, emisión, folio y versiones. Una repetición idéntica del mismo operador conserva un solo evento. Una confirmación distinta o anterior a un cambio exige actualizar. La tabla, el filtro, el detalle y la etiqueta en Activos reconocen «Firmada y entregada». El detalle general permite revisar la fecha efectiva, el operador y las observaciones internas. La descarga conserva el original sin firmas y el ejemplar firmado se archiva en papel.

## Etapa 8. Mis responsivas

**Correcciones generales · Etapa 3.** En Vigentes e Histórico mostrar únicamente Folio, Activo (nombre y placa), Fecha de entrega (custodia en hora de Cancún), Estado del equipo (estado físico declarado al emitir) y Estado de la responsiva. Un dato físico ausente o no reconocido se representa como «Sin registrar». Tomar la instantánea de cada emisión, incluidas las anuladas y las sustituciones. No usar el estado operativo actual del activo. El folio es texto, sin descarga ni vínculos al PDF. Se elimina la columna Acciones y cualquier control de descarga personal. Ver responsivas conserva las descargas de gestión autorizadas.

El UID de la sesión se resuelve a un único perfil activo de Usuarios. Su ID de directorio debe coincidir con el titular de la custodia y del expediente. Esto incluye entregas anteriores a la vinculación del UID, cambios de nombre y titulares sin áreas. La reasignación del mismo equipo conserva cada emisión con su receptor original. El administrador usa el mismo alcance personal. Las reservas incompletas y pendientes quedan fuera. El listado ordena por entrega descendente, admite páginas de diez y calcula su total solo para la vista y persona autorizadas. El servidor rechaza la antigua operación de descarga personal.

## Etapa 9. Devoluciones, anulaciones e historial

En Ver responsivas, las vistas Vigentes y Cerradas usan la custodia y el área original de entrega. La fecha y el operador de la devolución provienen del movimiento de Activos. Si se devolvió antes de emitir o confirmar, el expediente identifica la incidencia. Si quedó pendiente reemplazar un folio anulado, muestra «Cerrada sin sustitución». Si existía una reserva interrumpida, su número se conserva y la devolución impide publicarla. Las custodias anteriores a esta etapa también se consultan.

Ver generales y Anular en el área original permiten anular una emisión por firmar o confirmada, incluso después de devolver el equipo. Es obligatorio indicar el motivo y confirmar el folio revisado. El historial de gestión conserva el original, los firmantes, la confirmación anterior y el operador y momento de la anulación. En una custodia abierta, el expediente queda pendiente de sustitución. Generar requiere su permiso propio, revisión de la vista previa, un folio nuevo y otra confirmación. En una cerrada la anulación es definitiva. Gestión puede localizarlo por su folio anterior o por el filtro «Con folio anulado». En Mis responsivas, el titular ve el folio anulado en Histórico, sin descarga ni motivo interno.

## Etapa 3.5 · CA-08 y AUD-DAT-002

La consulta general conserva el área original de entrega y requiere la operación autorizada y cobertura aún vigente, incluso al retirar el área. La consulta personal conserva su contrato independiente. El traslado no modifica originales ni concede acceso al destino.

## 3.6 · RN-RESP-016

Una devolución confirmada sin emisión muestra una única custodia cerrada, estado «Cerrada sin emisión» e historial con devolución. Filtros de búsqueda y custodia se aplican juntos desde página uno, incluso si llegan respuestas invertidas. El PDF conserva la imagen del modelo y las emisiones previas.

## Etapa 3.7 · Rendimiento y costos

El listado sin texto conserva opciones, visibilidad por área de entrega, filtros y totales sin resolver la marca que solo requieren el detalle y la búsqueda.

[Expediente de 3.7](../auditorias/etapa-3-7-rendimiento-costos.md).

## CAL-012 · Accesibilidad transversal

Distinguir las tablas personal, general y de versiones. Mantener visible el nombre accesible completo al recuperar una versión. [Criterios y límites](../calidad/spec.md).
