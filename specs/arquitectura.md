# Arquitectura

## Frontend

Angular standalone estricto y rutas diferidas:

```text
Página → Facade con Signals → Gateway → Firebase SDK
```

Los componentes no importan Firebase directamente.

### Convenciones Angular verificadas

- Los componentes usan detección `OnPush`; las rutas funcionales se cargan de forma diferida y declaran un título de documento.
- Las facades son propietarias de su estado mutable. Las páginas consumen Signals de solo lectura y derivan presentación con `computed`.
- `effect` se reserva para sincronizar Signals con APIs imperativas que requieren limpieza; no se usa para copiar o propagar estado derivable.
- Los formularios administrativos continúan con Reactive Forms no anulables. Signal Forms no forma parte de la arquitectura vigente.
- Las suscripciones, listeners, URLs temporales y temporizadores deben terminar al destruir el consumidor o invalidar la sesión.
- Los guards son funcionales y devuelven una redirección declarativa; backend, Rules y perfil canónico siguen siendo la autorización efectiva.
- Las plantillas usan control flow nativo, identidad estable en `@for` y componentes autocerrados cuando no proyectan contenido.
- La guía técnica complementaria y su revisión registrada están en [Angular Skills para Codex](herramientas/angular-skills.md).

## Backend

Cloud Functions callable en `us-central1`:

```text
Callable → caso de uso → repositorio → Admin SDK
```

## Ambientes

- Local: Emulator Suite y proyecto demo.
- Staging: `inventario-stg`, autorizado únicamente para el alcance documentado.
- Producción pendiente. DEC-MIG-024 prevé convertir el proyecto actual solo tras dictamen y autorización independientes. El laboratorio de [ADR-013](decisiones/ADR-013-migracion-incremental.md) debe estar separado de ese destino y del proceso de publicación.

## Módulos iniciales

- `core/auth`: sesión y autorización.
- `features/authentication`: Login.
- `layout`: shell privado.
- `shared/ui/icon`: registro SVG institucional compartido.
- `shared/ui/dialog`: contenedor modal accesible para formularios y confirmaciones.
- `features/dashboard`: bienvenida autenticada.
- `features/users`: administración de autorizaciones.
- `features/categories`: módulo administrativo de Categorías implementado, validado y desplegado únicamente en staging.
- `features/manufacturers`: módulo administrativo de Fabricantes implementado y validado para staging.
- `features/asset-models`: módulo administrativo de Modelos de activos implementado, validado y desplegado únicamente en staging.
- `features/campuses`: módulo administrativo de Campus implementado, validado y desplegado únicamente en staging.
- `features/areas`: catálogo administrativo por capacidades, dependiente de Campus, con reserva por Campus, contador transaccional y reconciliación manual exclusiva de admin.

## Navegación administrativa

- `Configuraciones` es un grupo desplegable del sidebar y no tiene ruta propia. `admin` lo ve completo; `usuario` lo ve solo si posee `ver` en al menos un submódulo.
- `/configuraciones/categorias` requiere `admin` o `categorias.ver`.
- `/configuraciones/fabricantes` requiere `admin` o `fabricantes.ver`.
- `/configuraciones/modelos-activos` requiere `admin` o `modelosActivos.ver`.
- Otros catálogos no aparecen hasta contar con especificación e implementación propias.
- Campus usa `/configuraciones/campus`, protegida por el guard de capacidad `campus.ver` y visible como cuarta opción secundaria para quien tenga acceso.
- Áreas usa `/configuraciones/areas`, guard `areas.ver`, opción secundaria por capacidad, facade/gateway y siete callables; seis operaciones ordinarias forman parte del mapa granular y reconciliación permanece administrativa.
- La activación visual del grupo no sustituye guards, callables ni reglas de seguridad.

## Autorización granular

```text
AuthFacade → perfil y permisos de solo lectura → capabilityGuard → Page
                                                        ↓
Callable → Authentication + claim base + usuarios canónico + permiso de acción
```

