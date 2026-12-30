# Tareas: Modelos de activos

- [x] MOD-069 · Buscar en todo el catálogo antes de paginar, con total filtrado y verificación de staging.

- [x] MOD-068 · Acreditar compatibilidad puntual, protección de modelos previos y conciliación integral del [lote de fotografías](../migracion/etapa-4-6-fotografias-local.md).

- [x] MOD-067 · Mostrar el rango y los totales del catálogo por agregación, preservar la búsqueda progresiva y verificar los extremos en staging.

- [x] 4.5 · [Conciliar Modelos](../migracion/etapa-4-5-modelos-local.md) y ensayar en memoria con el validador vigente y un corte de solo lectura.
- [x] 4.5 · Aplicar las once decisiones al ensayo R2 y contrastar los vínculos por ID de bien.
- [x] 4.5 · Resolver los dos casos por bien y conservar las excepciones históricas.
- [x] 4.5 · Cotejar el destino de solo lectura, cifrar el punto del lote y ensayar por bloques, interrupción, repetición y reversión en aislamiento.
- [x] 4.5 · Acreditar capacidad de la versión desplegada, aislamiento y retorno. Renovar el expediente exacto y obtener la aprobación de ventana antes de cualquier escritura.
- [x] 4.5 · Incorporar, conciliar, verificar la interfaz y efectos en staging y obtener aceptación expresa.

