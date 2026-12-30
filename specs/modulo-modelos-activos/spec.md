# Spec: Modelos de activos

MOD-068 · La [intervención de fotografía de 4.6](../migracion/etapa-4-6-fotografias-local.md) conserva la vista y el selector paginados y exige reintentos idempotentes, objetos privados y compatibilidad de las imágenes previas sin nativo acreditado. El acceso del servicio a los derivados se valida en la sesión de la aplicación. Conservar el nativo privado, sin emitir un enlace de lectura del nativo desde el catálogo. Antes de ampliar una carga, comprobar que la identidad firmante puede leer vista y miniatura, que los enlaces privados funcionan con sesión autorizada y que el acceso anónimo directo sigue rechazado.

En [4.5](../migracion/etapa-4-5-modelos-local.md) validar referencias institucionales activas antes de calcular la clave por fabricante y número o, en ausencia de número, nombre. Conservar bajas e ID sin uso. Tratar por bien las fichas mixtas. Excluir las pruebas confirmadas del saldo institucional y evaluar su modelo por separado. Preservar vínculo, descripción y nota originales ante variantes contradictorias que Sistemas ordene conservar. Nunca inferir una fusión. Exigir parejas indivisibles, lectura tras un resultado incierto, protección del saldo previo y soporte desplegado de paginación y selección. El volumen de planificación es 1.000. La [compatibilidad puntual](../migracion/etapa-4-5-modelos-local.md) quedó verificada para el saldo de 736. MOD-069 sustituye la navegación manual por tramos en las búsquedas. Una nueva carga requiere consentimiento propio.

