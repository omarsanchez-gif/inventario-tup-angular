# Mantenimiento de equipos · Plan por etapas

- [x] 3.3.4–5 · Comprobar bloqueo por avances, cambio de invitación y conservación de reservas. [Casos CA-06 y CA-20](../migracion/etapa-3-3.md) en `users-emulator.spec.ts`.

| Etapa | Entrega                                                             |
| ----- | ------------------------------------------------------------------- |
| 1     | Identificar en Activos los equipos de la categoría Computadora.     |
| 2     | Incorporar permisos en Usuarios y el submenú Mantenimiento.         |
| 3     | Programar y reprogramar visitas, incluidos equipos compartidos.     |
| 4     | Desarrollar Ver mantenimientos generales, con alcance por área.     |
| 5     | Registrar las nueve actividades oficiales.                          |
| 6     | Configurar, revisar y publicar versiones de la plantilla.           |
| 7     | Generar e imprimir el PDF de mantenimiento para firmas.             |
| 8     | Configurar franjas horarias y cupos.                                |
| 9     | Notificar la programación y reprogramación por correo.              |
| 10    | Confirmar o elegir otro horario desde el enlace de la invitación.   |
| 11    | Cerrar visitas y dar seguimiento a hallazgos.                       |
| 12    | Notificar la conclusión y las observaciones.                        |
| 13    | Desarrollar Mis mantenimientos para el custodio, incluso sin áreas. |
| 14    | Integrar el historial en Activos y validar el ciclo completo.       |

