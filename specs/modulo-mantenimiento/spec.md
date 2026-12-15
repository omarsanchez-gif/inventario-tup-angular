# Mantenimiento de equipos

**Etapas 1 a 9 verificadas en staging al 15 de diciembre de 2026.** [Recepción en Gmail](pruebas.md#recepción-en-gmail) · [Horarios y cupos](pruebas.md#verificación-de-la-etapa-8-en-staging) · [PDF](pruebas.md#verificación-de-la-etapa-7-en-staging) · [Plantilla](pruebas.md#verificación-de-la-etapa-6-en-staging) · [Pruebas de la etapa 5](pruebas.md#verificación-de-la-etapa-5-en-staging) · [Elegibilidad](pruebas.md#verificación-de-la-etapa-1-en-staging) · [Permisos](pruebas.md#verificación-de-la-etapa-2-en-staging) · [Programación](pruebas.md#verificación-de-la-etapa-3-en-staging) · [Consulta general](pruebas.md#verificación-de-la-etapa-4-en-staging).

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

**RN-MAN-004. Menú.** El grupo Mantenimiento del sidebar muestra «Mis mantenimientos» y «Ver mantenimientos generales» según el permiso de lectura de cada opción. Al revalidar la sesión se retiran las opciones revocadas y se oculta un grupo vacío. En esta etapa las opciones indican «Próximamente» y se presentan deshabilitadas. Las consultas se habilitarán al entregar las etapas 4 y 13.

## Etapa 3. Programar y reprogramar visitas

**RN-MAN-005. Selección del equipo.** En Mantenimiento → Programar visita se seleccionan las computadoras del listado. Se puede buscar por placa o nombre. La ficha de un activo elegible ofrece un acceso a la misma pantalla. El permiso Programar habilita esta operación aun cuando el operador carezca de Ver en Activos. El servidor exige perfil activo y permiso canónico, comprueba el área actual y verifica la categoría institucional del modelo y el inventario activo. Los equipos sin custodio se programan por su propia placa y área. Un bien ajeno, archivado o de otra categoría recibe la misma respuesta de equipo no disponible.

**RN-MAN-006. Agenda.** La primera visita se programa para un día de hoy en adelante, según la fecha de Cancún. Hay una sola visita programada por equipo. Reprogramar cambia la fecha o la franja de esa misma visita, incluso si la fecha anterior ya pasó. El servidor registra el área, la identidad de custodia disponible, el operador y las fechas anterior y nueva. Vuelve a comprobar los permisos y la elegibilidad en cada operación. La versión impide sobrescribir un cambio concurrente y el identificador de solicitud permite repetir un envío sin duplicarlo. Las consultas generales y personales pertenecen a las etapas 4 y 13.

## Etapa 4. Ver mantenimientos generales

**RN-MAN-007. Cobertura.** Ver generales permite consultar las visitas programadas de computadoras elegibles. El administrador consulta todas las áreas y el usuario consulta las áreas vigentes de su perfil. La visita sigue al área **actual del activo** desde la siguiente consulta, aunque se haya programado en otra. El cambio conserva la fecha y el registro de programación. Un usuario sin cobertura ve un aviso. Ver propios, Programar y el acceso a Activos tienen finalidades independientes.

**RN-MAN-008. Listado.** Mantenimiento → Ver mantenimientos generales muestra fecha programada, placa, nombre del equipo, área y custodio actual. Un equipo compartido indica «Sin custodio registrado». Se incluyen las visitas programadas cuya fecha ya pasó. Se ordenan por fecha ascendente, franja y placa. La búsqueda automática abarca los valores visibles. El filtro de área se combina con la búsqueda antes de paginar de diez en diez. Al cambiar la cobertura se retiran los resultados anteriores. La consulta es de solo lectura.

## Selección múltiple para programar visitas

**RN-MAN-009. Selección.** La pantalla abre una lista de computadoras elegibles del área actual, con o sin custodio, y muestra placa, nombre, área, custodio y próxima visita. La búsqueda, el filtro de área y el de situación (todas, sin visita programada o con visita programada) se aplican antes de paginar. Las casillas conservan la selección al filtrar o cambiar de página. La casilla de cabecera afecta solo a la página visible. La ficha de Activos abre el listado en la placa del equipo.

**RN-MAN-010. Confirmación.** El contador refleja la selección completa. Programar aplica a los elegidos sin cita y Reprogramar a quienes ya tienen una. El diálogo identifica las placas de esa acción y permite confirmar una fecha y, cuando corresponda, una franja común. Cada bien conserva su visita y su historial. Cada escritura vuelve a validar permiso, elegibilidad, área elegida y versión. Un conflicto deja intacta la visita modificada por otro operador. El resultado distingue éxitos y pendientes por placa. Un reintento de la misma operación y fecha conserva el identificador por equipo. Al cambiar sesión o cobertura se borra la selección.

## Etapa 5. Registrar las actividades de una visita

**RN-MAN-011. Captura por visita.** En Ver mantenimientos generales, el administrador o el usuario activo con Ver generales y Registrar en el área actual del equipo puede abrir las actividades de la plantilla de una visita programada. Cada actividad admite Pendiente, Realizada o No aplica. La observación es opcional salvo para No aplica, que exige explicar el motivo. Una visita anterior a este incremento comienza con las nueve pendientes. Se pueden guardar avances y corregirlos en la misma visita, incluso en equipos compartidos. Completar la lista mantiene la visita abierta.

**RN-MAN-012. Integridad.** La captura tiene su propia versión. Reprogramar conserva todas las respuestas. Cada guardado valida de nuevo el permiso canónico, la cobertura del área actual, la elegibilidad y la referencia vigente a la visita. Ante un traslado o una edición concurrente del registro, se pide consultar de nuevo. Repetir una solicitud confirmada conserva una sola escritura y el mismo evento. El servidor registra el operador y la hora. La etapa 11 definirá cierre y seguimiento.

## Etapa 6. Plantilla configurable

**RN-MAN-013. Administración.** En Configuraciones → Plantilla de mantenimiento solo Administración activa puede ver la plantilla vigente, editar y guardar un borrador compartido, revisarlo con datos ficticios y confirmar su publicación. Se requieren institución, unidad, título y dos rótulos de firma. Son opcionales los dos logotipos, instrucciones, constancia de recepción y pie. Se pueden agregar, modificar, ordenar y quitar actividades. Como límite técnico se admiten de 1 a 30, con identificadores estables y textos únicos de hasta 240 caracteres. El servidor valida los campos y convierte cada logotipo estático PNG, JPEG o WebP de hasta 1 MiB y 12 megapíxeles a PNG de hasta 160 KiB. El historial identifica versión, fecha y autor. Recuperar una versión abre una copia editable y solo una publicación explícita cambia la vigente. Un conflicto de revisión exige recargar. La vista previa es ilustrativa. El PDF y la impresión corresponden a la etapa 7.

**RN-MAN-014. Permanencia por visita.** La versión inicial contiene las nueve actividades oficiales. Se aplica a las visitas anteriores y en ausencia de una publicación. Cada visita nueva, incluso en grupo, conserva la versión vigente en su transacción de alta. Reprogramar y registrar avances respetan esa misma versión, sus textos, orden y respuestas. La publicación afecta exclusivamente a altas posteriores. El servidor exige la lista exacta de identificadores de la visita, conserva RN-MAN-011 y RN-MAN-012 y rechaza referencias rotas. No se migran documentos anteriores.

## Etapa 7. Hoja de mantenimiento en PDF

**RN-MAN-015. Acceso y generación.** En Ver mantenimientos generales, junto al registro de actividades, el icono de documento permite generar el PDF de la visita. Lo usan Administración y los usuarios activos con Ver generales y Registrar mantenimiento en el área actual del equipo. Cada solicitud verifica el perfil canónico, área, elegibilidad, vínculo y fecha de la visita programada. Un traslado o cambio de fecha desde la consulta exige actualizar la agenda. El servidor toma la plantilla completa de la versión fijada al programar. La inicial rige para versión 0 o ausente. Una referencia rota impide generar. Un borrador o publicación posterior nunca sustituye esa versión.

**RN-MAN-016. Impresión para firmas.** La hoja tamaño carta muestra la identidad institucional, los dos logotipos cuando existan, título, instrucciones, placa, equipo, área y custodio actuales, fecha programada y todas las actividades en el orden de la visita. Si falta custodio se indica «Sin custodio registrado». Fecha realizada, observaciones y firmas quedan en blanco para completar a mano, aunque exista avance digital. Se respetan la constancia, rótulos de ambas firmas y pie configurados. Si la lista requiere más hojas se repiten la identificación del equipo y los encabezados, sin partir filas, con numeración y ambas firmas juntas al final. El diálogo permite ver, descargar e imprimir el mismo PDF sin envío automático a impresora. Cerrar, salir o perder autorización retira la vista y descarta respuestas tardías. Generar o volver a imprimir no guarda archivos, no modifica la visita ni consume folios. Quedan fuera horarios, avisos y cierre.

## Etapa 8. Horario semanal y cupos

**RN-MAN-017. Horario institucional.** Solo Administración activa gestiona Configuraciones → Horarios de mantenimiento. El horario semanal se expresa en hora local de Cancún, de lunes a domingo, con una o varias franjas por día habilitado. Cada franja tiene inicio, fin del mismo día y cupo entero positivo. Los límites técnicos son 336 franjas semanales y 9999 equipos por franja. No se permiten duplicados ni traslapes. Se admiten intervalos contiguos. Guardar exige al menos una franja, valida la revisión vigente y conserva autor y fecha del cambio. Las visitas existentes conservan sus horarios. Los días sin franjas quedan cerrados al configurar el horario.

**RN-MAN-018. Disponibilidad y reserva.** Hasta el primer guardado se mantiene la agenda por fecha. Una vez configurado, Programar y Reprogramar exigen franja vigente y disponible de ese día. Quien tiene Programar consulta la disponibilidad agregada, sin conocer los equipos de otras áreas. Cada computadora ocupa un cupo global por fecha y franja, incluso en selección múltiple. El diálogo bloquea una selección superior a los cupos libres y los horarios ya iniciados. Se admite cambiar de franja en la misma fecha o asignarla a una visita previa sin horario. Las visitas antiguas sin franja no ocupan cupos. La agenda general, selección y hoja de campo muestran la franja cuando exista.

**RN-MAN-019. Integridad.** El servidor comprueba el perfil, el área actual, elegibilidad, fecha de Cancún, versión de visita, revisión del horario y disponibilidad. Reservar y liberar el cupo anterior ocurren junto a la actualización de visita y evento en una sola transacción por equipo. Si falla, se conserva la cita anterior. Los cambios semanales no liberan cupos ya ocupados. Se considera la ocupación concurrente de intervalos previos que se solapen y se impiden nuevas altas por encima del límite. Se conservan la plantilla, los avances, el reintento idempotente y los resultados por placa de RN-MAN-010. No se habilitan correos, aceptación, cierre ni otras etapas.

## Etapa 9. Aviso de programación por correo

**RN-MAN-020. Destinatario y contenido.** Al confirmar la programación o reprogramación se prepara un aviso por computadora para quien la tenga en custodia en ese momento. El servidor comprueba la asignación vigente del activo, la custodia abierta y el perfil activo en Usuarios. Solo admite una dirección del dominio institucional. Cualquier usuario activo con correo institucional puede recibir avisos de Inventario por los equipos que custodia, incluso sin áreas ni permisos de Mantenimiento. La restricción de pruebas de RN-MAN-021 sigue vigente en staging. El mensaje identifica la acción, la placa, el nombre del equipo, la fecha y la franja estimada en hora de Cancún. Si la visita tiene solo fecha, lo indica sin inventar un horario. Se omiten datos de otras personas, observaciones, enlaces, archivos y acciones de la etapa 10.

**RN-MAN-021. Reserva y aviso.** Se conservan las validaciones de Programar, el área actual, elegibilidad, revisión y cupos. El evento de cada solicitud reserva el aviso en la misma transacción que la visita. El envío al proveedor se ejecuta fuera de esa transacción. La repetición de una solicitud confirmada recupera su resultado sin volver a notificar. Una solicitud rechazada no produce avisos. La falta de custodia, un perfil inactivo o sin correo válido y la indisponibilidad del canal de envío no impiden agendar. Un error del proveedor posterior a la reserva no altera la visita. Los emuladores y la prueba sin credenciales simulan sin contactar un proveedor. En staging se permite únicamente una prueba de programación y una reprogramación de un equipo ficticio hacia la casilla de prueba autorizada. Las demás operaciones quedan sin envío. La configuración incompleta bloquea la salida del correo.

**RN-MAN-022. Resultado por placa.** Programar visita presenta por separado el resultado de la agenda y el aviso para cada equipo confirmado. Distingue simulación, ausencia de custodio, destinatario no disponible, canal deshabilitado, procesamiento, aceptación por el servicio, fallo y resultado incierto. Un evento anterior sin metadatos conserva su estado desconocido. La interfaz nunca interpreta aceptación por el servicio como recepción en la bandeja. No recibe direcciones ni cuerpos de correo. Los resultados se retiran al iniciar otro guardado o perder sesión, permiso o cobertura. No se implementan confirmación, cambio de horario por invitación, cierre ni avisos de conclusión.