En 3.3 el volumen sintético comprobado se registra en el [expediente de capacidad](../migracion/etapa-3-3.md#validación-complementaria-del-pr-181). La paginación debe mantener el orden de pares de nombre e ID, sin establecer otro tope global.

## Estado

Especificación base y autorización granular aprobadas, implementadas y desplegadas únicamente a `inventario-stg`. Producción, migración y datos reales permanecen fuera de alcance. La validación local, la verificación técnica remota y la aceptación funcional autenticada del ciclo completo de imagen están aprobadas; la revisión visual móvil integral permanece separada.

## Objetivo

Permitir que un `admin` o un `usuario` expresamente autorizado gestione el catálogo de Modelos que clasifica a los Activos futuros, relacionando cada Modelo con una Categoría y un Fabricante y centralizando su imagen para que los Activos la hereden sin duplicar archivos.

## Alcance

- Ruta privada `/configuraciones/modelos-activos`, visible a `admin` o a `usuario` con `modelosActivos.ver` cuando el incremento granular sea implementado.
- Listado paginado por servidor en orden de nombre normalizado e ID. Conservar inactivos y buscar sobre todo el catálogo antes de paginar las coincidencias.
- Búsqueda global automática en servidor por nombre, categoría, fabricante, Modelo No. o notas.
- Alta, edición, activación, desactivación y eliminación condicionada.
- Selector sanitizado de Categorías y Fabricantes.
- Reserva transaccional de identidad normalizada.
- Carga, previsualización, sustitución y eliminación de una imagen opcional.
- Estados de carga, procesamiento, vacío, error, éxito y reconciliación.

## Campos capturados

### Nombre del modelo de activo

- Obligatorio.
- Se recorta y colapsan espacios internos antes de validar.
- Longitud máxima de 120 caracteres después del recorte.
- Debe contener al menos un carácter visible.

### Nombre de la categoría

- Obligatorio.
- Se presenta como selector, pero se persiste únicamente `categoriaId`.
- Para un Modelo nuevo solo se ofrecen Categorías activas.
- No permite crear una Categoría desde este modal.

### Fabricante

- Obligatorio.
- Se presenta como selector, pero se persiste únicamente `fabricanteId`.
- Para un Modelo nuevo solo se ofrecen Fabricantes activos.
- No permite crear un Fabricante desde este modal.

### Modelo No.

- Opcional.
- Se recorta y colapsan espacios internos.
- Una cadena vacía se persiste como `null`.
- Longitud máxima de 120 caracteres.
- Conserva mayúsculas, guiones y presentación legible; backend mantiene una versión normalizada para unicidad y búsqueda.

### Notas

- Opcional.
- Se recorta antes de guardar.
- Una cadena vacía se persiste como `null`.
- Longitud máxima de 1,000 caracteres.

### Imagen

- Opcional.
- Se admite un solo archivo por Modelo.
- El archivo original de entrada admite máximo 2 MiB.
- La interfaz acepta JPEG, PNG, WebP y AVIF; backend valida el contenido real y no confía únicamente en extensión o MIME.
- GIF y SVG no se aceptan como carga nueva.
- La futura migración podrá decodificar y convertir GIF o rasterizar SVG seguro antes de incorporarlos.
- El usuario puede previsualizar la selección local, reemplazar la imagen vigente o eliminarla explícitamente.

## Campos excluidos

No se implementan amortización, cantidad mínima, requisito de número de serie, fin de soporte, grupo de campos, solicitud del Modelo por usuarios ni ninguna otra opción histórica de Snipe-IT.

Estado, identificadores, normalización, claves de unicidad, metadata de imagen y fechas son administrados fuera del formulario o por backend.

## Identidad y unicidad

- Cada Modelo usa un `modeloId` estable generado por backend.
- Si `modeloNo` existe, es única la combinación `fabricanteId + modeloNoNormalizado`.
- Si `modeloNo` es `null`, es única la combinación `fabricanteId + nombreNormalizado`.
- Categoría no forma parte de la clave: un mismo Modelo físico del mismo Fabricante no debe duplicarse para clasificarlo en dos Categorías.
- Renombrar, cambiar Fabricante o modificar Modelo No. conserva `modeloId` y sustituye la reserva anterior por la nueva en una transacción.
- Cuando una nueva clave ya está reservada, la operación responde `asset-model-identity-exists` sin escrituras parciales.

## Referencias a Categorías y Fabricantes

- Alta exige que ambos documentos existan y estén activos al momento de la transacción.
- Edición puede conservar el `categoriaId` o `fabricanteId` vigente aunque el catálogo haya sido desactivado después.
- Cambiar la referencia exige que el nuevo catálogo exista y esté activo.
- Si un catálogo desaparece o su referencia no puede reconciliarse, el Modelo se conserva pero el listado responde `asset-model-reconciliation-required` en lugar de inventar un nombre.
- Antes del primer despliegue de Modelos, `deleteCategory` y `deleteManufacturer` deben consultar `modelos_activos` con límite uno y fallar ante una referencia o error no determinable.

## Ciclo de vida

- Todo Modelo nuevo inicia activo.
- Alta y edición no muestran un campo de estado.
- Activar o desactivar es una acción contextual separada.
- Desactivar no elimina imagen ni altera referencias históricas.
- Un Modelo inactivo no podrá seleccionarse en nuevos Activos.
- Eliminar requiere confirmación y solo procede si ningún Activo referencia `modeloId`.
- Mientras el módulo Activos no exista no puede generarse una referencia aprobada; su incorporación deberá ampliar `deleteAssetModel` antes de crear el primer Activo.
- Repetir el estado vigente es idempotente.

## Procesamiento y almacenamiento de imagen

### Transformación

- Backend decodifica el archivo con límites de memoria y píxeles.
- Rechaza entradas que excedan 40 megapíxeles o 10,000 píxeles en cualquiera de sus dimensiones, aunque pesen menos de 2 MiB.
- Aplica orientación EXIF y elimina perfiles, comentarios y demás metadata del archivo.
- Produce `original.webp` con dimensiones máximas de 1,600 × 1,600 píxeles, conservando proporción y sin ampliar imágenes pequeñas.
- Produce `thumbnail.webp` con dimensiones máximas de 256 × 256 píxeles, conservando proporción y sin deformar.
- Calcula SHA-256 sobre la salida normalizada, tamaños y una `version` nueva.
- Un archivo que no pueda decodificarse de forma segura se rechaza sin alterar el Modelo ni su imagen vigente.

### Persistencia

- Cada carga nueva usa rutas inmutables `modelos-activos/{modeloId}/versiones/{version}/original.webp` y `thumbnail.webp`.
- Firestore guarda únicamente metadata; nunca base64, URL pública ni URL firmada.
- Storage Rules permanece en denegación total para clientes; la callable usa Admin SDK.
- La carga ocurre después de guardar los datos del Modelo. Si falla, el Modelo permanece válido sin cambiar su imagen y la interfaz permite reintentar.
- Reemplazar escribe ambas variantes en una versión nueva, confirma sus generaciones y actualiza metadata únicamente después de validar ambos objetos.
- La transacción de sustitución crea un trabajo de limpieza para la versión anterior; borrar esa versión no puede afectar las rutas de la nueva.
- Eliminar imagen retira la referencia canónica y crea en la misma transacción un trabajo de limpieza; repetir la operación procesa cualquier trabajo pendiente aunque `imagen` ya sea `null`.
- Eliminar un Modelo crea el trabajo antes de retirar documento y clave. Repetir la eliminación puede completar el trabajo aun cuando el Modelo ya no exista.
- Cada invocación procesa como máximo 50 trabajos de limpieza del Modelo. Si la comprobación posterior encuentra trabajos concurrentes, los procesa dentro del mismo límite acumulado y vuelve a comprobar la cola. Al agotar el límite solo comprueba si queda trabajo. `setAssetModelImage`, `removeAssetModelImage` y la limpieza posterior a `deleteAssetModel` responden `asset-model-image-reconciliation-required` si queda trabajo o falla el borrado, incluso con la metadata ya confirmada o retirada.
- El límite por invocación no descarta trabajo ni altera la semántica: cada reintento continúa de forma idempotente, respeta generaciones y omite cualquier versión canónica vigente.
- Los documentos históricos sin layout conservan lectura y limpieza desde las rutas originales; no existe migración silenciosa o masiva.

### Acceso temporal

- `listAssetModels` expone `tieneImagen` y `imagenVersion`, pero no genera URLs para el conjunto.
- La interfaz solicita acceso únicamente para los registros visibles.
- `getAssetModelImageAccess` revalida al administrador canónico y entrega URLs firmadas de original y miniatura con vigencia máxima de cinco minutos.
- Una URL vencida se descarta y puede solicitarse de nuevo; nunca se persiste en Firestore, estado duradero del navegador o registros.

## Autorización

- `admin` autenticado, autorizado y activo conserva acceso total.
- `usuario` requiere `modelosActivos.ver` para ruta, listado, catálogos sanitizados y acceso temporal a imagen; `crear` para alta; `editar` para datos, carga, sustitución o retirada de imagen; `cambiarEstado` para activar o desactivar; y `eliminar` para eliminar.
- Toda acción exige además `modelosActivos.ver`; sin la capacidad requerida, para perfil inactivo y para anónimo, backend rechaza la solicitud.
- Obtener Categorías y Fabricantes sanitizados como apoyo de Modelos no concede acceso a sus pantallas administrativas.
- Angular no accede directamente a `modelos_activos`, `modelos_activos_claves` ni Storage.
- Cada callable verifica Authentication, claim base, documento canónico `usuarios` y la capacidad de su acción.
- El guard y la visibilidad del menú son defensa de presentación, no autorización efectiva.
- El permiso es global para el catálogo; no contiene Campus, Coordinación o Área.

## Contratos callable

### `listAssetModels`

El listado recibe un objeto vacío o `{ query, cursor }`. La entrada alternativa `{ operation: 'authorizeNavigation' }` solicita el perfil canónico de la sesión. Esta operación admite únicamente ese campo y delega en el mismo caso de uso que bootstrapAuthorization.

El listado devuelve los siguientes campos.

```text
items[]
  documentId: string
  nombre: string
  categoria: { documentId: string, nombre: string, activo: boolean }
  fabricante: { documentId: string, nombre: string, activo: boolean }
  modeloNo: string | null
  notas: string | null
  activo: boolean
  tieneImagen: boolean
  imagenVersion: string | null
  fechaCreacion: string ISO-8601
  fechaActualizacion: string ISO-8601
```

- Ordenar por `nombreNormalizado` e ID. Conservar `total` como tamaño de la respuesta y `next` como cursor o nulo. Al abrir una consulta sin cursor, devolver también `catalogTotal`, incluidos los inactivos. Sin filtro calcularlo por agregación en paralelo con la primera página. Con filtro obtenerlo de la proyección ordenada completa. Autorizar antes de leer y comprobar la revisión antes de responder.
- Sin filtro, mostrar rango, total de registros y página actual de las totales con el paginador compartido. Reutilizar la cifra en las continuaciones. Descartarla al cambiar consulta o sesión, al perder acceso o ante error. Ante una versión sin agregado conservar la navegación por cursor.
- MOD-069. Tras 300 ms sin cambios, buscar por fragmento sin distinguir mayúsculas ni acentos en nombre, categoría, fabricante, número o notas. Una llamada por página. Devolver `matchTotal` global al filtrar y mantener `catalogTotal` separado. Mostrar el rango filtrado, páginas de diez y el siguiente solo si existe otra coincidencia. Vacío únicamente tras agotar la búsqueda. Limpiar el texto restaura el catálogo inmediatamente. Descartar respuestas obsoletas.
- La lectura inicial sin filtro conserva la consulta limitada. Para filtros, proyectar solo los campos de búsqueda en servidor. Mantener separadas la proyección administrativa y la de selección, con caché breve acotada por revisión de datos. Revalidar permisos por solicitud y recuperar las fichas de la página. Sin índice persistente, fotos adicionales ni acceso directo desde Angular.
- Resuelve Categorías y Fabricantes por lotes desde sus identificadores canónicos.
- Devolver diez como máximo y continuidad explícita. Invalidar el cursor al cambiar consulta, identidad o revisión del catálogo. Mantener reserva transaccional de identidad sin recuento del catálogo.
- No expone campos normalizados, hashes, rutas de Storage ni documentos de índices técnicos.

### `getAssetModelCatalogs`

Entrada: objeto vacío.

Salida:

```text
categorias[] { documentId: string, nombre: string }
fabricantes[] { documentId: string, nombre: string }
```

- Devuelve únicamente catálogos activos, ordenados por nombre normalizado.
- No expone notas, fechas, contadores ni campos técnicos.
- Si el Modelo editado conserva un catálogo inactivo, la interfaz compone una opción marcada como inactiva a partir del read model de `listAssetModels`; backend solo permite conservar esa referencia.

### `createAssetModel`

Entrada: `nombre`, `categoriaId`, `fabricanteId`, `modeloNo`, `notas`.

- Rechaza campos desconocidos, incluida imagen o estado.
- Valida y normaliza los datos.
- Verifica Categoría y Fabricante activos.
- Reserva identidad y crea el Modelo activo con `imagen: null` en una transacción.
- Devuelve `documentId` para una carga opcional posterior.

### `updateAssetModel`

Entrada: `documentId`, `nombre`, `categoriaId`, `fabricanteId`, `modeloNo`, `notas`.

- No modifica estado, imagen, identificador ni fechas administradas.
- Conserva referencias inactivas actuales, pero no permite seleccionar otras inactivas.
- Sustituye transaccionalmente la clave cuando cambia la identidad lógica.

### `setAssetModelStatus`

Entrada: `documentId`, `activo`.

- Cambia únicamente estado y fecha de actualización.
- No elimina imagen, reservas ni referencias.

### `deleteAssetModel`

Entrada: `documentId`.

- Verifica referencias de consumidores aprobados.
- Elimina Modelo y reserva de identidad en una transacción.
- Antes de eliminar persiste transaccionalmente un trabajo de limpieza para la versión canónica de imagen, si existe.
- Después intenta limpiar únicamente los objetos versionados y generaciones registradas; un reintento puede completar el trabajo aunque el Modelo ya no exista.
- Responde el estado de limpieza sin exponer rutas internas.

### `setAssetModelImage`

Entrada: `documentId`, `fileName`, `contentType`, `base64`.

- Acepta como máximo 2 MiB después de decodificar.
- Rechaza base64 inválido, formatos no permitidos, firma incongruente, imagen malformada o dimensiones inseguras.
- Normaliza a WebP, genera original y miniatura y actualiza metadata.
- El contenido base64 nunca se registra.

### `removeAssetModelImage`

Entrada: `documentId`.

- Es idempotente cuando el Modelo no tiene imagen.
- Retira la metadata canónica y programa la limpieza de los objetos versionados con precondición de generación.
- Procesa operaciones recuperables antes y después de retirar la metadata.
- Reporta `asset-model-image-reconciliation-required` cuando una carga conserva un arrendamiento vigente o no existe evidencia suficiente del fin de ambas escrituras; el diálogo permanece recuperable y un reintento posterior procesa la evidencia disponible. Sin acuse y con cero o una variante observable, la operación continúa pendiente.
- Una operación sin acuse solo deja de bloquear cuando una ronda posterior observa previamente el acuse durable o ambas generaciones físicas, ejecuta los borrados protegidos y retira la evidencia técnica. Un acuse llegado durante el cierre exige otra ronda.
- El resultado solo es exitoso si, después del lote acotado, no quedan trabajos de limpieza ni operaciones recuperables; un remanente conserva referencias técnicas y exige reintento.

### `getAssetModelImageAccess`

Entrada: `documentId`, `variant: "thumbnail" | "original" | "both"`.

Salida:

```text
thumbnailUrl: string | null
originalUrl: string | null
expiresAt: string ISO-8601
version: string
```

- Solo firma las rutas versionadas de la metadata canónica vigente; conserva lectura compatible de metadata histórica mientras se retira naturalmente.
- La vigencia máxima es de cinco minutos.
- Una variante no solicitada se devuelve como `null`.

## Códigos funcionales

- `asset-model-name-required`
- `asset-model-name-too-long`
- `asset-model-number-too-long`
- `asset-model-notes-too-long`
- `asset-model-category-required`
- `asset-model-category-unavailable`
- `asset-model-manufacturer-required`
- `asset-model-manufacturer-unavailable`
- `asset-model-identity-exists`
- `asset-model-not-found`
- `asset-model-in-use`
- `asset-model-capacity-exceeded`
- `asset-model-reconciliation-required`
- `asset-model-image-required`
- `asset-model-image-too-large`
- `asset-model-image-type-not-allowed`
- `asset-model-image-invalid`
- `asset-model-image-upload-failed`
- `asset-model-image-reconciliation-required`

La interfaz traduce estos códigos a mensajes institucionales y no expone stack traces, rutas, hashes, contenido base64, URLs vencidas ni datos técnicos.

## Presentación

### Navegación

- `Configuraciones` permanece como grupo desplegable de primer nivel; `admin` ve todos los enlaces y `usuario` solo Modelos de activos cuando posee `modelosActivos.ver`.
- `Modelos de activos` es una opción secundaria de texto y navega a `/configuraciones/modelos-activos`.
- La opción está publicada porque el módulo fue implementado y autorizado.
- El orden vigente es `Categorías`, `Fabricantes`, `Modelos de activos`, `Campus`.
- Activos no aparece hasta contar con especificación e implementación propias.

### Página

- Encabezado institucional: etiqueta `Configuraciones`, título `Modelos de activos`, descripción y botón textual `Nuevo modelo`.
- Búsqueda automática a todo el ancho por nombre, categoría, fabricante, Modelo No. o notas.
- Paginación compartida de 10 registros por página.
- Tabla con columnas `Imagen`, `Nombre`, `Categoría`, `Fabricante`, `Modelo No.`, `Estado` y `Acciones`.
- Notas participa en búsqueda y formulario, pero no ocupa una columna.
- Imagen muestra miniatura cuadrada o placeholder institucional; no es enlace de navegación.
- Las acciones Editar, Activar/Desactivar y Eliminar usan iconos compartidos, tooltip y nombre accesible.
- Alta y edición usan `AppDialog`; no existen botones `Nuevo` anidados junto a los selectores.
- La selección local de imagen muestra nombre, tamaño, previsualización y acción para retirarla antes de guardar.
- Una imagen vigente ofrece acciones textuales accesibles `Reemplazar imagen` y `Eliminar imagen` dentro del formulario.
- Eliminar Modelo usa diálogo de confirmación e informa que no procede si existen Activos vinculados.
- Guardado, procesamiento de imagen y acciones concurrentes permanecen deshabilitados mientras exista una operación incompatible.
- Si los datos se guardan pero la imagen falla, el diálogo informa que el Modelo quedó guardado y permite reintentar la imagen sin duplicar el Modelo.
- El identificador confirmado se conserva aunque falle la recarga del listado; el formulario pasa a edición y distingue datos guardados, listado pendiente e imagen pendiente.
- Las respuestas de imagen se asocian a la generación del diálogo y no pueden actualizar otro Modelo abierto posteriormente.
- La renovación de miniaturas usa esperas de 1, 2 y 4 segundos, se limita a tres reintentos y se cancela al destruir la página o perder autorización.
- El diseño funciona desde 320 px; el formulario usa una columna en móvil y la tabla permite desplazamiento horizontal sin recortar acciones.

## Migración

- La pantalla no importa ni sincroniza Snipe-IT.
- La herramienta backend migrará Categorías y Fabricantes antes de Modelos.
- Cada Modelo externo se resolverá por su ID de Snipe-IT en un mapa técnico de migración no editable desde la aplicación.
- La herramienta descargará la imagen mediante la API autenticada de backend, verificará respuesta, tamaño y tipo y la procesará con el mismo pipeline de la aplicación.
- GIF se convertirá a un fotograma WebP definido por la migración; SVG se rasterizará únicamente si el parser seguro lo admite, de lo contrario quedará como incidencia sin bloquear los demás Modelos.
- El reporte separará creados, coincidencias, conflictos de identidad, imágenes convertidas, imágenes omitidas y errores.
- Activos solo podrán migrarse después de cerrar la reconciliación de Modelos e imágenes.

## Fuera de alcance

- Activos, asignaciones, personas, ubicaciones, compras, proveedores y responsivas.
- Amortización, cantidad mínima, serial obligatorio, EOL, campos personalizados o solicitudes de usuario.
- Creación rápida de Categorías o Fabricantes desde el modal.
- Varias imágenes, galería, recorte manual, cámara o edición gráfica.
- Importación o sincronización ejecutada desde la interfaz.
- Almacenamiento de identificadores de Snipe-IT como campos editables.
- Contador visible de Activos por Modelo.

## Decisiones confirmadas

1. Nombre, Categoría, Fabricante, Modelo No., Notas e Imagen son el alcance del formulario.
2. Modelo No. e Imagen son opcionales; Categoría y Fabricante son obligatorios.
3. La imagen admite 2 MiB, es reemplazable y eliminable; GIF/SVG históricos se convierten.
4. Notas participa en búsqueda, pero no aparece como columna.
5. No existen altas rápidas anidadas para Categorías o Fabricantes.
6. Los Activos heredarán la imagen central del Modelo.

## Decisiones técnicas aprobadas

1. Aprobar la unicidad Fabricante + Modelo No. y el fallback Fabricante + Nombre.
2. Aprobar la normalización WebP y generación automática de miniatura con la dependencia documentada en ADR-005.
3. Aprobar carga binaria mediante callable y Storage completamente cerrado a clientes.
4. Aprobar URLs firmadas de cinco minutos solicitadas solo para registros visibles.
5. Aprobar las nueve callables y la compensación documentada para operaciones Firestore/Storage.

## Primera apertura con mínimo cero

Desde Dashboard, el guard obtiene el perfil canónico mediante `listAssetModels({ operation: 'authorizeNavigation' })` y comprueba `modelosActivos.ver`. Solo se reutiliza el token vigente si coinciden su UID, rol y autorización y el servidor confirma que los claims siguen vigentes. El listado con entrada vacía vuelve a comprobar el permiso en el servidor y conserva la resolución por lotes de las referencias. Una denegación activa la revalidación ordinaria.

En los dominios oficiales de inventario-stg ambas lecturas usan la ruta de Hosting `/api/listAssetModels` en us-central1. La función usa mínimo cero y un paquete dedicado que excluye el procesamiento de imágenes y Storage. El SDK resuelve los demás entornos como antes. Las miniaturas conservan su autorización y se cargan después de las filas.

Nuevo modelo y Editar solicitan los catálogos sanitizados al abrir el diálogo. Se indica la espera, se permite cancelar o reintentar una lectura fallida y se habilita guardar cuando las opciones están disponibles. Una lectura tardía solo se aplica al diálogo y sesión vigentes. Al editar se conserva la opción histórica inactiva conforme al contrato existente.

La revisión `listassetmodels-00004-tov` y la versión de Hosting `9a7b4dd24091a5a9` sirven el incremento en inventario-stg. [Mediciones y verificación](pruebas.md#primera-fila-desde-dashboard).

## Etapa 3.5 · ACT-004 y AUD-FUN-001

Bloquear el cambio de categoría del modelo con una visita programada de sus activos. Sistemas debe cerrarla o cancelarla expresamente antes.

## 3.6 · Ampliación de RN-MOD-014 a 017

Conservar también el nativo privado de las nuevas cargas válidas. Confirmar y retirar las tres generaciones por versión. El acceso «original» del catálogo continúa entregando el WebP de visualización. La versión anterior sobrevive a cualquier error previo a confirmar. Las operaciones sin acuse conservan evidencia hasta probar finalización física o durable.

## Etapa 3.7 · Rendimiento y costos

Listar con las ventanas de 3.3, aprovechar el modelo elegido si está en la ventana y recuperar por ID si está fuera. Publicar o retirar la foto común invalida la proyección del buscador sin cambiar el cursor de nombres.

[Expediente de 3.7](../auditorias/etapa-3-7-rendimiento-costos.md).

## CAL-012 · Accesibilidad transversal

Vincular los mensajes de nombre, categoría, fabricante, número y notas a sus campos tras interacción, retirar el vínculo al corregirlos y dar acceso de teclado a la tabla. [Criterios y límites](../calidad/spec.md).