- [x] 3.3.7 · Completar la [validación A/B](../migracion/etapa-3-3.md#validación-complementaria-del-pr-181) de selección por ID, búsqueda progresiva y paginación hasta 2.000 modelos.

- [x] 3.3.1 · Aplicar RN-MOD-018 en servidor, administración y selección de Activos. [Alcance](../migracion/etapa-3-3.md).

## Especificación

- [x] Confirmar los seis campos del formulario y los campos históricos excluidos.
- [x] Confirmar obligatoriedad, límites, búsqueda y presentación.
- [x] Proponer identidad estable y unicidad compuesta.
- [x] Proponer referencias canónicas a Categorías y Fabricantes.
- [x] Proponer modelo de datos e índice técnico.
- [x] Proponer procesamiento, almacenamiento y acceso temporal a imágenes.
- [x] Proponer callables, seguridad, errores y límites.
- [x] Proponer ruta, navegación y presentación estandarizada.
- [x] Documentar migración futura y escenarios de prueba.
- [x] Obtener validación final del responsable sobre decisiones técnicas.
- [x] Aceptar ADR-005 y autorizar expresamente implementación y staging.

## Implementación

- [x] Incorporar la comprobación fail-safe de Modelos en `deleteCategory`.
- [x] Incorporar la comprobación fail-safe de Modelos en `deleteManufacturer`.
- [x] Crear casos de uso, repositorio e índice transaccional de Modelos.
- [x] Exponer las seis callables administrativas de datos y catálogos.
- [x] Incorporar procesamiento seguro de imágenes conforme a ADR-005.
- [x] Exponer `setAssetModelImage`, `removeAssetModelImage` y `getAssetModelImageAccess`.
- [x] Mantener Storage Rules en denegación total y probar que clientes no acceden directamente.
- [x] Incorporar `Modelos de activos` al grupo `Configuraciones` y proteger la ruta.
- [x] Crear gateway, facade, ruta y pantalla Angular.
- [x] Implementar formulario, selectores, previsualización y confirmaciones mediante `AppDialog`.
- [x] Reutilizar búsqueda automática, paginación, badges e icon-buttons compartidos.
- [x] Solicitar miniaturas temporales únicamente para filas visibles y renovarlas por versión.
- [x] Agregar pruebas unitarias y de integración con Auth, Firestore y Storage Emulator.
- [x] Validar lint, guardia visual, formato, pruebas, build y auditoría.
- [x] Inicializar `inventario-stg.firebasestorage.app` en `US-CENTRAL1` con reglas cerradas y sin datos.
- [x] Desplegar por separado Rules, Functions, Storage Rules y Hosting a `inventario-stg`.
- [x] Verificar evidencia remota sin crear datos reales ni tocar producción.
- [x] Corregir el `SigningError` de la primera prueba autenticada con un vínculo IAM propio y verificar la miniatura del Modelo de prueba existente.
- [x] Completar aceptación funcional autenticada en escritorio de carga, sustitución, retirada, expiración, renovación y eliminación de imagen.
- [ ] Completar la revisión visual autenticada integral del módulo en móvil.
- [x] Sustituir rutas compartidas por versiones inmutables y generaciones de Storage.
- [x] Persistir y reintentar limpiezas incompletas para imagen y eliminación de Modelo.
- [x] Corregir detección AVIF de Sharp (`heif` con compresión `av1`).
- [x] Conservar el ID después de una escritura confirmada y recuperar imagen/listado sin duplicar.
- [x] Invalidar respuestas fuera de orden y limitar reintentos de miniaturas.
- [x] Presentar errores de operaciones del formulario dentro del diálogo.
- [x] Comprobar el arranque y los cuatro recorridos Playwright desde un clon limpio del SHA de implementación.
- [x] Publicar por separado Rules, ocho Functions afectadas y Hosting del endurecimiento únicamente en staging.
- [x] Propagar la generación de sesión hasta recargas, mensajes y la fase posterior de imagen.
- [x] Detener de forma terminal la renovación de miniaturas ante denegación, pérdida de sesión o destrucción.
- [x] Procesar limpiezas y operaciones pendientes aun cuando el Modelo o su metadata vigente ya no existan.
- [x] Persistir una operación arrendada antes del primer objeto y reconciliar cargas canceladas o vencidas.
- [x] Probar el adaptador real con Firestore Emulator y Storage Emulator, además de `FakeBucket`.
- [x] Conservar un tombstone recuperable cuando Storage materializa escrituras después de vencer el arrendamiento.
- [x] Impedir que `removeAssetModelImage` declare éxito mientras existan operaciones activas o pendientes.
- [x] Cerrar cada recuperación únicamente con evidencia observada antes de sus borrados y conservar generaciones concurrentes.
- [x] Recuperar un escritor ausente mediante ambas generaciones autoritativas sin fabricar el acuse ni usar TTL.
- [x] Publicar y verificar este incremento de endurecimiento únicamente en staging.

## Incremento autorizado: permisos granulares

- [x] Especificar el mapeo de las nueve callables a Ver/Crear/Editar/Cambiar estado/Eliminar.
- [x] Definir que Editar gobierna carga, sustitución y retirada de imagen y Ver gobierna acceso temporal.
- [x] Sustituir la restricción exclusiva de `admin` por la capacidad canónica, conservando acceso total administrativo.
- [x] Adaptar guard, submenú, acciones e imagen visible sin confiar en frontend como autoridad.
- [x] Probar cada concesión y denegación con rol `usuario`, Storage privado y regresión completa del protocolo de imagen.
- [x] Separar Crear de Editar para que un alta sin Editar no exponga ni inicie operaciones de imagen.
- [x] Invalidar respuestas, URLs y temporizadores del módulo ante revocación y revalidar negativas de imagen de forma deduplicada.
- [x] Limitar cada ronda de limpiezas y rechazar éxito mientras exista otro lote pendiente, cubriendo más de 50 trabajos con Firestore Emulator.

## AUD-CAL-001 · MOD-036

- [x] Reproducir la carrera entre consultas con datos sintéticos y atender trabajos sobrevenidos dentro del límite compartido de 50.
- [x] Comprobar la [regresión y recuperación](pruebas.md#aud-cal-001-y-mod-036--21-de-diciembre-de-2026) con imágenes distintas y borrados retrasados.
- [ ] Someter el cambio a revisión e integración independientes antes de valorar el cierre del hallazgo.

## Primera apertura de Modelos

- [x] Analizar la autorización, las referencias del listado, los selectores y las miniaturas.
- [x] Validar autorización, paquete aislado y carga de las opciones al abrir el formulario.
- [x] Integrar por desarrollo y main y verificar GitHub Actions.
- [x] Publicar la función de listado y Hosting en staging y comparar frío y repetición.

## Etapa 3.5 · ACT-004 y AUD-FUN-001

- [x] Comprobar la dependencia antes de mover contadores o reservas de identidad y orientar al operador.

## 3.6 · CA-09 · Verificada en local y CI

1. Mantener la barrera de MOD-036 y el límite total de MOD-063. Validar la ruta antes de borrar, exigir generación conocida y extender acuse físico al tercer objeto.
2. Registrar solicitudes por operador, titular y operación. Comparar el corte privado, reparar derivados desde nativo acreditado y conservar los orígenes no admitidos en aislamiento.
3. Acreditar con Firestore, almacenamiento simulado y adaptador del emulador. Véase el [expediente](../auditorias/etapa-3-6-estabilidad-imagenes.md).

## Etapa 3.7 · Rendimiento y costos

Evitar referencias duplicadas. Proyectar campos consumidos. Confirmar la revisión compartida de la búsqueda con la fotografía del modelo.

[Expediente de 3.7](../auditorias/etapa-3-7-rendimiento-costos.md).

## CAL-012 · Aplicación

- [x] Integrar el cambio de accesibilidad de la [especificación](spec.md) sin modificar operaciones, permisos ni consultas.