Cada incremento pasa por especificación, pruebas, desarrollo, main, publicación en staging y registro de resultados. La etapa 1 quedó cerrada en staging el 10 de diciembre de 2026. [Resultados](pruebas.md#verificación-de-la-etapa-1-en-staging). La etapa 2 quedó verificada en staging el 10 de diciembre. [Pruebas del editor y del menú](pruebas.md#verificación-de-la-etapa-2-en-staging). La programación de visitas corresponde a la etapa 3.

La etapa 3 se publicó en staging desde `d9360a8`. [Pruebas de programación y reprogramación](pruebas.md#verificación-de-la-etapa-3-en-staging).

La etapa 4 se publicó desde `4c0fb45` y se verificó en staging. [Consulta general por área actual](pruebas.md#verificación-de-la-etapa-4-en-staging). La etapa 5 corresponde al registro de las nueve actividades oficiales.

El ajuste a la etapa 3 incorpora las casillas en Programar mantenimiento y una confirmación de fecha para varios equipos.

La etapa 5 y el ajuste de selección múltiple quedaron verificados en staging desde `f245bd1`. [Pruebas de la etapa 5](pruebas.md#verificación-de-la-etapa-5-en-staging). La etapa 6 quedó verificada en staging desde `b2dc690`. [Plantilla y vinculación con las visitas](pruebas.md#verificación-de-la-etapa-6-en-staging). La etapa 7 quedó publicada desde `2aeb000`. [Pruebas de la hoja de campo](pruebas.md#verificación-de-la-etapa-7-en-staging). La etapa 8 se publicó desde `6343895`. [Verificación de horarios y cupos](pruebas.md#verificación-de-la-etapa-8-en-staging). La etapa 9 se publicó desde `7891754`. El 15 de diciembre se confirmó la [recepción de ambos avisos en Gmail](pruebas.md#recepción-en-gmail) y se cerró MAN-023.

La etapa 10 se publicó desde `276d217`. [Pruebas de la invitación y la respuesta](pruebas.md#verificación-de-la-etapa-10-en-staging). La etapa 11 se publicó desde `f24f3cc`. [Verificación del cierre y seguimiento](pruebas.md#verificación-de-la-etapa-11-en-staging).

## Etapa 12. Aviso de conclusión

La etapa 12 se publicó desde `e46118f`. [Verificación del aviso al custodio y retorno a simulación](pruebas.md#verificación-de-la-etapa-12-en-staging).

## Etapa 13. Mis mantenimientos

La etapa 13 se publicó desde `86e8fe8`. [Verificación de Mis mantenimientos y aislamiento por custodia](pruebas.md#verificación-de-la-etapa-13-en-staging).

## Etapa 14. Historial en Activos

La etapa 14 se publicó desde `5d6f488` y completa el plan de catorce etapas en staging. [Historial en ambas fichas y validación del ciclo de mantenimiento](pruebas.md#verificación-de-la-etapa-14-en-staging).

## Integración de los avisos de invitación y respuesta

- [x] Identificar la invitación en el asunto y el cuerpo. Exigir sesión y confirmación en Inventario para cambiar el horario.
- [x] Notificar a quien programó la visita tras la aceptación o el cambio confirmado, con cita anterior y nueva al cambiar. Verificar el envío sin duplicados.
- [x] Verificar en staging una invitación y una aceptación ficticias únicamente a la casilla autorizada y dejar activo el canal institucional de invitaciones y respuestas.

[Publicación y pruebas de MAN-041 y MAN-042](pruebas.md#verificación-de-invitaciones-y-respuestas-en-staging).

## Cierre sin anomalías y correos institucionales

- [x] Permitir la confirmación explícita solo en visitas sin captura y conservar el registro detallado.
- [x] Unificar la presentación de los cinco avisos y configurar el envío de conclusión para el custodio.
- [x] Validar concurrencia, permisos, correo, navegador a 320 px y publicación en staging. [Resultados de MAN-043 a MAN-045](pruebas.md#verificación-del-cierre-sin-anomalías-y-correos-html-en-staging).

## Correcciones generales · Etapa 4

- [x] Unificar los accesos a Programar mantenimiento y conservar la ruta, los permisos y el filtro de placa de Activos.
- [x] Probar el acceso desde la lista general, el retiro del permiso y el diseño móvil.
- [x] Integrar por desarrollo y main, publicar Hosting y [verificar visualmente MAN-046 en staging](pruebas.md#acceso-a-programar-mantenimiento).

## Correcciones generales · Etapa 5

- [x] Presentar el resultado de las invitaciones con el estilo compartido y distinguir el guardado de cada envío.
- [x] Integrar por desarrollo y main, [comprobar el aviso en staging y retirar la muestra de MAN-047](pruebas.md#notificación-de-invitación-enviada).

## Correcciones generales · Etapa 6

- [x] Aplicar RN-MAN-046 en el editor y la hoja PDF, con dos logotipos independientes y compatibilidad de versiones.
- [x] Verificar [MAN-048](pruebas.md#hoja-de-campo-con-dos-logotipos) en emuladores, integrar por desarrollo y main, publicar y revisar visualmente en staging.

## Correcciones generales · Etapa 7

- [x] Resumir el diálogo de cierre y comprobar sus tres variantes según RN-MAN-047.
- [x] Integrar por desarrollo y main, publicar Hosting y documentar [MAN-049](pruebas.md#confirmación-de-mantenimiento) en staging.

## Correcciones generales · Etapa 8

- [x] Distinguir el éxito del cierre y el resultado del correo en ambas formas de confirmación según RN-MAN-048 y probar MAN-050.
- [x] Integrar por desarrollo y main, publicar Hosting y [comprobar el aviso en staging](pruebas.md#aviso-de-mantenimiento-realizado).

## Correcciones generales · Etapa 9

- [x] Rediseñar el detalle de visitas realizadas según RN-MAN-049 y validar MAN-051 con y sin hallazgos.
- [x] Integrar por desarrollo y main, publicar Hosting, [revisar visualmente el detalle](pruebas.md#detalle-del-mantenimiento) y retirar la muestra.

## Etapa 3.5 · AUD-FUN-001 y AUD-DAT-002

- [x] Revalidar cobertura, versiones de agenda y captura, reserva y vínculo en servidor. Añadir confirmación accesible y gestionar citas fuera de elegibilidad sin alterar los totales de las elegibles.

## Etapa 3.7 · Rendimiento y costos

Aplicar el contrato del selector de Activos sin retener agendas, cupos ni respuestas personales.

[Expediente de 3.7](../auditorias/etapa-3-7-rendimiento-costos.md).

## CAL-012 · Aplicación

- [x] Integrar el cambio de accesibilidad de la [especificación](spec.md) sin modificar operaciones, permisos ni consultas.