- `usuarios` contiene el mapa canónico; claims conserva únicamente autorización y rol.
- `admin` satisface todas las capacidades vigentes. `usuario` requiere una acción explícita y activa.
- El shell filtra enlaces y las páginas filtran acciones para claridad, pero cada callable vuelve a resolver la capacidad.
- `bootstrapAuthorization` entrega permisos sanitizados y toda revalidación conserva UID y generación de sesión.
- Al entrar en Categorías, `listCategories` ejecuta la misma autorización canónica en su propia instancia y luego comprueba el permiso de listado. El punto de entrada selecciona solo ese módulo si `FUNCTION_TARGET=listCategories`. El descubrimiento de Firebase y los demás destinos reciben el registro completo de Functions.
- Permisos y alcance son capas independientes. La autorización granular vigente contiene Categorías, Fabricantes, Modelos de activos, Campus y Áreas; no contiene todavía Coordinaciones ni alcance operativo de Activos.
- La revalidación, las revisiones por módulo/acción, el descarte de respuestas tardías y la incorporación de módulos futuros siguen `specs/patrones/permisos-modulares.md`.
- El registro tipado de permisos del frontend incluye identificador, etiqueta y ruta. El acordeón de Usuarios, controles, navegación, resolución de ruta y listeners de revocación se proyectan desde ese registro; el registro separado de Functions se mantiene equivalente mediante prueba de contrato.
- La decisión completa está en [ADR-007](decisiones/ADR-007-permisos-granulares-catalogos.md).

## Backend de Categorías

```text
Callable → caso de uso de Categorías → repositorio → Admin SDK
```

Las callables desplegadas son `listCategories`, `createCategory`, `updateCategory`, `setCategoryStatus` y `deleteCategory`, todas en `us-central1`. La unicidad se reserva transaccionalmente en `categorias_nombres`; `deleteCategory` ya verifica referencias de Modelos de forma fail-safe sin cambiar el contrato público.

`cantidadActivos` es un read model desnormalizado para evitar una consulta de agregación por cada categoría del listado. Inicia en cero y su mantenimiento no se habilitará hasta que la spec de Activos defina todas las transiciones que incrementan, decrementan, transfieren o reconcilian el contador. La fuente canónica siempre será Activos; Modelos ya está implementado, pero no materializa activos individuales.

## Backend de Fabricantes

```text
Callable → caso de uso de Fabricantes → repositorio → Admin SDK
```

`listManufacturers`, `createManufacturer`, `updateManufacturer`, `setManufacturerStatus` y `deleteManufacturer` usan `us-central1`. La unicidad se reserva transaccionalmente en `fabricantes_nombres`; `deleteManufacturer` ya verifica referencias de Modelos de forma fail-safe.

## Backend de Modelos de activos

```text
Página → Facade → Gateway → callables
                            ├─ Firestore/Admin SDK
                            ├─ Storage/Admin SDK
                            └─ procesador de imágenes
```

Se implementaron nueve callables en `us-central1`: `listAssetModels`, `getAssetModelCatalogs`, `createAssetModel`, `updateAssetModel`, `setAssetModelStatus`, `deleteAssetModel`, `setAssetModelImage`, `removeAssetModelImage` y `getAssetModelImageAccess`.

- El navegador nunca escribe Firestore o Storage directamente.
- El formulario guarda primero los datos del Modelo; si existe imagen, la carga en una segunda operación reintentable.
- `setAssetModelImage` recibe un archivo de máximo 2 MiB, valida los bytes, genera original normalizado y miniatura WebP y después actualiza metadata.
- `getAssetModelImageAccess` firma únicamente los objetos del Modelo solicitado por cinco minutos; el listado no genera URLs para los 500 registros.
- La interfaz solicita miniaturas solo para los diez registros visibles y puede reutilizarlas hasta su expiración.
- Las cargas nuevas crean primero una operación arrendada en `modelos_activos_operaciones_imagen`, después escriben rutas inmutables por versión y finalmente confirman metadata de forma transaccional. Operaciones canceladas o vencidas y trabajos de `modelos_activos_limpiezas` se reintentan mediante los mismos flujos administrativos sin tocar una carga activa o versión canónica. Solo se retira una operación con acuse durable previo o con ambas generaciones físicas observadas antes de borrar; con cero o una variante y sin acuse permanece reconciliación pendiente.
- `sharp` 0.35.5 procesa las imágenes conforme a ADR-005 y está fijado como dependencia exacta de Functions.

## Ciclo de sesión

