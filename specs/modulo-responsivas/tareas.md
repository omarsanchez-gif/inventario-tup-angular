# Responsivas · Plan de implementación

- [x] 3.3.4–5 · Conservar el expediente anterior e iniciar pendiente solo ante nueva entrega personal obligada. [Casos CA-06 y CA-20](../migracion/etapa-3-3.md) en `users-emulator.spec.ts`.

**10 de diciembre de 2026. Etapas 1 a 9 cerradas en staging para nuevas entregas.** La etapa 10 queda diferida. La siguiente especificación del proyecto corresponde a [Mantenimiento de equipos](../plan-siguientes-modulos.md#mantenimiento-de-equipos).

## Orden de desarrollo

| Etapa | Desarrollo                                                | Resultado esperado para el cierre                                                                                                                             |
| ----- | --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1     | Incorporar «Requiere responsiva» en Categorías.           | Guardar, consultar y buscar la decisión por categoría. RESP-001.                                                                                              |
| 2     | Incorporar permisos en Usuarios y submenú en el sidebar.  | Validar permisos efectivos, revocación y visibilidad del grupo. Habilitar los enlaces al disponer de cada vista. RESP-007 a RESP-009.                         |
| 3     | Integrar las asignaciones con las responsivas pendientes. | Registrar una sola decisión por entrega nueva y, cuando corresponda, un pendiente sin folio. Verificar reintentos y concurrencia. RESP-002 a RESP-004.        |
| 4     | Desarrollar Ver responsivas.                              | Consultar pendientes de custodias vigentes, detalle, filtros, totales y paginación por área. Verificar también la proyección en Activos. RESP-010 y RESP-011. |
| 5     | Configurar plantilla institucional, firmantes y folios.   | Aprobar datos, moneda y textos, versionar la configuración y conciliar la serie con la institución. Preparar RESP-012 a RESP-015.                             |
| 6     | Generar y descargar documentos PDF.                       | Validar vista previa, reserva única, original privado, descarga autorizada y recuperación de fallos. RESP-012 a RESP-016.                                     |
| 7     | Confirmar manualmente firma y entrega.                    | Registrar las dos confirmaciones, fecha efectiva y responsable. Conservar el ejemplar firmado en papel. RESP-018.                                             |
| 8     | Desarrollar Mis responsivas.                              | Probar consulta propia sin áreas. La corrección 3 retira la descarga. RESP-005, RESP-006 y RESP-017.                                                          |
| 9     | Integrar devoluciones, anulaciones e historial.           | Conservar originales y eventos, resolver sustituciones y probar operaciones simultáneas y traslados. RESP-019 a RESP-022.                                     |
| 10    | Preparar la migración de Google Sheets.                   | Simular la conciliación de folios, activos y titulares. Entregar un informe de excepciones previo a cualquier importación. RESP-024.                          |

## Ciclo obligatorio por etapa

Completar una etapa antes de abrir la siguiente. Cada cierre debe identificar la versión probada y enlazar su evidencia.

1. **Especificar.** Delimitar las reglas, permisos, datos, interfaz, contratos y criterios de aceptación del incremento. Revisar las decisiones que le afectan.
2. **Implementar.** Desarrollar el alcance acordado y vincular los criterios aplicables a pruebas obligatorias en la matriz y el manifiesto.
3. **Probar localmente.** Verificar formato, lint, trazabilidad, pruebas y compilación. Usar datos sintéticos en `demo-inventario-tup` para los contratos, reglas y operaciones afectados. Comprobar teclado, móvil y rendimiento según RESP-023.
4. **Integrar en GitHub.** Publicar la rama, integrar por PR a `desarrollo` y después de `desarrollo` a `main`. Verificar GitHub Actions en los PR y los commits integrados.
5. **Publicar y comprobar en staging.** Desplegar desde el commit integrado en `main` solo los servicios afectados a `inventario-stg`, con mínimo de instancias en cero. Repetir los casos de aceptación aplicables, incluidos los rechazos por permisos.
6. **Documentar el cierre.** Registrar PR, SHA, ejecuciones, versión desplegada, resultados, incidencias y pruebas pendientes. Actualizar el estado, la matriz y las pruebas. Si falla un criterio de aceptación, corregirlo y volver a verificar la etapa.

## Seguimiento de la etapa 1

**Cerrada el 8 de diciembre de 2026.** [Resultados de las pruebas, integración y publicación](pruebas.md#etapa-1-categorías).

- [x] Redactar la [especificación de Categorías](../modulo-categorias/spec.md#etapa-1-de-responsivas) y sus [casos de aceptación](pruebas.md#etapa-1-categorías).
- [x] Implementar el campo, la casilla, la columna y la búsqueda en Categorías.
- [x] Ejecutar las pruebas locales de la etapa y registrar resultados.
- [x] Integrar en GitHub por `desarrollo` y `main` con Actions en verde.
- [x] Publicar y comprobar el incremento en staging.
- [x] Documentar la evidencia y cerrar la etapa 1.

## Seguimiento de la etapa 2

**Cerrada el 8 de diciembre de 2026.** [Evidencia y publicación de Usuarios y navegación](pruebas.md#etapa-2-usuarios-y-navegación).

- [x] Especificar los dos ámbitos de acceso y el submenú sin rutas en [RN-RESP-004 a 006](spec.md#acceso-y-navegación).
- [x] Implementar los permisos de Usuarios, el perfil efectivo y la navegación.
- [x] Probar RESP-007 a RESP-009 y los controles aplicables de RESP-023.
- [x] Integrar por desarrollo y main, comprobar Actions y publicar en staging.
- [x] Registrar las comprobaciones y cerrar la etapa.

## Seguimiento de la etapa 6

**Cerrada el 9 de diciembre de 2026.** [Pruebas de emisión y vista previa en staging](pruebas.md#verificación-de-la-etapa-6).

- [x] Especificar el formulario, la revisión y la descarga desde Ver responsivas.
- [x] Verificar RESP-012 a RESP-016, integrar por desarrollo y main y comprobar la vista previa en staging.

## Seguimiento de la etapa 5

**Cerrada el 8 de diciembre de 2026.** [Resultados y operación](pruebas.md#verificación-de-la-etapa-5).

- [x] Delimitar el editor y la serie sin emisión ni cambio en custodias.
- [x] Implementar y validar RESP-025 a RESP-028.
- [x] Integrar por desarrollo y main, comprobar staging y documentar la retirada de datos de prueba.

## Seguimiento de la etapa 4

**Cerrada el 8 de diciembre de 2026.** [Pruebas, mediciones y publicación](pruebas.md#verificación-de-la-etapa-4).

- [x] Precisar el alcance por área original, pendientes vigentes y estado en Activos.
- [x] Implementar y probar RESP-010 y RESP-011, incluida la revocación durante la consulta.
- [x] Integrar por desarrollo y main, publicar en staging y verificar la retirada del lote sintético.

## Seguimiento de la etapa 3

**Cerrada el 8 de diciembre de 2026.** [Resultados de las pruebas y la publicación](pruebas.md#etapa-3-categorías-y-custodia).

- [x] Especificar la decisión por entrega y la creación atómica del pendiente.
- [x] Integrar la asignación y comprobar RESP-002 a RESP-004 con datos sintéticos.
- [x] Validar en GitHub por desarrollo y main, publicar solo la función de custodia y comprobar staging.
- [x] Documentar resultados y retirada de los datos de prueba.

La regularización de custodias anteriores queda fuera de esta etapa.

## Ajustes de Ver responsivas de la etapa 6

- [x] Precisar los iconos y el origen de los datos de compra y de plantilla.
- [x] Validar RESP-029–031 en navegador y emuladores.
- [x] Publicar por desarrollo y main y comprobar la [vista previa en staging con la serie oficial intacta](pruebas.md#verificación-en-staging-de-los-ajustes).

## Espaciado del documento

- [x] Especificar medidas de encabezado y firmas para la muestra y el PDF.
- [x] Comprobar el diseño a escala carta, el ajuste de nombres largos y la paginación.
- [x] Integrar por desarrollo y main y verificar en [staging sin reservar números](pruebas.md#verificación-del-espaciado-en-staging).

## Etapa 7 · Confirmar firma y entrega

- [x] Implementar RN-RESP-015 y verificar RESP-018 en emuladores y Chromium.
- [x] Integrar por desarrollo y main y [confirmar una entrega sintética en staging](pruebas.md#verificación-de-la-etapa-7).

## Etapa 8 · Mis responsivas

- [x] Verificar RESP-005, RESP-006 y RESP-017 en emuladores y Chromium con titulares sin áreas, separación de personas, custodias cerradas, descarga e invalidación de sesión.
- [x] Integrar por desarrollo y main. [Verificar ambas vistas y sus descargas en staging](pruebas.md#verificación-de-la-etapa-8), retirar el lote de prueba y comprobar el consumo de cero folios oficiales.

## Etapa 9 · Devolución y corrección

- [x] Verificar RESP-019 a RESP-022 en emuladores, incluidas sustitución, carreras y permisos por área.
- [x] Integrar por desarrollo y main, [verificar la devolución, anulación e historial en staging](pruebas.md#verificación-de-la-etapa-9), retirar ambos lotes y comprobar la serie oficial.

## Etapa 10 · Migración histórica de Google Sheets

**Diferida.** Queda pendiente simular la conciliación de folios, activos y titulares y documentar las excepciones (RESP-024). La preparación del histórico es independiente del inicio de Mantenimiento de equipos.

## Correcciones generales · Etapa 2

- [x] Hacer explícita la captura obligatoria de accesorios y su validación local en Generar PDF.
- [x] Verificar RESP-033 y RESP-034 en Angular, Chromium y emuladores.
- [x] Integrar por desarrollo y main, [verificar visualmente en staging y comprobar que la serie oficial se conserve](pruebas.md#accesorios-entregados-obligatorios).

## Correcciones generales · Etapa 3

- [x] Simplificar Vigentes e Histórico y conservar la autorización por titular.
- [x] Notificar al receptor en la transición a Firmada y entregada. Comprobar concurrencia, reintentos y errores de correo.
- [x] Integrar por desarrollo y main, publicar en staging y [verificar la consulta, el aviso único y la retirada de la muestra sin consumir folios oficiales](pruebas.md#consulta-personal-y-aviso-de-entrega).

## Etapa 3.5 · CA-08 y AUD-DAT-002

- [x] Conservar el contexto de campus y área de la entrega, sin regenerar emisiones o firmas.

## 3.6 · Estabilidad documental · Verificada en local y CI

Acreditar E1605 y R4-15 con devolución real en emuladores, sin emisión para el ejemplar devuelto. Identificar la respuesta de lista y probar historial, foco durante búsqueda, filtros y descarte de respuestas obsoletas. Conservar el ciclo PDF de R4-00 y la reserva R4-01.

## Etapa 3.7 · Rendimiento y costos

Diferir marcas y limitar la consulta de folios anteriores a filas compatibles con los filtros.

[Expediente de 3.7](../auditorias/etapa-3-7-rendimiento-costos.md).

## CAL-012 · Aplicación

- [x] Integrar el cambio de accesibilidad de la [especificación](spec.md) sin modificar operaciones, permisos ni consultas.
