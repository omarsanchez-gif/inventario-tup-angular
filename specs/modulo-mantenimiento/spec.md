# Mantenimiento de equipos

**Etapa 1 publicada y verificada en staging el 10 de diciembre de 2026.** [Resultados](pruebas.md#verificación-de-la-etapa-1-en-staging).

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
