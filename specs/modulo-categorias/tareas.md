# Tareas: Categorías

## Lote A · 4.2

- Implementado localmente el [ejecutor](../migracion/mecanismo-categorias.md) con preparación privada, simulación, creación condicionada, lectura de comprobación, reanudación y propuesta de retorno.
- Cumplidas las [pruebas aisladas y de staging](pruebas.md). Incorporado y conciliado el lote A de 115 altas. Las 117 categorías se comprobaron en la aplicación. Sistemas aceptó el resultado de 4.2 bajo la excepción temporal ya agotada. La recuperación integral queda abierta.
- Antes de la apertura, Sistemas debe revisar la política de responsiva de las categorías nuevas. El seguimiento y los límites figuran en el [registro local](../migracion/etapa-4-2-categorias-local.md).

## Etapa 1 de Responsivas

- [x] Validar RESP-001, integrar por desarrollo y main, publicar en `inventario-stg` y retirar la categoría de prueba y su reserva.

- [x] Incorporar «Requiere responsiva» en el diálogo, la tabla, la búsqueda y las operaciones de consulta, alta y edición. [Seguimiento de pruebas y publicación](../modulo-responsivas/tareas.md#seguimiento-de-la-etapa-1).

## Especificación

- [x] Aprobar el alcance reducido frente a Snipe-IT.
- [x] Definir reglas de negocio, normalización y ciclo de vida.
- [x] Definir `categorias` y el índice técnico `categorias_nombres`.
- [x] Definir autorización, callables, errores funcionales y límites.
- [x] Definir la ruta y el reajuste visual de `Configuraciones`.
- [x] Documentar pruebas y trazabilidad.
- [x] Especificar `cantidadActivos`, su semántica y su dependencia de Modelos, Activos y Migración.

## Implementación

- [x] Crear casos de uso y repositorio backend con transacciones de unicidad.
- [x] Exponer las cinco callables administrativas.
- [x] Incorporar reglas de denegación para `categorias` y `categorias_nombres`.
- [x] Implementar el icono `settings` y el grupo accesible `Configuraciones`.
- [x] Crear gateway, facade, ruta y pantalla Angular de Categorías.
- [x] Implementar formularios y confirmación mediante `AppDialog`.
- [x] Reutilizar búsqueda automática, paginación e icon-buttons compartidos.
- [x] Mostrar `cantidadActivos` como columna de solo lectura, con valor inicial cero.
- [ ] Antes de implementar Activos, definir mantenimiento atómico, transferencia y reconciliación del contador.
- [x] Antes de desplegar Modelos de activos, ampliar `deleteCategory` con la comprobación fail-safe de referencias en `modelos_activos`.
- [x] Agregar pruebas unitarias y de integración con Auth/Firestore Emulator.
- [x] Validar lint, guardia visual, formato, pruebas y build de staging.
- [x] Desplegar solo los servicios afectados a `inventario-stg` y verificar evidencia remota.
- [ ] Completar aceptación funcional y visual autenticada en escritorio y móvil.

## Incremento implementado: permisos granulares

- [x] Especificar el mapeo Ver/Crear/Editar/Cambiar estado/Eliminar de las cinco callables.
- [x] Sustituir la restricción exclusiva de `admin` por la capacidad canónica, conservando acceso total administrativo.
- [x] Adaptar guard, submenú y acciones visibles sin confiar en ellos como autoridad.
- [x] Probar cada concesión y denegación con rol `usuario`, además de la regresión de `admin` y anónimo.
- [x] Invalidar respuestas pendientes y cerrar el diálogo exacto ante reducción del mismo UID sin limpiar otros módulos.

## Piloto de primera apertura

- [x] Verificar el token y el arranque aislado de la autorización al navegar a Categorías (CAT-029 y CAT-030).
- [x] Preparar y auditar el paquete autónomo de Functions usado por Cloud Build.
- [x] Publicar `listCategories` en staging, comprobar su revisión y su contrato, y verificar los 15 archivos de Hosting tras publicar el cliente.
- [x] Medir del clic a la primera fila en staging con sesión autorizada, en primera apertura y repetición, e identificar en Cloud Run el estado de la instancia.
- [x] Medir el recorrido tras la escala natural a cero y decidir sobre Fabricantes. El resultado en frío de 4425 ms mantiene el ajuste limitado a Categorías.
- [x] Verificar el paquete de arranque de `listCategories` y medir dos arranques en staging tras la escala natural a cero.
- [x] Verificar la ruta de Hosting del mismo origen y medir dos arranques reales con sus repeticiones. La primera fila tardó 4051 y 3824 ms en frío, y 886 y 868 ms en la repetición.

## [Etapa 3.3 · Modelos](../migracion/etapa-3-3.md)

- [x] Invalidar los cursores de Modelos al modificar el nombre o la vigencia de una categoría.

## Etapa 3.5 · CA-21

- [x] Validar rol en el perfil canónico y distinguir un cero real de una cifra reservada.

## Etapa 3.7 · Límites

Reducir los campos transferidos en el control de capacidad del alta sin alterar el bloqueo transaccional. [Expediente](../auditorias/etapa-3-7-rendimiento-costos.md).

## CAL-012 · Aplicación

- [x] Integrar el cambio de accesibilidad de la [especificación](spec.md) sin modificar operaciones, permisos ni consultas.

## CAL-013 · Ayuda de Categorías

Alinear la ayuda de «Requiere responsiva» con la emisión de pendientes al entregar a una persona. Conservar la casilla y la regla histórica sin efectos retroactivos.
