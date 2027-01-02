# Consulta territorial de Activos

- [x] MOD-073 · Preparar separación física, saldos privados, revisión de marcas y bloqueo de altas. Ensayar recuperación en emulador.
- [x] MOD-073 · Acreditar compatibilidad y ratificación, incorporar en revisión y conciliar por lectura independiente. Retorno específico probado en emulador. [Cierre condicionado](../migracion/etapa-4-8-revision.md) sin apertura operativa.

- [x] MOD-072 · Conciliar, implementar búsqueda y filtros, medir escala, ejecutar regresiones y preparar dictamen local sin despliegue.

- [x] MOD-071 · Ensayar localmente conciliación, reservas, contadores, recuperación, aislamiento y escala según el [contrato de 4.8](../migracion/etapa-4-8-activos-local.md).

- [x] MOD-069 · Extender la búsqueda de modelos al alta y la edición con los permisos existentes.

- [x] 3.3.7 · Completar la [validación A/B](../migracion/etapa-3-3.md#validación-complementaria-del-pr-181) de cobertura, movimientos, controles de acceso, paginación e Histórico.

- [x] 3.3.4–5 · Validar ocho recorridos, competencia, fechas y reintentos. [Casos CA-06 y CA-20](../migracion/etapa-3-3.md) en `users-emulator.spec.ts`.

- [x] 3.3.1–2 · Selectores paginados e historial diferenciado según [expediente](../migracion/etapa-3-3.md).

## Etapa 4 de Responsivas

- [x] Verificar la etiqueta de responsiva en la consulta, búsqueda y ficha. [Resultados en staging desde `1246b46`](../modulo-responsivas/pruebas.md#verificación-de-la-etapa-4).

[RESP-011](../modulo-responsivas/spec.md#etapa-4-ver-responsivas) incorpora el estado de la custodia vigente en tabla y ficha, con verificación por área de entrega y permiso general independiente.

## Etapa 3 de Responsivas

- [x] Integrar la creación de pendientes por entrega. [Comprobado en staging desde `91276e1`](../modulo-responsivas/pruebas.md#etapa-3-categorías-y-custodia).

[RESP-002 a RESP-004](../modulo-responsivas/pruebas.md#etapa-3-categorías-y-custodia) cubren el registro de la decisión, la única creación de un expediente cuando se exige y la conservación del formulario y las garantías de custodia.

- [x] Separar consulta y edición e incluir las áreas en la asignación de permisos desde Usuarios.
- [x] Validar en el servidor la cobertura actual y proteger las referencias de áreas y modelos.
- [x] Publicar listado, búsqueda por placa o nombre, paginación y ficha en Activos e Histórico.
- [x] Verificar en emuladores el acceso multiarea, los totales, la ficha directa y la revocación.
- [x] Integrar por desarrollo y main y verificar la consulta administrativa en staging. [Evidencia](pruebas.md#verificación-en-staging).

La importación y las mediciones de rendimiento con volumen corresponden a incrementos posteriores.

## Alta manual

- [x] Integrar Crear en Usuarios y autorizar por área en el servidor.
- [x] Validar la ficha, reservar la placa y mantener contadores en una transacción.
- [x] Verificar en emuladores, Chromium e inventario-stg. [Resultados y retirada de datos](pruebas.md#alta-manual-en-staging).

## Continuidad de placas y consulta dinámica

- [x] Preparar y probar la activación al corte con datos sintéticos.
- [x] Publicar la exclusión de tres etiquetas y el patrón compartido de búsqueda y paginación. [Verificación](pruebas.md#publicación-de-la-serie-y-la-búsqueda-dinámica).
- [ ] Activar la serie real al conciliar la extracción definitiva de Snipe-IT.

## Edición del estado

- [x] Verificar ACT-008 con permisos territoriales, reintentos y concurrencia en emuladores y Chromium.
- [x] Promover por desarrollo a main, publicar en inventario-stg y comprobar archivo y restauración con un bien sintético. [Evidencia y limpieza](pruebas.md#edición-del-estado-en-staging).

## Consulta general e imágenes

- [x] Verificar la búsqueda automática, el filtro de área y la primera carga de las miniaturas. [Evidencia](pruebas.md#aceptación-de-la-búsqueda-y-las-miniaturas).

## Edición de la ficha completa

- [x] Verificar edición completa, placa y cobertura de ambas áreas. Integrar en main y aceptar la edición en staging con datos sintéticos. [Resultados](pruebas.md#publicación-y-aceptación-en-staging-del-5-de-diciembre-de-2026).

## Custodia personal

- [x] Especificar Asignar como acción independiente de Editar, los destinatarios activos en Usuarios y la cobertura del operador.
- [x] Implementar búsqueda contextual, entrega y devolución con autorización canónica, versión compartida e historial transaccional.
- [x] Incorporar las acciones y confirmaciones a la ficha con el patrón de diálogo accesible y mostrar el responsable, la fecha y los casos pendientes de conciliación.
- [x] Mostrar la columna Asignar en la tabla de Activos y ofrecer un único desplegable con todos los destinatarios activos. Mostrar y buscar el nombre de la custodia vigente en la columna Asignado a, incluidas entregas anteriores a esta versión. Cubrir el recorrido directo en ACT-019, incluidos los iconos de asignación y devolución con identificación del activo.
- [x] Proteger el formulario de edición y el archivo frente a cambios de custodia, incluidos los clientes anteriores. Verificar ACT-012 a ACT-018 en emuladores y navegador con datos sintéticos.

## Piloto de miniaturas

- [x] Implementar ACT-021 y validar versiones, acceso, límite y recuperación de errores.
- [x] Comparar la misma miniatura en staging antes y después, verificar mínimo cero y registrar la [release de main y sus mediciones](pruebas.md#act-021--comparación-de-miniaturas).

## Autorización inicial en frío

- [x] Aislar el empaquetado de Activos, verificar el perfil canónico, cambio de cobertura y revocación en un proceso nuevo y comparar la carga local.
- [x] Publicar solo la función de consulta en staging y documentar arranque desde cero, autorización, fila, foto y [repeticiones de ACT-025](pruebas.md#act-025--autorización-inicial-en-frío).

## Primera miniatura de Activos

- [x] Compartir la lectura autorizada de miniaturas y comprobar el paquete, el aislamiento por área, la caché, el reintento y la compatibilidad de Histórico.
- [x] Publicar primero la función de lectura y después Hosting. Comparar la primera imagen y cinco repeticiones, verificar el mínimo cero y documentar [ACT-024](pruebas.md#act-024--primera-miniatura-de-activos).

## Apertura directa de Activos

- [x] Cubrir la restauración de sesión y la entrada directa con una sola autorización canónica, comprobar identidad, renovación, negativas y navegaciones posteriores.
- [x] Comparar las recargas en staging, comprobar Hosting y mínimo cero y publicar los [resultados de ACT-023](pruebas.md#act-023--apertura-directa-de-activos).

## Caché de consultas

- [x] Implementar ACT-022 en la lista activa, validar caducidad, alcance, paginación e invalidación y conservar ACT-021.
- [x] Verificar la revisión de la función, mínimo cero, tiempos y reutilización antes y después en inventario-stg. [Resultados y límites del piloto](pruebas.md#act-022--caché-de-consultas).

La integración del historial en ambas fichas se sigue en [Mantenimiento, etapa 14](../modulo-mantenimiento/tareas.md#etapa-14-historial-en-activos).

## Etapa 3.5 · CA-08, CA-20 y CA-21

- [x] Actualizar contrato del cursor y del destino, conservar el recibo idempotente y la evidencia territorial de entrega, traslado y devolución. Proteger edición y cambio simple de estado.

## 3.6 · CA-16 · Verificada en local y CI

Mantener el lote de ACT-024 y la invalidación de ACT-021. Resolver por titular y área, revalidar tras Storage, adaptar el texto alternativo y mostrar marcador institucional. La consulta secundaria queda pendiente. [Expediente](../auditorias/etapa-3-6-estabilidad-imagenes.md).

## Etapa 3.7 · Rendimiento y costos

ACT-021, ACT-022 y ACT-024. Consolidar la apertura y acotar la retención. Mantener el lote diferido de miniaturas de la página y descartar respuestas fuera de sesión.

[Expediente de 3.7](../auditorias/etapa-3-7-rendimiento-costos.md).

## CAL-012 · Aplicación

- [x] Integrar el cambio de accesibilidad de la [especificación](spec.md) sin modificar operaciones, permisos ni consultas.

## CAL-013 · Regresión de fase 3

Evitar lecturas redundantes al buscar campus y etiquetas. Mantener ADR-012, sin persistencia nueva. [Evidencia y límites](../auditorias/etapa-3-9-regresion-cierre.md).
