# Consulta territorial de Activos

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

Comprobar la búsqueda automática, el filtro por área y las miniaturas del modelo sobre datos sintéticos. Registrar el alcance de las pruebas y la versión publicada.

## Edición de la ficha completa

Verificar la edición desde tabla y ficha en ambas vistas, la cobertura en el traslado y la invariancia de la placa. Registrar integración y evidencia de staging.
