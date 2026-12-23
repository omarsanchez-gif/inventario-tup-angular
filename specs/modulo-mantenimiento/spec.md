# Mantenimiento de equipos

**3.3.5 · Cambio de titular.** DEC-MIG-028 conserva fecha, franja, reserva, plantilla y actividades. Invalida el enlace, registra la respuesta anterior y exige otra confirmación personal. Operador con Ver y Registrar de Mantenimiento además de Ver y Asignar de Activos confirma viabilidad antes de un cambio físico o con avances. Si no puede confirmarla, conservar la situación anterior. Solo un aviso por cambio confirmado a persona elegible. Sin reenvío por incertidumbre. Conservar el programador y todos los cierres y hallazgos.

**Etapas 1 a 14 verificadas en staging al 16 de diciembre de 2026.** [Historial en Activos y ciclo completo](pruebas.md#verificación-de-la-etapa-14-en-staging) · [Mis mantenimientos](pruebas.md#verificación-de-la-etapa-13-en-staging) · [Aviso de conclusión](pruebas.md#verificación-de-la-etapa-12-en-staging) · [Cierre y hallazgos](pruebas.md#verificación-de-la-etapa-11-en-staging) · [Invitación y respuesta](pruebas.md#verificación-de-la-etapa-10-en-staging) · [Recepción en Gmail](pruebas.md#recepción-en-gmail) · [Horarios y cupos](pruebas.md#verificación-de-la-etapa-8-en-staging) · [PDF](pruebas.md#verificación-de-la-etapa-7-en-staging) · [Plantilla](pruebas.md#verificación-de-la-etapa-6-en-staging) · [Pruebas de la etapa 5](pruebas.md#verificación-de-la-etapa-5-en-staging) · [Elegibilidad](pruebas.md#verificación-de-la-etapa-1-en-staging) · [Permisos](pruebas.md#verificación-de-la-etapa-2-en-staging) · [Programación](pruebas.md#verificación-de-la-etapa-3-en-staging) · [Consulta general](pruebas.md#verificación-de-la-etapa-4-en-staging).

## Etapa 1. Identificar computadoras

**RN-MAN-001. Elegibilidad.** Una computadora es elegible si pertenece al inventario activo y su modelo referencia la categoría institucional designada. Sistemas identificó la categoría existente «Computadora» en staging. El servidor usa el identificador estable configurado en cada entorno. Un cambio de nombre mantiene la elegibilidad. Una categoría nueva con el mismo nombre tiene otra identidad. La custodia, el destinatario y la obligación de responsiva son independientes.

**RN-MAN-002. Consulta.** En Activos, «Solo equipos para mantenimiento» filtra el conjunto autorizado completo antes de calcular total y página. Se combina con búsqueda y área. La ficha muestra «Elegible», «No elegible» o «Por verificar» si faltan referencias necesarias. Histórico queda fuera de la selección y sus fichas indican «No elegible». La lectura utiliza el permiso Ver de Activos y las áreas vigentes en el servidor. La etapa termina en la identificación del equipo.

## Actividades aprobadas para la etapa 5

1. Limpiar la pantalla, el teclado, el mouse y la carcasa.
2. Revisar los cables, los conectores y los puertos.
3. Revisar el espacio libre y el estado de salud del disco.
4. Verificar la optimización programada del SSD o disco mecánico y el resultado de la última ejecución.
5. Actualizar el sistema operativo.
6. Revisar los programas que se ejecutan al iniciar el equipo.
7. Comprobar que Office LTSC esté activado.
8. Verificar la red y los periféricos utilizados.
9. Comprobar el arranque y la respuesta de las aplicaciones de uso habitual.

## Etapa 2. Permisos y navegación

**RN-MAN-003. Permisos en Usuarios.** El administrador gestiona cuatro permisos en el apartado Mantenimiento. «Ver propios» corresponde al custodio, incluso sin áreas. «Ver generales» usa las áreas ya asignadas al usuario. «Programar» y «Registrar mantenimiento» son independientes entre sí y requieren Ver generales. Registrar comprende en las etapas siguientes la captura de las actividades y el cierre de la visita. Al quitar Ver generales se retiran ambas acciones y se conserva Ver propios. El administrador tiene acceso por rol. Un usuario ordinario parte sin acceso.

**RN-MAN-004. Menú.** El grupo Mantenimiento del sidebar muestra «Mis mantenimientos» y «Ver mantenimientos generales» según el permiso de lectura de cada opción. Al revalidar la sesión se retiran las opciones revocadas y se oculta un grupo vacío. Las opciones se habilitan al entregar las etapas 4 y 13 respectivamente para la consulta general y personal.

## Etapa 3. Programar y reprogramar visitas

**RN-MAN-005. Selección del equipo.** En Mantenimiento → Programar mantenimiento se seleccionan las computadoras del listado. Se puede buscar por placa o nombre. La ficha de un activo elegible ofrece un acceso a la misma pantalla. El permiso Programar habilita esta operación aun cuando el operador carezca de Ver en Activos. El servidor exige perfil activo y permiso canónico, comprueba el área actual y verifica la categoría institucional del modelo y el inventario activo. Los equipos sin custodio se programan por su propia placa y área. Un bien ajeno, archivado o de otra categoría recibe la misma respuesta de equipo no disponible.

**RN-MAN-006. Agenda.** La primera visita se programa para un día de hoy en adelante, según la fecha de Cancún. Hay una sola visita programada por equipo. Reprogramar cambia la fecha o la franja de esa misma visita, incluso si la fecha anterior ya pasó. El servidor registra el área, la identidad de custodia disponible, el operador y las fechas anterior y nueva. Vuelve a comprobar los permisos y la elegibilidad en cada operación. La versión impide sobrescribir un cambio concurrente y el identificador de solicitud permite repetir un envío sin duplicarlo. Las consultas generales y personales pertenecen a las etapas 4 y 13.

## Etapa 4. Ver mantenimientos generales

**RN-MAN-007. Cobertura.** Ver generales permite consultar las visitas programadas de computadoras elegibles. El administrador consulta todas las áreas y el usuario consulta las áreas vigentes de su perfil. La visita sigue al área **actual del activo** desde la siguiente consulta, aunque se haya programado en otra. El cambio conserva la fecha y el registro de programación. Un usuario sin cobertura ve un aviso. Ver propios, Programar y el acceso a Activos tienen finalidades independientes.

**RN-MAN-008. Listado.** Mantenimiento → Ver mantenimientos generales muestra fecha programada, placa, nombre del equipo, área y custodio actual. Un equipo compartido indica «Sin custodio registrado». Se incluyen las visitas programadas cuya fecha ya pasó. Se ordenan por fecha ascendente, franja y placa. La búsqueda automática abarca los valores visibles. El filtro de área se combina con la búsqueda antes de paginar de diez en diez. Al cambiar la cobertura se retiran los resultados anteriores. La consulta es de solo lectura.

## Selección múltiple para programar visitas

**RN-MAN-009. Selección.** La pantalla abre una lista de computadoras elegibles del área actual, con o sin custodio, y muestra placa, nombre, área, custodio y próxima visita. La búsqueda, el filtro de área y el de situación (todas, sin visita programada o con visita programada) se aplican antes de paginar. Las casillas conservan la selección al filtrar o cambiar de página. La casilla de cabecera afecta solo a la página visible. La ficha de Activos abre el listado en la placa del equipo.

**RN-MAN-010. Confirmación.** El contador refleja la selección completa. Programar aplica a los elegidos sin cita y Reprogramar a quienes ya tienen una. El diálogo identifica las placas de esa acción y permite confirmar una fecha y, cuando corresponda, una franja común. Cada bien conserva su visita y su historial. Cada escritura vuelve a validar permiso, elegibilidad, área elegida y versión. Un conflicto deja intacta la visita modificada por otro operador. El resultado distingue éxitos y pendientes por placa. Un reintento de la misma operación y fecha conserva el identificador por equipo. Al cambiar sesión o cobertura se borra la selección.

## Etapa 5. Registrar las actividades de una visita

**RN-MAN-011. Captura por visita.** En Ver mantenimientos generales, el administrador o el usuario activo con Ver generales y Registrar en el área actual del equipo puede abrir las actividades de la plantilla de una visita programada. Cada actividad admite Pendiente, Realizada o No aplica. La observación es opcional salvo para No aplica, que exige explicar el motivo. Una visita anterior a este incremento comienza con las nueve pendientes. Se pueden guardar avances y corregirlos en la misma visita, incluso en equipos compartidos. Completar la lista mantiene la visita abierta.

**RN-MAN-012. Integridad.** La captura tiene su propia versión. Reprogramar conserva todas las respuestas. Cada guardado valida de nuevo el permiso canónico, la cobertura del área actual, la elegibilidad y la referencia vigente a la visita. Ante un traslado o una edición concurrente del registro, se pide consultar de nuevo. Repetir una solicitud confirmada conserva una sola escritura y el mismo evento. El servidor registra el operador y la hora. El cierre y seguimiento se rigen por RN-MAN-026 a RN-MAN-028.

## Etapa 6. Plantilla configurable

**RN-MAN-013. Administración.** En Configuraciones → Plantilla de mantenimiento solo Administración activa puede ver la plantilla vigente, editar y guardar un borrador compartido, revisarlo con datos ficticios y confirmar su publicación. Se requieren el título de las propiedades del PDF y los dos rótulos de firma. La identidad gráfica se configura según RN-MAN-046. Son opcionales los dos logotipos, instrucciones, constancia de recepción y pie. Se pueden agregar, modificar, ordenar y quitar actividades. Como límite técnico se admiten de 1 a 30, con identificadores estables y textos únicos de hasta 240 caracteres. El servidor valida los campos y convierte cada logotipo estático PNG, JPEG o WebP de hasta 1 MiB y 12 megapíxeles a PNG de hasta 160 KiB. El historial identifica versión, fecha y autor. Recuperar una versión abre una copia editable y solo una publicación explícita cambia la vigente. Un conflicto de revisión exige recargar. La vista previa es ilustrativa. El PDF y la impresión corresponden a la etapa 7.

**RN-MAN-014. Permanencia por visita.** La versión inicial contiene las nueve actividades oficiales. Se aplica a las visitas anteriores y en ausencia de una publicación. Cada visita nueva, incluso en grupo, conserva la versión vigente en su transacción de alta. Reprogramar y registrar avances respetan esa misma versión, sus textos, orden y respuestas. La publicación afecta exclusivamente a altas posteriores. El servidor exige la lista exacta de identificadores de la visita, conserva RN-MAN-011 y RN-MAN-012 y rechaza referencias rotas. No se migran documentos anteriores.

## Etapa 7. Hoja de mantenimiento en PDF

**RN-MAN-015. Acceso y generación.** En Ver mantenimientos generales, junto al registro de actividades, el icono de documento permite generar el PDF de la visita. Lo usan Administración y los usuarios activos con Ver generales y Registrar mantenimiento en el área actual del equipo. Cada solicitud verifica el perfil canónico, área, elegibilidad, vínculo y fecha de la visita programada. Un traslado o cambio de fecha desde la consulta exige actualizar la agenda. El servidor toma la plantilla completa de la versión fijada al programar. La inicial rige para versión 0 o ausente. Una referencia rota impide generar. Un borrador o publicación posterior nunca sustituye esa versión.

**RN-MAN-016. Impresión para firmas.** La hoja tamaño carta muestra los logotipos configurados según RN-MAN-046, instrucciones, placa, equipo, área y custodio actuales, fecha programada y todas las actividades en el orden de la visita. Si falta custodio se indica «Sin custodio registrado». Fecha realizada, observaciones y firmas quedan en blanco para completar a mano, aunque exista avance digital. Se respetan la constancia, rótulos de ambas firmas y pie configurados. Si la lista requiere más hojas se repiten la identificación del equipo y los encabezados, sin partir filas, con numeración de páginas y ambas firmas juntas al final. El diálogo permite ver, descargar e imprimir el mismo PDF sin envío automático a impresora. Cerrar, salir o perder autorización retira la vista y descarta respuestas tardías. Generar o volver a imprimir no guarda archivos, no modifica la visita ni consume folios. Quedan fuera horarios, avisos y cierre.

## Etapa 8. Horario semanal y cupos

**RN-MAN-017. Horario institucional.** Solo Administración activa gestiona Configuraciones → Horarios de mantenimiento. El horario semanal se expresa en hora local de Cancún, de lunes a domingo, con una o varias franjas por día habilitado. Cada franja tiene inicio, fin del mismo día y cupo entero positivo. Los límites técnicos son 336 franjas semanales y 9999 equipos por franja. No se permiten duplicados ni traslapes. Se admiten intervalos contiguos. Guardar exige al menos una franja, valida la revisión vigente y conserva autor y fecha del cambio. Las visitas existentes conservan sus horarios. Los días sin franjas quedan cerrados al configurar el horario.

**RN-MAN-018. Disponibilidad y reserva.** Hasta el primer guardado se mantiene la agenda por fecha. Una vez configurado, Programar y Reprogramar exigen franja vigente y disponible de ese día. Quien tiene Programar consulta la disponibilidad agregada, sin conocer los equipos de otras áreas. Cada computadora ocupa un cupo global por fecha y franja, incluso en selección múltiple. El diálogo bloquea una selección superior a los cupos libres y los horarios ya iniciados. Se admite cambiar de franja en la misma fecha o asignarla a una visita previa sin horario. Las visitas antiguas sin franja no ocupan cupos. La agenda general, selección y hoja de campo muestran la franja cuando exista.

**RN-MAN-019. Integridad.** El servidor comprueba el perfil, el área actual, elegibilidad, fecha de Cancún, versión de visita, revisión del horario y disponibilidad. Reservar y liberar el cupo anterior ocurren junto a la actualización de visita y evento en una sola transacción por equipo. Si falla, se conserva la cita anterior. Los cambios semanales no liberan cupos ya ocupados. Se considera la ocupación concurrente de intervalos previos que se solapen y se impiden nuevas altas por encima del límite. Se conservan la plantilla, los avances, el reintento idempotente y los resultados por placa de RN-MAN-010. No se habilitan correos, aceptación, cierre ni otras etapas.

## Etapa 9. Aviso de programación por correo

**RN-MAN-020. Destinatario y contenido.** Al confirmar la programación o reprogramación se prepara un aviso por computadora para quien la tenga en custodia en ese momento. El servidor comprueba la asignación vigente del activo, la custodia abierta y el perfil activo en Usuarios. Solo admite una dirección del dominio institucional. Cualquier usuario activo con correo institucional puede recibir avisos de Inventario por los equipos que custodia, incluso sin áreas ni permisos de Mantenimiento. Los avisos institucionales se rigen por RN-MAN-021, RN-MAN-029 a RN-MAN-031, RN-MAN-041 y RN-MAN-043. El mensaje identifica la acción, la placa, el nombre del equipo, la fecha y la franja estimada en hora de Cancún. Si la visita tiene solo fecha, lo indica sin inventar un horario. Se omiten datos de otras personas, observaciones y archivos. El asunto y el cuerpo identifican el aviso como «Invitación de mantenimiento» e indican si la visita se programó o reprogramó. El botón «Revisar y responder» y el enlace de texto abren la misma invitación en Inventario. El correo indica expresamente que para cambiar el horario hay que entrar al sistema con la cuenta institucional y confirmar ahí la nueva opción. Abrir el correo o el enlace nunca modifica la cita.

**RN-MAN-021. Reserva y aviso.** Se conservan las validaciones de Programar, el área actual, elegibilidad, revisión y cupos. El evento de cada solicitud reserva el aviso en la misma transacción que la visita. El envío al proveedor se ejecuta fuera de esa transacción. La repetición de una solicitud confirmada recupera su resultado sin volver a notificar. Una solicitud rechazada no produce avisos. La falta de custodia, un perfil inactivo o sin correo válido y la indisponibilidad del canal de envío no impiden agendar. Un error del proveedor posterior a la reserva no altera la visita. Los emuladores y la prueba sin credenciales simulan sin contactar un proveedor. En staging se autoriza mantener el envío institucional de invitaciones y respuestas. Los avisos de conclusión se habilitan por separado conforme a RN-MAN-043. Los datos de prueba quedan fuera de la entrega institucional. Para validar MAN-042 se autorizaron solo una invitación ficticia y su aceptación dirigidas a `inventario@tecplayacar.edu.mx`. La configuración incompleta bloquea la salida del correo.

**RN-MAN-022. Resultado por placa.** Programar mantenimiento presenta por separado el resultado de la agenda y el aviso para cada equipo confirmado. Distingue simulación, ausencia de custodio, destinatario no disponible, canal deshabilitado, procesamiento, aceptación por el servicio, fallo y resultado incierto. Un evento anterior sin metadatos conserva su estado desconocido. La interfaz nunca interpreta aceptación por el servicio como recepción en la bandeja. No recibe direcciones ni cuerpos de correo. Los resultados se retiran al iniciar otro guardado o perder sesión, permiso o cobertura. La respuesta del custodio es independiente del resultado del transporte. El cierre y sus avisos corresponden a etapas posteriores.

## Etapa 10. Responder a la invitación

**RN-MAN-023. Acceso personal.** Programar o reprogramar desde Sistemas genera una nueva referencia aleatoria por visita con destinatario válido. El correo ofrece «Revisar y responder» y un enlace de texto. Al abrirlo se solicita la sesión institucional si hace falta y se regresa únicamente a esa invitación. La apertura y las vistas previas de correo nunca confirman. Solo el usuario activo identificado en la entrega vigente y en la visita puede consultar placa, equipo, cita y respuesta, incluso sin áreas ni permisos. Administración no puede responder por otra persona. Una devolución, una nueva entrega incluso al mismo usuario, la pérdida de elegibilidad o la reprogramación por Sistemas invalidan el acceso anterior. No hay listado personal en esta etapa.

**RN-MAN-024. Una respuesta.** Antes de iniciar la franja en Cancún, o hasta terminar el día si la cita solo tiene fecha, el custodio puede aceptar la cita o confirmar directamente un cambio. Abrir, consultar, cancelar el diálogo o no responder conserva la reserva. Se admite una fecha futura con franja disponible, incluido un horario posterior en el día actual. Sin horario semanal se elige una fecha posterior a hoy. Se excluyen el turno actual, los ya iniciados y los llenos. El servidor revalida la revisión y traslada el cupo de forma atómica según RN-MAN-019. Una aceptación conserva el cupo original. La visita sigue programada, con su plantilla y avances. La respuesta se comunica a quien programó la invitación conforme a RN-MAN-041.

**RN-MAN-025. Concurrencia y seguimiento.** La primera confirmación consume la invitación e incrementa la versión de agenda. Repetir la misma respuesta conserva un único evento, otra respuesta no la reemplaza. La reapertura válida muestra la cita confirmada en solo lectura. Un conflicto de cupo deja intacta la cita anterior. Ver mantenimientos generales muestra la respuesta de la invitación vigente en el área actual. Distingue pendiente, aceptada, cambio confirmado y sin invitación. Una nueva programación por Sistemas sustituye la invitación anterior y conserva el historial. Las citas previas no requieren migración.

## Etapa 11. Cierre y seguimiento de hallazgos

**RN-MAN-026. Mantenimiento realizado.** En Ver mantenimientos generales, el administrador o quien tenga Ver generales y Registrar en el área actual del equipo puede confirmar el cierre desde Acciones. Se exige una visita programada vigente de una computadora elegible y que todas las actividades de su plantilla estén guardadas como Realizada o No aplica con motivo. Si hay pendientes se indica cuántas y se ofrece volver a la captura. Cuando no existe registro previo también se puede confirmar la lista completa y el cierre en una misma operación según RN-MAN-042. El técnico es quien confirma, identificado por el servidor. Fecha de realización obligatoria hasta hoy en Cancún, observaciones generales opcionales. Se admite equipo sin custodio o sin respuesta a la invitación. Cancelar no guarda cambios.

**RN-MAN-027. Seguimiento.** Se pueden incluir de cero a treinta hallazgos con descripción al cerrar. Cada uno queda pendiente sin bloquear el cierre. Se resuelve individualmente con nota obligatoria, operador y fecha de servidor, sin reabrir ni cambiar los demás. Descripciones, observaciones y notas admiten hasta 1000 caracteres cada una. El cierre conserva el equipo, área, custodio y técnico de ese momento, las actividades y su versión de plantilla. Ver generales permite consultar el detalle en el área donde se hizo el mantenimiento y Registrar permite resolver allí. Un traslado no transfiere el acceso. En la consulta general se alterna entre programadas, realizadas y realizadas con hallazgos pendientes, con búsqueda, área y paginación. Las realizadas se ordenan por fecha real descendente.

**RN-MAN-028. Integridad.** El cierre definitivo valida agenda y versión de actividades. Retira el vínculo de agenda del activo y libera su reserva en la misma transacción. Invalida la invitación y permite programar una nueva visita independiente. Conserva la evidencia de la cita y no admite recapturas. Cada cierre y solución verifica autorización, área y versión, deja un evento y tolera la repetición exacta sin duplicarse. Una operación en conflicto no sobrescribe cambios.

## Etapa 12. Aviso de conclusión

**RN-MAN-029. Destinatario y contenido.** Al confirmar «Mantenimiento realizado», el servidor identifica al custodio vigente en la transacción de cierre, aunque haya cambiado desde la cita. Debe ser usuario activo con correo institucional válido, incluso sin áreas ni permisos de Mantenimiento. Solo se comunican placa, equipo, fecha real y observaciones generales del cierre o «Sin observaciones». Se excluyen notas por actividad, hallazgos, soluciones, identidades, adjuntos y enlaces de invitación.

**RN-MAN-030. Un solo intento.** El cierre conserva sus garantías de RN-MAN-028. Solo la operación que lo confirma puede iniciar un envío después del commit. Consultar, repetir la solicitud, resolver hallazgos o perder una carrera de versiones no origina otro intento. La ausencia de custodia o correo válido y el fallo o incertidumbre del servicio conservan el cierre. La aceptación del proveedor no acredita la recepción. Rige el canal institucional de [Integraciones](../integraciones.md) para ambos tipos de cierre.

**RN-MAN-031. Información al operador.** Antes de confirmar, el diálogo advierte qué observaciones recibe el custodio. Al cerrar y en el detalle de Realizadas se comunica el resultado del aviso sin exponer la dirección, bajo los mismos permisos y área del cierre. Cierres anteriores sin estado muestran «Sin registro del aviso» y no se reenvían. La consulta personal corresponde a la etapa 13.

## Etapa 13. Mis mantenimientos

**RN-MAN-032. Consulta personal.** En Mantenimiento → Mis mantenimientos el servidor exige sesión institucional autorizada y un único perfil activo vinculado al UID con rol coincidente y Ver propios (`misMantenimientos.ver`, incluido por rol para Administración). Siempre se limita a la persona autenticada, incluso para administradores. No se necesitan áreas, Ver generales ni Activos. Ver generales por sí solo no habilita la consulta personal. El cliente no elige persona, visita, activo o área.

**RN-MAN-033. Programadas.** La cita corresponde al custodio actual de la computadora elegible con visita vinculada y entrega abierta. Tras devolución deja de aparecer y tras reasignación la ve el nuevo custodio. Se muestran fecha, franja en hora de Cancún cuando exista, placa, equipo y respuesta propia. Solo una invitación pendiente, vigente y dirigida a esa misma persona y entrega ofrece «Revisar y responder». Se reutiliza el flujo de RN-MAN-023 a RN-MAN-025 con validación independiente al abrir y confirmar. Sin invitación válida se conserva la cita sin enlace ni respuesta de otra custodia.

**RN-MAN-034. Realizadas.** Se conserva la identidad del custodio y su entrega en la transacción de cierre, aunque sean distintas a las de programación. Solo esa persona conserva la consulta después de una devolución, traslado o reasignación. Se muestran placa, equipo, fecha realizada y observaciones generales del cierre o «Sin observaciones». Los cierres sin titular verificable, incluidos los anteriores con solo nombre o datos de la cita, se omiten. No se reconstruye ni migra el pasado.

**RN-MAN-035. Presentación y privacidad.** Vista inicial Programadas por fecha ascendente y Realizadas por fecha real descendente. Búsqueda dinámica de datos visibles, páginas de diez, estados de carga, vacío y reintento, navegación accesible desde 320 px. Al perder sesión o permiso se limpian los resultados y se descartan respuestas tardías. No se exponen áreas, identidades, notas por actividad, hallazgos, datos técnicos, acciones administrativas ni PDF de campo. La consulta no modifica reservas, respuestas ni avisos.

## Etapa 14. Historial en Activos

**RN-MAN-036. Acceso desde la ficha.** Administración o un usuario activo con Ver Activos y Ver generales puede consultar el historial desde Inventario activo e Histórico. Se exige la cobertura actual del activo para abrir la ficha y, adicionalmente, la del área de realización de cada cierre antes de contar o paginar. Un traslado por sí solo no concede acceso a cierres anteriores. Ver propios sigue limitado a Mis mantenimientos. No se requiere Registrar.

**RN-MAN-037. Información por activo.** El historial sigue al identificador del bien aunque cambie de custodio, de categoría o se archive. Se muestra primero la visita programada vinculada, con fecha y franja si existe, solo para una computadora elegible. Los cierres autorizados se conservan incluso sin custodio, ordenados por fecha realizada descendente, con diez por página. Incluyen fecha real, técnico, área de realización, observaciones generales o «Sin observaciones» y resumen actualizado de hallazgos. Se excluyen identidades de custodios, invitaciones, datos de envío, notas internas y detalle de hallazgos.

**RN-MAN-038. Continuidad.** La reprogramación sustituye la fecha y franja visibles. Tras cerrar, la misma visita aparece una sola vez en realizadas. Una solución actualiza el resumen al volver a consultar y una nueva programación conserva los cierres anteriores. Consultar nunca modifica agenda, cupos, visitas, eventos ni correo.

**RN-MAN-039. Presentación.** El apartado «Historial de mantenimiento» se abre a demanda en la ficha y es de solo lectura. Distingue carga, ausencia de resultados, error con reintento y paginación. Debe poder utilizarse desde 320 px y con teclado. Al salir de la ficha o cambiar de sesión, cobertura o permisos se descarta la información anterior y cualquier respuesta tardía.

## Integración de los avisos de invitación y respuesta

**RN-MAN-040. Invitación.** Al programar y reprogramar rige RN-MAN-020. El correo ofrece un único acceso a la invitación dentro de Inventario, en texto y HTML. Los cambios de horario solo se confirman en el sistema mediante RN-MAN-023 y RN-MAN-024. Ningún enlace ejecuta una acción al abrirse.

**RN-MAN-041. Aviso de respuesta.** Al aceptar la cita o confirmar un cambio de horario en Inventario, la agenda se actualiza y se reserva un único aviso para quien programó o reprogramó la invitación vigente. El servidor exige perfil activo único, correo institucional válido y Ver generales y Programar en el área actual, o Administración. Se comunican la placa, el equipo y la cita confirmada. Si cambió, se incluyen la cita anterior y la nueva con sus fechas y franjas estimadas en hora de Cancún o la indicación de que la hora está sin definir. No se reenvía la invitación ni se exponen correos, datos del custodio, notas o enlaces privados. No se notifica por una consulta, una cancelación del diálogo, un rechazo o una repetición. La falta de destinatario válido o un fallo de Gmail no deshacen la respuesta. El transporte se rige por [Integraciones](../integraciones.md).

[Evidencia del canal institucional en staging](pruebas.md#verificación-de-invitaciones-y-respuestas-en-staging).

## Cierre sin anomalías y correos institucionales

**RN-MAN-042. Confirmación sin anomalías.** En «Mantenimiento realizado» se ofrecen «Registrar actividades» y «Confirmar mantenimiento» solo si aún no hay captura. La segunda opción permite consultar la lista de la visita, elegir la fecha real hasta hoy en Cancún, añadir observaciones generales opcionales y confirmar explícitamente que se realizaron todas las actividades sin anomalías. Por defecto la declaración está desmarcada. Se muestra el alcance del aviso antes de cerrar. Cancelar, volver o abrir la lista no escribe. Si una tarea no se realizó, no aplica o hay alguna anomalía, se utiliza el registro detallado conforme a RN-MAN-026 y RN-MAN-027. Incluso si todas siguen pendientes, un avance guardado impide la confirmación en bloque.

El servidor comprueba el permiso, el área actual, la vigencia de la visita, ambas versiones y la ausencia de captura y hallazgos. Usa las actividades de la versión de plantilla de la visita, registra cada una como realizada sin nota individual, identifica al técnico y cierra en una sola transacción conforme a RN-MAN-028. Una captura concurrente se conserva. Repetir el mismo cierre no duplica eventos, libera un solo cupo y genera como máximo un aviso.

**RN-MAN-043. Presentación y entrega.** Los correos de programación, reprogramación, aceptación, cambio y conclusión comparten una plantilla HTML institucional adaptable a móvil y una alternativa de texto. Se distinguen el equipo, la placa, la fecha y el horario aplicable. Al cambiar se diferencian la cita anterior y la confirmada. Solo la invitación ofrece el enlace a Inventario. Se escapan los valores variables y se omiten imágenes externas, rastreo y adjuntos. El aviso de conclusión de ambas modalidades se activa en staging para el custodio vigente bajo RN-MAN-029 a RN-MAN-031. Se conservan las reglas de acceso, destinatarios y un solo intento de envío. No se reenvían cierres anteriores.

[Verificación de RN-MAN-042 y RN-MAN-043 en staging](pruebas.md#verificación-del-cierre-sin-anomalías-y-correos-html-en-staging).

## Correcciones generales · Etapa 4

**RN-MAN-044. Acceso a Programar mantenimiento.** En el encabezado de Ver mantenimientos generales, un enlace con apariencia de botón principal lleva a `/mantenimiento/programar` sin filtros ni selección previa. Está disponible incluso con la lista vacía. El acceso y la opción del menú se muestran al administrador o a quien tenga Programar con Ver generales. Se retiran al perder el permiso y la ruta mantiene su protección. Ver generales o Registrar por sí solos no habilitan la programación. Se conserva la validación del área en el servidor.

El menú, el acceso, la página y el título del navegador usan «Programar mantenimiento». Los diálogos distinguen «Programar mantenimiento» y «Reprogramar mantenimiento». Desde Activos se conserva el enlace «Programar o reprogramar mantenimiento» con la placa como filtro. Navegar no crea visitas, reserva cupos ni envía correos. [Verificación de MAN-046](pruebas.md#acceso-a-programar-mantenimiento).

## Correcciones generales · Etapa 5

**RN-MAN-045. Notificación al programar.** Al terminar una programación o reprogramación, mostrar en la misma página el resultado del último guardado según RN-MAN-010 y RN-MAN-022. Para un equipo con `avisoCorreo` igual a `aceptado`, destacar «Invitación enviada» con el estilo de éxito compartido, la placa, la operación, la fecha y la franja si se asignó. Indica que el servicio aceptó el envío. La recepción en bandeja y la respuesta del custodio se comprueban por separado.

En lotes, reservar el éxito global para todos los equipos confirmados con envío aceptado. Separar el número de visitas confirmadas del número de invitaciones enviadas y mantener el resultado por placa. Cuando falta un envío o una confirmación, indicar el motivo o el estado disponible sin presentar el lote como exitoso. Los fallos de correo conservan la cita. El aviso debe ser visible tras cerrar el diálogo, accesible a 320 px y anunciado como estado. No inicia envíos, no cambia permisos y no altera los avisos de cierre. [Verificación de MAN-047](pruebas.md#notificación-de-invitación-enviada).

## Correcciones generales · Etapa 6

**RN-MAN-046. Formato de campo.** Conforme al boceto Placa.pdf, el encabezado de la muestra y del PDF solo contiene los logotipos opcionales de institución a la izquierda y unidad responsable a la derecha. Administración puede cargar, sustituir o retirar cada uno por separado. Se respeta su proporción y posición incluso si falta el otro. No se incorporan imágenes del boceto ni se generan sustitutos. Los nombres de institución y unidad dejan de solicitarse e imprimirse. El título queda en las propiedades del documento. Los borradores y versiones anteriores conservan sus imágenes y demás contenido, sin modificar documentos históricos.

En carta vertical, placa y fecha programada comparten una línea sobre los datos de horario si existe, equipo, área del activo y custodio. La fecha realizada se completa a mano. La tabla de dos columnas iguales lleva cabecera azul petróleo, actividades numeradas desde 01 con su texto y observaciones en blanco. Las nueve oficiales con datos habituales caben en una hoja. Debe haber espacio para firmar como responsable y custodio, respetando los rótulos personalizados. En varias hojas se repiten logotipos y datos de visita, se numeran las páginas y se conservan las filas y las firmas completas. Rigen RN-MAN-013 a RN-MAN-016.

[Verificación de MAN-048](pruebas.md#hoja-de-campo-con-dos-logotipos).

## Correcciones generales · Etapa 7

**RN-MAN-047. Confirmación de mantenimiento.** En Ver mantenimientos generales, el diálogo de cierre utiliza el ancho normal de AppDialog y resume equipo, placa, área y cita. Conserva la fecha real, las observaciones opcionales y un aviso breve que distingue los datos del correo de las notas internas. Sin captura, la lista de la visita se puede desplegar y la declaración de realización sin anomalías empieza desmarcada. Se indica cuándo usar «Registrar actividades». Con avances pendientes se muestra cuántos faltan y se permite completar el registro. Con la lista completa se conserva el cierre detallado con hallazgos internos opcionales y se advierte que las actividades quedarán en solo lectura.

Se conservan la navegación por teclado, los controles desde 320 px, la cancelación sin escritura y las garantías de RN-MAN-026 a RN-MAN-032 y RN-MAN-042. El aviso posterior al cierre y el detalle de visitas realizadas quedan fuera de esta corrección.

[Verificación de MAN-049](pruebas.md#confirmación-de-mantenimiento).

## Correcciones generales · Etapa 8

**RN-MAN-048. Aviso de cierre.** En Ver mantenimientos generales, cuando el servidor confirma el cierre rápido o detallado, el diálogo se cierra y la agenda muestra «Mantenimiento realizado correctamente» con el estilo verde de éxito compartido, icono, placa, fecha realizada y una indicación para consultar Realizadas. El resultado del correo se informa por separado según RN-MAN-030 y RN-MAN-031. La falta de custodio o un fallo de correo conservan el éxito del cierre. La aceptación del envío no acredita la recepción.

El aviso se anuncia como estado, se trae a la vista desde 320 px y permanece al actualizarse la agenda tras el cierre. Se retira al cambiar de vista, iniciar otra acción sobre una visita o perder sesión, permisos o cobertura. Cancelar, guardar avances, resolver hallazgos, una solicitud pendiente, un error, un conflicto o una respuesta fuera de contexto nunca producen esta confirmación. Se conservan los contratos de cierre y de envío.

[Verificación de MAN-050](pruebas.md#aviso-de-mantenimiento-realizado).

## Correcciones generales · Etapa 9

**RN-MAN-049. Detalle del mantenimiento.** En Realizadas y Con hallazgos pendientes de Ver mantenimientos generales, abrir desde Acciones un AppDialog de ancho normal. Identificar el equipo con la placa, nombre, área de realización y cita programada con su franja cuando exista. Distinguir la fecha realizada, el técnico y el custodio al cierre. Mostrar observaciones o «Sin observaciones» y el resultado del correo sin revelar la dirección. Todos los datos proceden de la visita cerrada y del detalle autorizado.

Mostrar los hallazgos sin exigir abrir la lista de actividades. Si no existen, indicar «Sin hallazgos». En otro caso, resumir los pendientes y resueltos por separado y distinguir por texto el estado de cada hallazgo, conservando su número, descripción y, cuando corresponda, solución, autor y fecha. Mantener la resolución individual con nota obligatoria y actualizar el resumen al guardar. Conservar las reglas de RN-MAN-027, RN-MAN-028 y RN-MAN-031.

Las actividades se muestran plegadas al abrir, con totales de realizadas y no aplicables. El panel desplegable conserva el orden y los textos de la plantilla de la visita, el resultado de cada actividad y sus notas o motivos. Admitir teclado, textos largos y lectura desde 320 px. Consultar, desplegar o cancelar no escribe, reabre ni reenvía avisos.

[Criterio y evidencia de MAN-051](pruebas.md#detalle-del-mantenimiento).

## Etapa 3.5 · AUD-FUN-001 y AUD-DAT-002

Programadas sigue el área actual. Por regularizar identifica reservas anteriores con vínculo recíproco válido cuyo activo esté archivado o fuera de la categoría. No permite captura ni cierre ordinario en ese estado. Sistemas puede cancelar con Ver generales y Programar, además de Registrar si hay avances. Administración conserva acceso. Motivo obligatorio. Se preservan captura, respuesta anterior y evidencia. Se invalida la invitación y se libera una sola reserva en la misma transacción. No se genera correo de cancelación. Los cierres conservan el territorio de realización.

## Etapa 3.7 · Rendimiento y costos

El selector de computadoras conserva categoría configurada, autorización y filtros. La reutilización de referencias se limita al contexto verificado de Activos.

[Expediente de 3.7](../auditorias/etapa-3-7-rendimiento-costos.md).

## CAL-012 · Accesibilidad transversal

Identificar tablas de programación, generales y personales. El texto del botón para recuperar borradores identifica la versión. Permitir ajuste del acceso a programar al ampliar el texto. [Criterios y límites](../calidad/spec.md).
