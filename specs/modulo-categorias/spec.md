# Spec: Categorías

## Migración 4.2 · Lote A

El [mecanismo local](../migracion/mecanismo-categorias.md) opera exclusivamente sobre un manifiesto privado validado por Sistemas. Las altas autorizadas son activas, con cero activos, notas normalizadas y `requiereResponsiva=false`. Sistemas revisará esta política antes de abrir la operación. La recepción de datos no origina entregas, documentos ni efectos retroactivos. Se mantienen los registros y reservas previos, el ID de Mantenimiento y las cinco equivalencias por identidad fuera de la base. El [seguimiento de 4.2](../migracion/etapa-4-2-categorias-local.md) acredita la aplicación y el cierre del lote A. Su autorización quedó agotada.

## Estado

El catálogo base y sus permisos granulares están publicados en `inventario-stg`. La [etapa 1 de Responsivas](#etapa-1-de-responsivas) amplía el formulario y el listado. [Estado de publicación](../modulo-responsivas/tareas.md#seguimiento-de-la-etapa-1).

## Objetivo

Permitir que un `admin` gestione el catálogo de categorías que clasifica los Modelos de activos, conservando un alcance menor que Snipe-IT y sin trasladar campos que el sistema institucional no necesita.

## Alcance

- Ruta privada `/configuraciones/categorias`, visible a `admin` o a `usuario` con `categorias.ver`.
- Listado administrativo completo, ordenado por nombre y limitado inicialmente a 500 registros.
- Búsqueda automática local por nombre, notas o «Sí» y «No» de la columna Requiere responsiva.
- Alta, edición, activación, desactivación y eliminación condicionada.
- Reserva transaccional del nombre normalizado.
- Estados de carga, vacío, error y éxito.
- Cantidad derivada de activos pertenecientes a cada categoría.

## Campos capturados

### Nombre de la categoría

- Obligatorio.
- Se recorta y colapsan espacios internos antes de validar.
- Longitud máxima de 120 caracteres después del recorte.
- Debe contener al menos un carácter visible.
- Es único sin distinguir mayúsculas, diacríticos ni variaciones de espacios.

### Notas

- Opcional.
- Se recorta antes de guardar.
- Una cadena vacía se persiste como `null`.
- Longitud máxima de 1,000 caracteres.

## Campos excluidos

No se implementan `tipo`, acuerdo de uso, confirmaciones de aceptación, notificaciones, imagen de categoría ni ninguna otra opción histórica de Snipe-IT. Todas las categorías de este sistema corresponden conceptualmente a activos, por lo que no se almacena un campo constante de tipo.

## Ciclo de vida

- Toda categoría nueva inicia activa.
- Alta y edición no muestran un campo de estado.
- Activar o desactivar es una acción contextual separada.
- Desactivar no elimina ni altera referencias históricas.
- Las categorías inactivas no pueden seleccionarse en nuevos Modelos de activos.
- Eliminar requiere confirmación y solo procede si ningún consumidor aprobado referencia `categoriaId`.
- Si una categoría está en uso, la operación responde `category-in-use` y la interfaz indica que debe desactivarse.
- Renombrar conserva `categoriaId` y cambia en una transacción la reserva del nombre anterior por la nueva.

## Cantidad de activos

- `cantidadActivos` es informativo y no se captura en alta o edición.
- Una categoría nueva inicia con `0`.
- Cuenta todos los Activos existentes que pertenecen a la categoría mediante su Modelo de activo.
- La asignación a una persona, ubicación o responsable y el estado operativo del activo no alteran su inclusión.
- Los activos eliminados no se cuentan; restaurarlos vuelve a incluirlos.
- Crear, eliminar, restaurar o transferir un activo entre categorías ajustará los contadores afectados desde backend.
- Una importación desde Snipe-IT calculará el valor a partir de los activos migrados y ejecutará una reconciliación antes de cerrar el proceso.
- El contador es un read model: Activos es la fuente canónica y una tarea autorizada de reconciliación podrá reconstruirlo.
- El valor no determina por sí solo si puede eliminarse la categoría, porque un Modelo sin activos también constituye una referencia.
- Hasta implementar Modelos y Activos, todas las categorías conservarán el valor inicial `0`.

## Autorización

- `admin` autenticado, autorizado y activo conserva acceso total.
- `usuario` requiere `categorias.ver` para ruta y listado, `categorias.crear` para alta, `categorias.editar` para edición, `categorias.cambiarEstado` para activar o desactivar y `categorias.eliminar` para eliminar.
- Toda acción exige además `categorias.ver`; sin la capacidad requerida y para anónimo, backend rechaza la solicitud.
- Angular no accede directamente a `categorias` ni a `categorias_nombres`.
- Cada callable verifica Authentication, claim base, documento canónico `usuarios` y la capacidad de su acción.
- El guard y la visibilidad del menú son defensa de presentación, no autorización efectiva.
- El permiso es global para el catálogo; no contiene Campus, Coordinación o Área.

## Contratos callable

### `listCategories`

Entrada: objeto vacío.

Salida:

```text
items[]
  documentId: string
  nombre: string
  notas: string | null
  requiereResponsiva: boolean
  activo: boolean
  cantidadActivos: number
  fechaCreacion: string ISO-8601
  fechaActualizacion: string ISO-8601
```

- Devuelve la colección completa ordenada por `nombreNormalizado` ascendente.
- Si existen más de 500 documentos, responde `category-capacity-exceeded` y no devuelve una lista parcial.
- No expone `nombreNormalizado`, `nombreKey` ni documentos del índice técnico.
- Expone `cantidadActivos` como entero no negativo y no acepta modificarlo desde ninguna callable administrativa de Categorías.

### `createCategory`

La entrada incluye `nombre`, `notas` y `requiereResponsiva` opcional.

- Normaliza y valida los campos.
- Reserva el nombre y crea la categoría activa en una transacción.
- Responde `category-name-exists` si la reserva ya pertenece a otra categoría.

### `updateCategory`

La entrada incluye `documentId`, `nombre`, `notas` y `requiereResponsiva` opcional.

- No permite modificar `activo`, identificador ni fechas administradas.
- Si cambia el nombre normalizado, libera la reserva anterior y crea la nueva en la misma transacción.
- Conserva `categoriaId` y `fechaCreacion`.

### `setCategoryStatus`

Entrada: `documentId`, `activo`.

- Cambia únicamente estado y fecha de actualización.
- No elimina referencias ni documentos.
- Repetir el estado vigente es idempotente.

### `deleteCategory`

Entrada: `documentId`.

- Verifica referencias antes de iniciar la eliminación.
- Ante error o referencia no determinable, falla de forma segura sin borrar nada.
- Elimina categoría y reserva de nombre en una transacción.

## Códigos funcionales

- `category-name-required`
- `category-name-too-long`
- `category-notes-too-long`
- `category-name-exists`
- `category-not-found`
- `category-in-use`
- `category-capacity-exceeded`
- `category-reconciliation-required`

La interfaz traduce estos códigos a mensajes institucionales y no expone stack traces, rutas internas ni datos técnicos.

## Presentación

### Navegación

- `Configuraciones` aparece como grupo desplegable de primer nivel para `admin` o para `usuario` con al menos un permiso Ver; Categorías se muestra únicamente con `categorias.ver`.
- Usa el icono compartido `settings` y no representa una ruta.
- `Categorías` es una opción secundaria de texto y navega a `/configuraciones/categorias`.
- El grupo se abre automáticamente cuando Categorías está activa.
- Fabricantes, Modelos de activos y Campus aparecen únicamente para quien posea su propio permiso `ver`; su acceso no se deriva de Categorías.
- `Usuarios` permanece como opción principal independiente.

### Página

- Encabezado institucional: etiqueta `Configuraciones`, título `Categorías`, descripción y botón textual `Nueva categoría`.
- Búsqueda automática a todo el ancho por nombre, notas y la decisión de responsiva.
- Paginación compartida de 10 registros por página.
- Tabla con columnas `Nombre`, `Notas`, `Requiere responsiva`, `Cantidad de activos`, `Estado` y `Acciones`.
- `Cantidad de activos` muestra el número derivado como texto; no es editable ni funciona como enlace hasta que exista una ruta de Activos con filtro canónico.
- Las acciones Editar, Activar/Desactivar y Eliminar utilizan iconos compartidos, tooltip y nombre accesible.
- Alta y edición usan `AppDialog` con Nombre de la categoría, Notas y Requiere responsiva.
- Eliminar usa un diálogo de confirmación que identifica la categoría y explica que la acción no procede si está en uso.
- Guardado y acciones concurrentes permanecen deshabilitados mientras exista una operación en curso.
- El diseño funciona desde 320 px; la tabla permite desplazamiento horizontal sin recortar acciones.

## Piloto de primera apertura

Al entrar en Categorías con sesión iniciada, el guard solicita el perfil canónico completo mediante `listCategories({ operation: 'authorizeNavigation' })` y aplica `categorias.ver`. La operación comparte la validación de `bootstrapAuthorization`. Después, `listCategories({})` comprueba la capacidad canónica y devuelve las filas. Las dos solicitudes llegan al mismo servicio, con un mínimo de cero instancias y un arranque independiente de Storage e imágenes.

Cuando el servidor devuelve `claimsUpdated: false`, el cliente consulta el token vigente del mismo UID mediante el SDK. Si el rol o la autorización difieren, lo renueva una sola vez. Cuando el servidor actualiza los claims, fuerza la renovación directamente. La matriz canónica rige las capacidades incluso si el token se reutiliza. Login, foco y negativas conservan su política de renovación. Fabricantes adoptó su propio recorrido de lectura el 3 de diciembre. [Especificación de Fabricantes](../modulo-fabricantes/spec.md#primera-apertura-con-mínimo-cero).

El proceso de lectura importa el registrador directamente desde `firebase-functions/logger`. Así evita inicializar los proveedores de eventos ajenos a la callable, incluido el de Storage.

El build agrupa el código de la callable y sus dependencias JavaScript para reducir las lecturas de módulos al crear la instancia. Firestore resuelve desde su propio paquete el cliente generado, los protocolos y el transporte de Google. La prueba de rendimiento conserva la CPU, la memoria y el mínimo de cero, y mide desde el clic en el Dashboard hasta la primera fila visible después de una escala natural a cero.

En los dominios oficiales de Hosting de staging, el SDK invoca la autorización de navegación y el listado mediante `/api/listCategories` en el mismo origen. Hosting reenvía los POST a la callable de `us-central1`. Los emuladores y el servidor de desarrollo usan la resolución ordinaria del SDK. La comprobación de sesión, los permisos canónicos y la renovación condicional se ejecutan en cada recorrido.

El piloto está disponible en `inventario-stg` desde el 2 de diciembre de 2026. La primera apertura y la repetición se midieron desde el Dashboard con sesión iniciada y se correlacionaron con Cloud Run. [Prueba visual con sesión iniciada](pruebas.md#prueba-visual-con-sesión-iniciada).

La versión de Hosting `568e99d9a7345c09` dirige los dos POST a la revisión `listcategories-00006-hug`. [Antes y después del ajuste de arranque](pruebas.md#ruta-de-lectura-en-el-mismo-origen).

## Migración

La pantalla no importa ni sincroniza Snipe-IT. Una herramienta backend futura migrará primero Categorías, conservará su correspondencia externa fuera del formulario y producirá evidencia de creados, coincidencias, conflictos y errores antes de migrar Fabricantes o Modelos de activos.

## Fuera de alcance

- Fabricantes y Modelos de activos.
- Consulta sanitizada para consumidores no administrativos.
- Importación, sincronización o almacenamiento de identificadores de Snipe-IT.
- Imágenes, acuerdos de uso y tipos de categoría.
- Ordenamiento manual, jerarquías, subcategorías o eliminación masiva.

## Etapa 1 de Responsivas

Publicada y verificada en `inventario-stg` desde `main` en `2c6d20b`. [Evidencia](../modulo-responsivas/pruebas.md#etapa-1-categorías).

**Implementación · 8 de diciembre de 2026.** La persona que administra Categorías puede indicar qué tipos de bienes requieren responsiva. Esta ampliación de [RN-RESP-001](../modulo-responsivas/spec.md#entrega-y-obligación-documental) se limita a configurar y consultar la opción. En la [etapa 3](../modulo-responsivas/spec.md#etapa-3-decisión-al-confirmar-la-entrega), solo la confirmación de una nueva entrega aplica el valor vigente. Editarlo nunca modifica custodias anteriores.

### Interfaz y permisos

- En el `AppDialog` de alta y edición, debajo de Notas, mostrar una casilla «Requiere responsiva» con la ayuda «Al activarla, cada nueva entrega a una persona genera una responsiva pendiente. Las entregas anteriores no cambian.».
- En alta empieza desmarcada. Al editar refleja el valor guardado. Cancelar descarta los cambios. Guardar actualiza la fila y al volver a abrir se recupera la decisión.
- Entre Notas y Cantidad de activos agregar la columna «Requiere responsiva» con el texto «Sí» o «No». La búsqueda automática existente incluye ese texto, ignora mayúsculas y acentos y conserva las coincidencias por nombre y notas.
- El administrador activo gestiona el campo. Para el perfil `usuario`, consultar requiere `categorias.ver`. Crear o editar exige además `categorias.crear` o `categorias.editar`, respectivamente. Validar los permisos tanto en la interfaz como en el servidor.

### Contrato de la etapa 1

- `listCategories` devuelve `requiereResponsiva` como booleano en cada fila. Si el campo falta en una categoría antigua, devolver `false` al leerla. La lectura evita cualquier escritura masiva.
- `createCategory` acepta el booleano y usa `false` cuando se omite. `updateCategory` acepta ambos valores explícitos. Si un cliente anterior omite el campo, la transacción conserva el valor almacenado.
- Rechazar valores explícitos de otro tipo, incluidos `null`, números y cadenas, antes de modificar la categoría o la reserva del nombre. Cambiar el estado de la categoría conserva la opción.
- Guardar la decisión únicamente en `categorias/{id}.requiereResponsiva`. La comprobación de esta etapa incluye verificar que cambiarla genera cero escrituras en custodias, expedientes y folios.

[Casos de aceptación de la etapa 1](../modulo-responsivas/pruebas.md#etapa-1-categorías)

## [Etapa 3.3 · Modelos](../migracion/etapa-3-3.md)

Un cambio de nombre o vigencia de una categoría modifica la revisión compartida de Modelos dentro de la misma transacción. Las páginas anteriores deben actualizarse antes de continuar.

## Etapa 3.5 · CA-21

El listado omite el total de activos para lectores sin administración. La categoría conserva los activos archivados en el contador.

## Etapa 3.7 · Límites

Categorías conserva el límite institucional de 500 incluyendo inactivos. La paginación local requiere el conjunto administrativo ordenado y comprobado. El exceso se informa explícitamente. [Expediente](../auditorias/etapa-3-7-rendimiento-costos.md).

## CAL-012 · Accesibilidad transversal

Vincular los mensajes de nombre y notas a sus campos tras interacción, retirar el vínculo al corregirlos y dar acceso de teclado a la tabla. [Criterios y límites](../calidad/spec.md).
