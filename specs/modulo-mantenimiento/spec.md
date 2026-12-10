# Mantenimiento de equipos

**Etapas 1 y 2 publicadas y verificadas en staging el 10 de diciembre de 2026.** [Elegibilidad](pruebas.md#verificación-de-la-etapa-1-en-staging) · [Permisos y navegación](pruebas.md#verificación-de-la-etapa-2-en-staging).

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

**RN-MAN-004. Menú.** El grupo Mantenimiento del sidebar muestra «Mis mantenimientos» y «Ver mantenimientos generales» según el permiso de lectura de cada opción. Al revalidar la sesión se retiran las opciones revocadas y se oculta un grupo vacío. En esta etapa las opciones indican «Próximamente» y se presentan deshabilitadas. Las consultas se habilitarán al entregar las etapas 4 y 7.