- `AuthFacade` asigna una generación a cada UID observado y la invalida al cerrar sesión, perderla o cambiar de usuario.
- El perfil, los errores y las finalizaciones solo se aplican si bootstrap y claims pertenecen al UID, generación e intento de autorización vigentes.
- Las negativas recibidas antes de iniciar una ronda pueden compartirla; una negativa que llega durante su bootstrap o renovación de claims queda cubierta por una ronda canónica posterior. No se reintenta la mutación rechazada.
- Las facades administrativas observan `SessionScope`, vacían su estado ante cada invalidación y descartan respuestas iniciadas por una generación anterior. Usuarios añade una generación de acceso administrativo: una reducción de rol para el mismo UID invalida estado y operaciones aunque la sesión global continúe.
- Los trabajos de imagen se procesan en lotes acotados de 50. Los flujos compartidos de guardar, retirar y eliminar comprueban trabajo remanente y responden reconciliación requerida hasta confirmar que no quedan limpiezas del Modelo.
- La pérdida de sesión navega a `/login`, lo que desmonta el shell privado; guards y backend continúan aplicando autorización efectiva.

## Estado asíncrono de Áreas

- Listado, catálogos, operaciones y aperturas de diálogo usan identidades independientes.
- Alta y edición capturan el contexto de `crear` o `editar` antes de cargar Campus y lo revalidan después; revocar y restituir no revive la apertura anterior.
- `loading` pertenece únicamente al listado público vigente. Una mutación que sustituye un listado pendiente termina ese indicador y usa `saving` mientras ejecuta su recarga interna.
- Una finalización antigua no apaga una carga posterior; una recarga antigua no puede publicar datos, mensajes ni recuperar vigencia.
- Tras un alta confirmada cuya recarga falla, el diálogo se cierra con la identidad creada conservada y la página ofrece actualizar el listado sin reenviar `createArea`.

## Verificación en navegador

Playwright ejecuta Chromium contra Angular y Emulator Suite con datos sintéticos preparados por un script restringido a `demo-inventario-tup`. El seed crea documentos y reservas canónicas de unicidad de forma idempotente. La integración de imágenes atraviesa además el bucket real de Storage Emulator; CI conserva estas validaciones separadas de cualquier aceptación de Google o staging reales.

## Endurecimiento transversal

- Angular consume Usuarios y catálogos administrativos exclusivamente mediante callables.
- Claims acelera la autorización, pero cada callable revalida `usuarios`; las Rules no exponen el directorio administrativo.
- Hosting define encabezados defensivos y caché explícita desde `firebase.json`.
- CI reproduce formato, lint, pruebas Angular/Functions, emuladores, compilación y auditoría sin desplegar.
- App Check, PITR, bitácora administrativa y producción requieren decisiones y aceptación separadas antes de habilitarse.

## Backend de Campus

```text
Callable → caso de uso de Campus → repositorio → Admin SDK
```

`listCampuses`, `createCampus`, `updateCampus`, `setCampusStatus` y `deleteCampus` usan `us-central1`. Código y nombre usan reservas transaccionales en `campus_claves`; los consumidores futuros mantendrán contadores y ampliarán la eliminación fail-safe antes de activarse.

# Incremento Áreas

- `/configuraciones/areas` es una ruta diferida protegida por `capabilityGuard('areas')`; su enlace se muestra con `areas.ver`.
- Angular conserva `AreasGateway` → `AreasFacade` → `AreasPage`; ningún componente consulta Firebase directamente.
- Backend conserva callable → caso de uso `admin-areas` → `firestore-areas.repository` → Admin SDK.
- La integridad Área/reserva/contadores se resuelve transaccionalmente. El inspector de referencias es el punto de extensión fail-safe para consumidores futuros.
- `reconcileAreaCounts` reutiliza Firestore y no incorpora cron, cola ni infraestructura adicional.
- `listAreas` y `getAreaCatalogs` exigen `areas.ver`; las cuatro mutaciones exigen `ver` y su acción exacta, revalidada en la transacción. El catálogo mínimo de Campus no depende de `campus.ver`.

## Lectura por área

