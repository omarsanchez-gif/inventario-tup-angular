# Tareas: Fabricantes

## Incorporación 4.3 · Ejecución local sobre staging

- [x] Conciliar por ID y contar referencias vigentes, archivadas y de baja en el laboratorio aislado.
- [x] Validar nombres, notas y reservas, clasificar excepciones y comprobar repetición sobre una base sintética.
- [x] Separar propuesta, decisiones y evidencia privada del [estado de la etapa](../migracion/etapa-4-3-fabricantes-local.md).
- [x] Resolver el alcance por identidad, incluidas las variantes diferidas, y contrastar por lectura el catálogo y sus reservas.
- [x] Conciliar saldo, capacidad e idempotencia y someter el manifiesto exacto a Sistemas.
- [x] Validar copia cifrada, restauración y retorno aislados. Ejecutar la transacción bajo la excepción específica y verificar el saldo en procesos independientes y en la interfaz.
- [x] Separar el manual y el cierre publicables del expediente privado. Comprobar en emulador el modo predeterminado, la separación entre adaptadores y la regresión de Categorías.
- [ ] Antes de cualquier incorporación futura de modelos afectados, revisar las grafías diferidas, las marcas provisionales y los pares de referencias. Fuera de 4.3.

## Especificación

- [x] Preparar el borrador de alcance reducido frente a Snipe-IT.
- [x] Distinguir fabricante de proveedor, comercio o plataforma de compra.
- [x] Proponer reglas de negocio, normalización y ciclo de vida.
- [x] Proponer `fabricantes` y el índice técnico `fabricantes_nombres`.
- [x] Proponer autorización, callables, errores funcionales y límites.
- [x] Proponer ruta, navegación y presentación estandarizada.
- [x] Documentar escenarios de prueba y trazabilidad.
- [x] Obtener validación funcional del responsable.
- [x] Cambiar el estado de la spec a aprobada y autorizar expresamente implementación y staging.

## Implementación

- [x] Crear casos de uso y repositorio backend con transacciones de unicidad.
- [x] Exponer las cinco callables administrativas.
- [x] Incorporar reglas de denegación para `fabricantes` y `fabricantes_nombres`.
- [x] Incorporar `Fabricantes` al grupo `Configuraciones` y proteger la ruta.
- [x] Crear gateway, facade, ruta y pantalla Angular.
- [x] Implementar formularios y confirmación mediante `AppDialog`.
- [x] Reutilizar búsqueda automática, paginación e icon-buttons compartidos.
- [x] Agregar pruebas unitarias y de integración con Auth/Firestore Emulator.
- [x] Validar lint, guardia visual, formato, pruebas y build de staging.
- [x] Antes de desplegar Modelos de activos, ampliar `deleteManufacturer` con la comprobación fail-safe de referencias en `modelos_activos`.
- [x] Desplegar por separado solo los servicios afectados a `inventario-stg`.
- [x] Verificar Rules, Functions, rechazo anónimo, Hosting, bundle y encabezados remotos.
- [ ] Completar aceptación funcional y visual autenticada en escritorio y móvil.

## Incremento autorizado: permisos granulares

- [x] Especificar el mapeo Ver/Crear/Editar/Cambiar estado/Eliminar de las cinco callables.
- [x] Sustituir la restricción exclusiva de `admin` por la capacidad canónica, conservando acceso total administrativo.
- [x] Adaptar guard, submenú y acciones visibles sin confiar en ellos como autoridad.
- [x] Probar cada concesión y denegación con rol `usuario`, además de la regresión de `admin` y anónimo.
- [x] Invalidar respuestas pendientes y cerrar el diálogo exacto ante reducción del mismo UID sin limpiar otros módulos.

## Primera apertura

- [x] Documentar el recorrido, los permisos y la comparación desde el Dashboard.
- [x] Implementar y validar la autorización, el listado y el arranque aislado.
- [x] Integrar por desarrollo y main y verificar CI.
- [x] Publicar listManufacturers y Hosting en staging y comparar la primera apertura y la repetición.

## [Etapa 3.3 · Modelos](../migracion/etapa-3-3.md)

- [x] Invalidar los cursores de Modelos al modificar el nombre o la vigencia de un fabricante.

## Etapa 3.7 · Límites

Reducir los campos transferidos en el control de capacidad del alta sin alterar el bloqueo transaccional. [Expediente](../auditorias/etapa-3-7-rendimiento-costos.md).

## CAL-012 · Aplicación

- [x] Integrar el cambio de accesibilidad de la [especificación](spec.md) sin modificar operaciones, permisos ni consultas.
