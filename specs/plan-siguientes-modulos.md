# Plan de siguientes módulos

## Plan vigente de incorporación

[ADR-013](decisiones/ADR-013-migracion-incremental.md) y [orden de 4.0 a 4.12](migracion/procedimiento-incremental.md). Solo se prepara 4.0. No iniciar el siguiente módulo sin resolver las condiciones del [dictamen](auditorias/etapa-4-0-preparacion.md).

## Versión 2.0 · Respaldos y recuperación

Módulo administrativo diferido según [ADR-010](decisiones/ADR-010-cierre-administrativo-3-2.md). Objetivo de costo adicional de $0 MXN mensuales sujeto a infraestructura y cuotas. La acreditación previa de CA-12 sigue siendo obligatoria para la fase 4 de la versión 1.0.

## Propuestas y cortes anteriores

Este plan conserva la secuencia de diseño. Para el alcance implementado y los permisos de intervención consulte el [estado vigente](estado-actual.md). El pendiente de ARE-033 al 12 de noviembre fue superado por la aceptación del día 13 en `5e645de`.

### Estado de diciembre

Al 10 de diciembre de 2026, las etapas 1 a 9 de Responsivas están publicadas en `inventario-stg` para la operación con nuevas entregas. La etapa 10, preparación de la migración de Google Sheets, queda diferida. [Estado publicado](modulo-responsivas/pruebas.md#verificación-de-la-etapa-9) · [Seguimiento de Responsivas](modulo-responsivas/tareas.md).

## Mantenimiento de equipos

La etapa 1 se verificó en staging desde `dbdd228`. Permite identificar los equipos de la categoría institucional Computadora. La etapa 2 incorporó permisos y navegación. La etapa 3 habilitó la programación y reprogramación de visitas en staging. La etapa 4 habilitó la consulta general por área actual. La etapa 5 incorporó el registro de las nueve actividades. La etapa 6 incorporó la plantilla configurable. La etapa 7 incorporó la generación e impresión del PDF por visita. La etapa 8 habilitó horarios y cupos institucionales. La etapa 9 se cerró con la [recepción de los dos avisos de prueba](modulo-mantenimiento/pruebas.md#recepción-en-gmail). La etapa 10 permite [aceptar o cambiar la visita desde el correo](modulo-mantenimiento/pruebas.md#verificación-de-la-etapa-10-en-staging). La etapa 11 incorporó el [cierre y seguimiento de hallazgos](modulo-mantenimiento/pruebas.md#verificación-de-la-etapa-11-en-staging). La etapa 12 incorporó el [aviso de conclusión y observaciones](modulo-mantenimiento/pruebas.md#verificación-de-la-etapa-12-en-staging). La etapa 13 habilitó [Mis mantenimientos para el custodio, incluso sin áreas](modulo-mantenimiento/pruebas.md#verificación-de-la-etapa-13-en-staging). La etapa 14 completó el [plan de catorce etapas](modulo-mantenimiento/tareas.md) con el [historial en Activos y la validación del ciclo completo](modulo-mantenimiento/pruebas.md#verificación-de-la-etapa-14-en-staging).

La migración de las responsivas anteriores y la carga de activos desde Snipe-IT tienen seguimiento independiente.

## Principios de evolución

- Cada incremento pasa por reglas, modelo, seguridad, integración, arquitectura, spec, tareas, pruebas, sistema de diseño y ADR aplicables antes del código.
- Se reutilizan autorización canónica, generación de sesión, facades/gateways, callables administrativas, reservas transaccionales, `AppDialog`, `AppIcon`, búsqueda y paginación.
- Los roles permanecen `admin` y `usuario` hasta que una especificación aprobada defina alcance; no se inventa un rol de coordinación.
- Los módulos dependientes amplían de forma fail-safe la eliminación y los contadores de sus catálogos antes de crear la primera referencia.
- Datos sintéticos, staging, datos reales y migración son estados distintos.

## Antecedentes y otras propuestas

### 1. Permisos granulares de catálogos — completado en staging

**Objetivo:** permitir que un `usuario` seleccionado consulte o mantenga Categorías, Fabricantes, Modelos y Campus sin convertirlo en `admin` ni incorporar todavía alcance territorial.

**Dependencias:** Usuarios, Layout y los cuatro catálogos implementados; ADR-007 y `patrones/permisos-modulares.md`.

**Reutilización:** `usuarios` como fuente canónica, callables existentes, generación de sesión, `AppDialog`, icon-buttons y guards funcionales.

**Decisiones principales:** alta con las dos lecturas personales de [RN-PER-005](reglas-negocio.md), asignación posterior de permisos adicionales, mapa completo por módulo/acción, `admin` con acceso total, `usuario` con denegación por defecto y permisos fuera de claims.

**Límite:** no incluye perfiles reutilizables, puestos Jefe/Auxiliar, Coordinaciones o alcance sobre Activos. Áreas se incorporó después como quinto módulo funcional.

**Estado:** implementado, validado y publicado únicamente en staging; aceptación autenticada integral pendiente.

### 2. Áreas — implementado en staging

**Estado al 12 de noviembre de 2026:** autorizado, implementado, validado técnicamente y publicado en staging desde `codex/modulo-areas`; aceptación administrativa autenticada ARE-033 e integración en `desarrollo` permanecen separadas.

**Objetivo:** crear la unidad física bajo Campus que después puedan referenciar coberturas, Usuarios y Activos.

**Dependencias:** Campus aprobado e implementado; `cantidadAreas` preparado; autorización administrativa, diálogos y tablas compartidas disponibles.

**Reutilización:** patrón de Campus para identidad, estado y reservas; transacciones y errores fail-safe; catálogo sanitizado; primitivas visuales.

**Decisiones principales:** unicidad por Campus, transferencia, eliminación frente a referencias, reconciliación del contador y capacidades ordinarias granulares; reconciliación exclusiva de `admin`.

**Límite:** no incluye Coordinaciones, alcance territorial, Activos ni datos institucionales. El detalle está en la [spec vigente de Áreas](modulo-areas/spec.md).

**Estado actualizado:** ARE-033 fue aceptado el 13 de noviembre. El ajuste de diciembre pasó por `desarrollo` y `main` y se verificó en staging. [Integración y mediciones de Áreas](modulo-areas/pruebas.md#publicación-y-mediciones-en-staging).

### 3. Coordinaciones, coberturas y alcance de Usuarios

**Objetivo:** representar una Coordinación institucional una sola vez y definir qué Campus y Áreas cubre; asignar a cada Usuario una cobertura predeterminada y excepciones opcionales.

**Dependencias:** Áreas aprobadas e implementadas; decisiones sobre cobertura en varios Campus, herencia de Áreas, excepciones, cambios de coordinación y lectura sanitizada.

**Reutilización:** `usuarios` continúa como fuente de autorización; Campus y Áreas aportan identificadores estables; las callables siguen siendo la frontera de seguridad.

**Decisiones principales:** si una Coordinación asigna automáticamente todas sus Áreas configuradas, cómo expresar inclusiones/exclusiones adicionales, quién puede ver todo el inventario y cómo se conserva historia. El ejemplo Finanzas se modelaría mediante cobertura, no duplicando la Coordinación por Campus.

**Límite:** no define todavía posesión, movimientos o responsivas de Activos.

**Estado:** propuesta de secuencia; sin spec detallada ni autorización.

### 4. Activos individuales

**Objetivo:** registrar cada bien físico, referenciar su Modelo y ubicarlo en Campus/Área con los identificadores operativos que se aprueben.

**Dependencias:** Modelos, Campus, Áreas y alcance de Usuarios. La placa es obligatoria y única para altas nuevas y la serie opcional. El administrador ve ambas vistas y asigna las áreas a los usuarios.

**Reutilización:** Categoría, Fabricante e imagen se heredan mediante `modeloId`; no se copian archivos. Los contadores de Categoría y Campus comienzan a mantenerse desde la fuente canónica de Activos.

Las decisiones principales abarcan campos mínimos, unicidad, conservación y administración de estados, historial, conteos y acceso por cobertura.

El alcance de este desarrollo es la administración del inventario. La indicación «Asignado» se conserva como información del activo. Los préstamos entre áreas quedan fuera de este módulo.

La consulta de Activos e Histórico, el alta, la edición y la custodia por área están publicadas en staging. La placa se reserva entre ambas vistas y Crear es independiente de Editar. Siguen pendientes las equivalencias para la carga real. [Spec de Activos](modulo-activos/spec.md) · [Pruebas](modulo-activos/pruebas.md).

### 5. Asignaciones a usuarios y módulos posteriores

El incremento de custodia utiliza el directorio de Usuarios y la ficha de Activos para registrar entregas y devoluciones. El operador necesita Ver y Asignar en el área del bien. Cualquier usuario activo puede recibirlo, incluso con cero áreas. [Spec de asignación](modulo-activos/spec.md#asignación-de-activos-a-usuarios)

### 5.1. Responsivas antes de Mantenimiento

Las etapas 1 a 9 cubren desde «Requiere responsiva» en Categorías hasta la devolución, la anulación y el historial. La preparación del histórico de Sheets permanece pendiente en la etapa 10. [Plan de Responsivas](modulo-responsivas/tareas.md) · [Verificación de la etapa 9](modulo-responsivas/pruebas.md#verificación-de-la-etapa-9).

### 6. Indicadores operativos

**Objetivo:** sustituir el Dashboard inicial por métricas reales y trazables.

**Dependencias:** Activos y transiciones operativas aprobadas; definición exacta de cada KPI, periodo, filtros, permisos y fuente.

**Reutilización:** ruta `/dashboard` e identidad actuales; se agregaría un read model sanitizado, no números simulados ni consultas administrativas desde Angular.

**Límite:** ningún KPI se muestra hasta definir fuente, cálculo, consistencia y pruebas.

**Estado:** propuesta de secuencia; sin spec detallada ni autorización.

### 7. Migración o sincronización

**Objetivo:** extraer, transformar, conciliar y cargar datos autorizados desde Snipe-IT con reportes de creados, coincidencias, conflictos y errores.

**Dependencias:** contratos estables de todos los catálogos y Activos, estrategia de correspondencias externas, reglas de reintento y aceptación de datos.

**Reutilización:** normalización y casos de uso canónicos; imágenes de Modelos se convierten al protocolo vigente sin cargas manuales una por una.

**Límite:** proyecto backend separado, credenciales secretas, acceso de solo lectura y ejecución explícitamente autorizada. No se incorpora a pantallas administrativas ni se ejecuta sobre producción por esta propuesta.

**Estado:** propuesta futura; sin autorización de implementación o datos.

## Dependencias resumidas

```text
Campus ──> Áreas ──> Coordinaciones/coberturas/Usuarios ──> Activos
   │          │                    │                         │
   └──────────┴────────────────────┴──────────────> indicadores

Categorías + Fabricantes ──> Modelos ──> Activos ──> asignaciones/responsivas
                                          │
contratos estables de todos los módulos ──┴──> migración separada

Usuarios + Categorías + Fabricantes + Modelos ──> permisos granulares
Alcance territorial ──> incremento posterior e independiente
```

## Condiciones de cierre técnico de Áreas

- [x] Alcance funcional aprobado por el responsable.
- [x] Decisiones bloqueantes D-ARE-001 a D-ARE-004 resueltas en ADR-008 y la spec.
- [x] Contratos y modelo revisados en las fuentes transversales.
- [x] Criterios ARE aprobados e identificados sin evidencia ficticia.
- [x] Rama base identificada y estado de integración documentado.
- [x] Estado de CI y aceptación pendiente conocido.
- [x] Implementación y despliegue técnico exclusivo a staging autorizados y realizados.

La aceptación de ARE-033 y el paso posterior por `desarrollo` y `main` se documentan en las [pruebas de Áreas](modulo-areas/pruebas.md).

## Criterio para pasar de especificación a implementación

1. Cerrar las decisiones que cambian datos, permisos o comportamiento visible.
2. Actualizar en orden las fuentes de verdad y obtener aprobación explícita del módulo.
3. Convertir los criterios futuros aprobados en obligaciones de trazabilidad sin alterar sus identificadores.
4. Identificar pruebas unitarias, de emulador, interfaz y aceptación real antes de escribir código.
5. Trabajar sobre una base conocida, con integración y CI observables.
6. Mantener despliegue a staging, aceptación autenticada y producción como etapas separadas.