Activos utiliza página Angular, facade y gateway de lectura con navegación por el mismo origen en staging. Functions agrupa las áreas por el límite de la consulta Firestore, aplica el cursor por clave e ID y mezcla únicamente las páginas autorizadas. La sesión descarta respuestas tardías.

## Responsivas (propuesta)

Seguir [el flujo de Responsivas](modulo-responsivas/spec.md) con rutas diferidas, páginas, facades con Signals, gateways y callables. Controles desde el registro tipado, formularios reactivos y diálogos compartidos. La consulta personal y la general tienen estados y alcances separados. Invalidar resultados ante cambios de identidad, permiso y área. No reutilizar cachés de inventario para documentos privados.

Mantener el generador de PDF fuera del arranque de Activos y de los listados. Mínimo cero, sin calentamiento, generación solo al solicitarla. Las transacciones de Firestore reservan y finalizan la emisión. La escritura en Storage sucede entre ambas, fuera de cualquier callback que pueda repetirse. Usar un destino por emisión y creación condicionada a que no exista. Ante un fallo, recuperar el intento y comprobar la huella del objeto antes de finalizar. Un archivo sin emisión confirmada no es descargable. Si ya no procede finalizar, conservar la reserva y reconciliar el objeto privado sin reutilizar el folio. No elegir librería ni aprovisionar recursos en esta fase.

## Elegibilidad de Mantenimiento en Activos

La etapa 1 amplía la lectura autorizada de inventario con mínimo cero. El listado habitual conserva su coste de lectura. El filtro opcional utiliza las áreas autorizadas, consulta los modelos antes de paginar y mantiene la dependencia de sus versiones. La ficha resuelve elegibilidad con referencias canónicas. [Spec](modulo-mantenimiento/spec.md).

## Permisos de Mantenimiento

El editor administrativo y el sidebar consumen el mismo vocabulario que la autorización de sesión. Las siete lecturas con autorización de navegación devuelven el perfil actualizado. La etapa 2 reutiliza las funciones existentes con mínimo de instancias en cero. [Contrato](modulo-mantenimiento/spec.md#etapa-2-permisos-y-navegación).

## Mantenimiento · Programación de visitas

Una transacción vincula el activo con una única visita abierta y registra un evento por operación. El cliente descarta respuestas al cambiar usuario, área o permiso. La pantalla de agenda funciona con independencia del permiso de lectura de Activos. [Especificación](modulo-mantenimiento/spec.md#etapa-3-programar-y-reprogramar-visitas).

## Mantenimiento · Consulta general

La consulta general usa la ruta /mantenimiento/generales y una función de lectura aislada. Las búsquedas se agrupan mientras se escribe y las respuestas de un alcance anterior se descartan. [Especificación](modulo-mantenimiento/spec.md#etapa-4-ver-mantenimientos-generales).

## Mantenimiento · Selección múltiple

La pantalla mantiene en memoria la selección y los filtros durante la sesión de trabajo. La confirmación envía las transacciones individuales con concurrencia limitada y una clave idempotente por equipo. [Programación](modulo-mantenimiento/spec.md#selección-múltiple-para-programar-visitas).

## Mantenimiento · Registro de actividades

La agenda abre AppDialog y carga la captura bajo demanda mediante Fachada y Gateway. Las versiones de programación y captura son independientes. [Registro de actividades](modulo-mantenimiento/spec.md#etapa-5-registrar-las-actividades-de-una-visita).

**[Plantilla de mantenimiento](modulo-mantenimiento/spec.md#etapa-6-plantilla-configurable).** El editor Angular de Administración y Functions comparten el contrato de la plantilla. La captura recibe únicamente las actividades correspondientes a la visita.

**[PDF de mantenimiento](modulo-mantenimiento/spec.md#etapa-7-hoja-de-mantenimiento-en-pdf).** La agenda reutiliza su callable. El servidor resuelve los datos en una transacción de lectura y carga PDFKit bajo demanda para componer la hoja en memoria. Angular limita la URL local al diálogo.

**[Franjas de mantenimiento](modulo-mantenimiento/spec.md#etapa-8-horario-semanal-y-cupos).** El editor de horarios sigue Page → Facade → Gateway con AppDialog y guard administrativo en /configuraciones/horarios-mantenimiento. La agenda consulta la disponibilidad al elegir fecha y descarta respuestas fuera de contexto.

**[Aviso de mantenimiento](modulo-mantenimiento/spec.md#etapa-9-aviso-de-programación-por-correo).** manageMaintenanceSchedule vincula el intento a la solicitud de agenda y entrega al transporte tras el commit. La fachada de Programar mantenimiento presenta el resultado por placa con Signals. Se mantienen rutas, permisos y mínimo de instancias en cero.

**[Respuesta de mantenimiento](modulo-mantenimiento/spec.md#etapa-10-responder-a-la-invitación).** La ruta privada y diferida `mantenimiento/invitacion/:id` utiliza página, fachada y gateway de agenda. Comparte el control de sesión y los diálogos institucionales. La autorización personal de respuesta no concede acceso al módulo general. `manageMaintenanceSchedule` reserva el aviso de respuesta en el evento y solo tras confirmar la transacción entrega el mensaje a Gmail. La vista devuelta al custodio no incorpora datos de transporte. Se conserva el mínimo de instancias en cero.

[Cierre y hallazgos](modulo-mantenimiento/spec.md#etapa-11-cierre-y-seguimiento-de-hallazgos). GeneralMaintenancePage usa AppDialog, ClosureFacade con señales y GeneralMaintenanceGateway. Se reutilizan las dos callables de agenda y listado, con mínimo cero. Las consultas de realizadas se hacen bajo demanda y omiten las notas en el listado. El cierre sin anomalías usa la misma operación y transacción del cierre detallado, sin guardar respuestas por separado. El backend compone los cinco avisos con una plantilla HTML compartida y alternativa de texto.

**Mantenimiento, etapa 12.** `manageMaintenanceSchedule` prepara el aviso en la transacción de cierre y reutiliza el transporte posterior al commit de la agenda. Solo el primer cierre devuelve trabajo de envío interno. Si no se puede persistir el resultado, se informa incertidumbre sin reintentar. La vista reutiliza el diálogo, la fachada y el gateway de cierre. Solo cambian esta callable y Hosting, con mínimo de instancias cero.

**Mantenimiento, etapa 13.** Ruta diferida `/mantenimiento/mis-mantenimientos` con guard de Ver propios. Página y fachada personal con Signals, gateway de lectura y operación independiente en `listMaintenanceVisits`. `manageMaintenanceSchedule` conserva el titular al cerrar. Solo se publican ambas callables y Hosting, con mínimo cero y correo en simulación.

**Mantenimiento, etapa 14.** La ficha de Activos utiliza una fachada con Signals y el gateway de Mantenimiento para consultar `listMaintenanceVisits` a demanda, sin reutilizar la caché del listado. Solo cambian esa callable con mínimo cero y Hosting.

## 3.6 · Fotografías de inventario

Un solo protocolo de escritura privada por titular, verificación de nativo y derivados, publicación transaccional y compensación por generación. Carga diferida del decodificador en lectura. La clave opaca de la miniatura incorpora variante, identidad, modelo, área y versiones candidatas bajo la autorización de la página. Ningún binario en la caché de páginas.

## Etapa 3.7 · Rendimiento y costos

[ADR-012](decisiones/ADR-012-proyecciones-inventario.md) regula el ahorro en búsqueda y los límites de memoria. La lectura normal usa el cursor existente. No se altera la configuración de Functions ni la retención.

[Expediente de 3.7](auditorias/etapa-3-7-rendimiento-costos.md).

## Inicio dirigido de autorización y usuarios en 3.7

El empaquetador de ACT-025 también genera users.bundle.mjs. El punto de entrada dirige bootstrapAuthorization, listAuthorizedUsers y setAuthorizedUserPermissions a una exportación única. El índice conserva el catálogo completo para descubrimiento. No se crean Functions ni se elevan mínimos.

## CAL-012 · Localización de operaciones de mantenimiento

El [mapa de la etapa 3.8](auditorias/etapa-3-8-accesibilidad-documentacion.md) relaciona páginas, fachadas, gateways, inicialización, callables, transacciones, notificaciones, PDF y pruebas por operación. Se mantienen los límites de los ADR y los inicializadores existentes. La opción local de inventario del empaquetador solo recoge la procedencia de los bytes y no cambia los puntos de entrada.
