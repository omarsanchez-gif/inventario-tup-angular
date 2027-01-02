# Modelo de datos

MOD-073 · El [contrato de revisión](migracion/etapa-4-8-revision.md) delimita control, fichas, reservas y saldos privados. Las áreas nuevas inicializan revisionBusquedaActivos en servidor. Completar ausencias con precondición, sin tocar el resto del documento.

## MOD-072 · Proyección de solo lectura

Se consultan numeroSerie del bien, modeloNo, fabricanteId y categoriaId del modelo y nombres asociados. areaDestinoId distingue destino físico y custodiaId identifica el vínculo. Sin evidencia de destino, asignado verdadero no implica por sí solo asignación personal. La proyección derivada caduca por sesión, perfil, revisión de área y revisión de catálogo. Sin campos persistentes nuevos.

**3.3.5 · Idempotencia.** `activos/{activoId}/operaciones_custodia/{solicitudId}` vincula la huella del comando, operador, activo, versión, referencias y territorios. En un único commit se actualizan el puntero de custodia y `areaDestinoId`, versión, revisión de búsqueda, historial, pendiente aplicable y, si hay cita, versión e invitación. El evento `custodia-{solicitudId}` de la visita conserva respuesta anterior, técnico y estado de aviso. `programadoPor` conserva el destinatario de la respuesta. El cursor de Modelos comprueba `control_catalogos/modelos.version` al listar. Los comprobantes no tienen acceso directo desde cliente.

**Custodia 3.3.2.** `activos/{id}/custodias/{vinculo}` conserva la entrega y, en su caso, la salida. El puntero vigente es `custodiaId`. Procedencia de cada extremo, tipo de destino, vigencia, vínculo anterior y salida permiten distinguir movimientos TUP e históricos sin exponer el lote a la vista. Hechos externos por instancia, clase e ID estable. El lote identifica recepción, nunca crea otra identidad. La transferencia une dos vínculos por un mismo hecho. Conservar operador, precisión, zona, referencia y literal acreditados sin inferirlos del área actual.

## Permisos de Responsivas · etapa 2

En `usuarios/{id}.permisos`, `misResponsivas` solo admite `ver`. `responsivas` admite `ver`, `generar`, `confirmarEntrega` y `anular`. En el alta de `usuario` solo la lista personal de Responsivas recibe `ver` dentro de este par. La ausencia de una clave equivale a lista vacía. Se reutiliza `areaIds` para el alcance general. Sin migración masiva.

## Estado

El modelo implementado comprende autorización, Categorías, Fabricantes, Modelos de activos, Campus y Áreas. Firestore Rules protege sus colecciones e índices técnicos; implementación y despliegue no crean documentos de negocio. Coordinaciones, Activos y migración continúan pendientes.

## Colección `usuarios`

El bloque `permisos` de cinco módulos pertenece a ADR-007 y su ampliación de Áreas del 20 de noviembre de 2026. La ausencia histórica de `campus` o `areas` se sanitiza como denegación para `usuario`.

```text
usuarios/{documentId}
  uid: string | null
  nombre: string
  correo: string
  rol: "admin" | "usuario"
  activo: boolean
  permisos:
    categorias: string[]
    fabricantes: string[]
    modelosActivos: string[]
    campus: string[]
    areas: string[]
    activos: string[]
    misResponsivas: string[]
    responsivas: string[]
    misMantenimientos: string[]
    mantenimientos: string[]
  fechaCreacion: Timestamp
  ultimoAcceso: Timestamp | null
```

Restricciones:

- `correo` se guarda normalizado a minúsculas y debe ser único.
- `uid` se asocia exclusivamente durante el bootstrap de autorización.
- `fechaCreacion` y `ultimoAcceso` usan tiempo de servidor.
- Cada lista de `permisos` usa las acciones del [mapa de Usuarios](modulo-usuarios/spec.md#modelo-de-permisos-autorizado) sin duplicados y en orden canónico.
- Toda acción distinta de `ver` requiere que la misma lista incluya `ver`.
- En el alta de `usuario`, `misResponsivas` y `misMantenimientos` contienen `["ver"]`. Las ocho listas restantes quedan vacías, sin áreas asignadas. `admin` obtiene acceso total por rol y se crea con el mapa vacío.
- La ausencia del campo en documentos anteriores se interpreta como mapa vacío para `usuario`; la implementación no requiere reescribirlos para denegar acceso.
- Cambiar el rol vacía todas las listas de `permisos` y la cobertura `areaIds`. Desactivar conserva el mapa, pero lo vuelve inefectivo.
- `permisos` incluye Áreas como permiso funcional global; no incluye Coordinaciones, alcance territorial de Activos, puestos o perfiles reutilizables.
- No se agregan entidades de Snipe-IT hasta aprobar su mapeo.

### Mapa canónico vigente con Áreas

El mapa completo vigente es:

```text
permisos:
  categorias: string[]
  fabricantes: string[]
  modelosActivos: string[]
  campus: string[]
  areas: string[]
```

- `campus` y `areas` utilizan el mismo vocabulario ordenado: `ver`, `crear`, `editar`, `cambiarEstado`, `eliminar`.
- Los documentos existentes que omitan `campus` o `areas` se leen con la lista ausente vacía para `usuario`; no se ejecutará una migración masiva.
- Las cinco listas de catálogos permanecen vacías al crear un perfil y al cambiar su rol.
- La escritura administrativa exige exactamente los cinco módulos vigentes. Un payload anterior de cuatro módulos falla con `user-permissions-contract-outdated`, de forma atómica, y conserva el mapa previo.
- Este cambio no agrega Campus, Coordinación o Área como alcance dentro del permiso ni crea colecciones nuevas.

## Colección `categorias`

```text
categorias/{categoriaId}
  nombre: string
  nombreNormalizado: string
  requiereResponsiva: boolean (opcional en documentos anteriores)
  notas: string | null
  activo: boolean
  cantidadActivos: number
  fechaCreacion: Timestamp
  fechaActualizacion: Timestamp
```

Restricciones:

- `categoriaId` es estable, generado por backend y no depende del nombre ni del identificador de Snipe-IT.
- `requiereResponsiva` inicia en falso por defecto. Una lectura antigua sin campo devuelve falso. Una edición que omite el campo conserva la decisión en la transacción.
- `nombre` se recorta, colapsa espacios internos y conserva su presentación legible; máximo 120 caracteres.
- `nombreNormalizado` se deriva en backend mediante Unicode NFKD, eliminación de diacríticos, conversión a minúsculas, colapso de espacios y recorte.
- `notas` se recorta; una cadena vacía se guarda como `null` y su longitud máxima es 1,000 caracteres.
- `activo` inicia en `true` y solo cambia mediante el caso de uso de estado.
- `cantidadActivos` inicia en `0`, es un entero no negativo y funciona como contador derivado administrado exclusivamente por backend.
- La fuente canónica del conteo serán los futuros documentos de Activos; incluye todos los activos existentes asociados mediante su Modelo, sin distinguir asignación o estado operativo, y excluye los eliminados.
- Crear, eliminar, restaurar o cambiar la pertenencia de un activo deberá ajustar el contador correspondiente de forma atómica. La migración deberá calcularlo y reconciliarlo antes de publicar sus resultados.
- `cantidadActivos` es un read model para listado y no basta para decidir si una categoría puede eliminarse: también pueden existir Modelos sin activos que la referencien.
- `fechaCreacion` y `fechaActualizacion` usan tiempo del servidor; la fecha de creación es inmutable.
- Una futura entidad Modelo de activo referenciará `categoriaId`; no se duplica el nombre de la categoría como fuente canónica.

## Índice técnico `categorias_nombres`

```text
categorias_nombres/{nombreKey}
  categoriaId: string
  nombreNormalizado: string
```

`nombreKey` es el SHA-256 hexadecimal de `nombreNormalizado`. La categoría y su reserva de nombre se crean, renombran o eliminan en una transacción. Ningún cliente puede leer o escribir este índice. Esta decisión se desarrolla en ADR-003.

## Colección `fabricantes`

Este contrato fue aprobado para el módulo Fabricantes el 7 de noviembre de 2026.

```text
fabricantes/{fabricanteId}
  nombre: string
  nombreNormalizado: string
  notas: string | null
  activo: boolean
  fechaCreacion: Timestamp
  fechaActualizacion: Timestamp
```

Restricciones:

- `fabricanteId` es estable, generado por backend y no depende del nombre ni del identificador de Snipe-IT.
- `nombre` se recorta, colapsa espacios internos y conserva su presentación legible; máximo 120 caracteres.
- `nombreNormalizado` se deriva en backend mediante Unicode NFKD, eliminación de diacríticos, conversión a minúsculas, colapso de espacios y recorte.
- `notas` se recorta; una cadena vacía se guarda como `null` y su longitud máxima es 1,000 caracteres.
- `activo` inicia en `true` y solo cambia mediante el caso de uso de estado.
- `fechaCreacion` y `fechaActualizacion` usan tiempo del servidor; la fecha de creación es inmutable.
- Una futura entidad Modelo de activo referenciará `fabricanteId`; no duplicará el nombre como fuente canónica.
- No se almacenan datos de compra o soporte del fabricante ni datos del comercio, distribuidor o plataforma de adquisición.

## Índice técnico `fabricantes_nombres`

```text
fabricantes_nombres/{nombreKey}
  fabricanteId: string
  nombreNormalizado: string
```

`nombreKey` es el SHA-256 hexadecimal de `nombreNormalizado`. El fabricante y su reserva de nombre se crean, renombran o eliminan en una transacción. Ningún cliente puede leer o escribir este índice.

## Colección `modelos_activos`

Este contrato fue aprobado para Modelos de activos el 7 de noviembre de 2026. La colección se materializa únicamente mediante una alta administrativa autorizada; el despliegue no crea datos.

```text
modelos_activos/{modeloId}
  nombre: string
  nombreNormalizado: string
  categoriaId: string
  fabricanteId: string
  modeloNo: string | null
  modeloNoNormalizado: string | null
  notas: string | null
  activo: boolean
  imagen: {
    contentType: "image/webp"
    originalSize: number
    thumbnailSize: number
    sha256: string
    version: string
    storageLayout: "versioned-v2"
    originalGeneration: string
    thumbnailGeneration: string
    fechaActualizacion: Timestamp
  } | null
  fechaCreacion: Timestamp
  fechaActualizacion: Timestamp
```

Restricciones:

- `modeloId` es estable, generado por backend e independiente del nombre y del identificador de Snipe-IT.
- `nombre` se recorta, colapsa espacios internos y conserva su presentación; máximo 120 caracteres.
- `nombreNormalizado` usa Unicode NFKD, elimina diacríticos, convierte a minúsculas, colapsa espacios y recorta.
- `categoriaId` y `fabricanteId` referencian documentos canónicos; no se persisten sus nombres dentro del Modelo.
- `modeloNo` conserva presentación, se recorta y colapsa espacios; una cadena vacía se guarda como `null`.
- `modeloNoNormalizado` aplica la misma normalización de texto y queda `null` cuando `modeloNo` no existe.
- `notas` se recorta; una cadena vacía se guarda como `null` y admite máximo 1,000 caracteres.
- `activo` inicia en `true` y solo cambia mediante el caso de uso de estado.
- `imagen` es metadata administrada por backend; no contiene URLs ni contenido binario.
- `version` cambia después de cada sustitución válida y permite invalidar presentaciones anteriores.
- `storageLayout`, `originalGeneration` y `thumbnailGeneration` vinculan la metadata con los dos objetos exactos confirmados; los documentos históricos sin esos campos se interpretan como `legacy-v1` hasta su siguiente sustitución o eliminación.
- `fechaCreacion`, `fechaActualizacion` e `imagen.fechaActualizacion` usan tiempo del servidor.

## Índice técnico `modelos_activos_claves`

```text
modelos_activos_claves/{claveKey}
  modeloId: string
  fabricanteId: string
  tipo: "modeloNo" | "nombre"
  valorNormalizado: string
```

- Con `modeloNo`, la clave lógica es `fabricanteId + modeloNoNormalizado`.
- Sin `modeloNo`, la clave lógica es `fabricanteId + nombreNormalizado`.
- `claveKey` es el SHA-256 hexadecimal de la clave lógica con separadores no ambiguos.
- Modelo y reserva se crean, renombran o eliminan en una transacción.
- Cambiar Fabricante, Nombre o Modelo No. sustituye la reserva cuando cambia la clave lógica.
- Ningún cliente puede leer o escribir el índice.

## Objetos de Storage

Bucket de staging: `inventario-stg.firebasestorage.app`, ubicación regional `US-CENTRAL1`, clase Standard. Producción no tiene bucket autorizado.

```text
modelos-activos/{modeloId}/versiones/{version}/original.webp
modelos-activos/{modeloId}/versiones/{version}/thumbnail.webp
```

- Las rutas son deterministas por `modeloId` y `version`, son inmutables y no se guardan como URLs públicas.
- `original.webp` se orienta según EXIF, elimina metadatos y limita sus dimensiones máximas a 1,600 × 1,600 píxeles sin ampliar imágenes pequeñas.
- `thumbnail.webp` limita sus dimensiones a 256 × 256 píxeles sin deformar.
- Los objetos solo se escriben o eliminan con Admin SDK; Storage Rules mantiene denegación total para clientes.
- La callable de acceso entrega URLs firmadas de corta duración únicamente después de revalidar al administrador canónico.
- Un fallo entre Storage y Firestore se resuelve mediante compensación y un estado funcional de reconciliación; ninguna URL se persiste en Firestore.
- Las rutas históricas `modelos-activos/{modeloId}/original.webp` y `thumbnail.webp` se leen y limpian de forma compatible, pero ninguna carga nueva vuelve a escribirlas.

## Colección técnica `modelos_activos_limpiezas`

```text
modelos_activos_limpiezas/{operacionId}
  modeloId: string
  version: string
  originalPath: string
  thumbnailPath: string
  originalGeneration: string | null
  thumbnailGeneration: string | null
  estado: "pendiente"
  fechaCreacion: Timestamp
  fechaActualizacion: Timestamp
```

- `operacionId` es el SHA-256 de `modeloId + version`, por lo que reintentar la misma limpieza no crea trabajos duplicados.
- El trabajo se crea en la misma transacción que retira o sustituye la metadata, o como compensación persistente si una carga no se confirma.
- Cada objeto nuevo se elimina con precondición de generación; una versión anterior nunca apunta a las rutas de una versión posterior.
- El trabajo se elimina únicamente después de confirmar la limpieza idempotente de original y miniatura.
- Ningún cliente puede leer o escribir esta colección y no se ejecuta una migración masiva de imágenes históricas.

## Colección técnica `modelos_activos_operaciones_imagen`

```text
modelos_activos_operaciones_imagen/{operacionId}
  modeloId: string
  version: string
  originalPath: string
  thumbnailPath: string
  originalGeneration: string | null
  thumbnailGeneration: string | null
  estado: "cargando" | "lista" | "cancelada" | "limpiando"
  cargaFinalizada: boolean
  leaseUntil: Timestamp
  fechaCreacion: Timestamp
  fechaActualizacion: Timestamp
```

- La operación se crea antes de escribir el primer objeto y `operacionId` coincide con la versión UUID de esa carga.
- `cargando` identifica una carga dentro de su arrendamiento; `lista` confirma ambas variantes y generaciones, pero todavía no la metadata canónica.
- `cargaFinalizada` comienza en `false` y solo pasa a `true` cuando el escritor observa que ambas escrituras terminaron, hayan aprobado o fallado. Vencer o reclamar el arrendamiento no cambia por sí solo este dato.
- La transacción de confirmación exige operación vigente, actualiza `modelos_activos.imagen`, agenda la limpieza de la versión anterior y elimina la operación.
- `cancelada` y toda operación no canónica cuyo arrendamiento venció son elegibles para recuperación. Antes de tocar Storage se reclaman como `limpiando` y se vuelven a contrastar con la metadata canónica.
- Un fallo de recuperación conserva el documento técnico y sus rutas. Si `cargaFinalizada` es `false`, incluso una limpieza que todavía no encuentra objetos conserva la operación como tombstone cancelado porque las escrituras pueden materializarse después.
- La operación solo se elimina cuando la metadata canónica confirma esa misma versión o cuando una ronda protegida por acuse durable previo o por ambas generaciones físicas confirmó sus dos borrados. La ausencia aislada del documento técnico nunca equivale a versión canónica.
- La decisión de cerrar una ronda se basa exclusivamente en lo observado antes de sus borrados: acuse durable previo o ambas generaciones físicas previas. Si el acuse cambia de `false` a `true` durante la ronda, se conservan la operación y las generaciones más recientes y se exige otra limpieza.
- Un escritor terminado sin acuse se identifica sin modificar `cargaFinalizada`: si la recuperación descubre simultáneamente original y miniatura con generaciones válidas en las rutas exclusivas de esa versión, ambos `save` ya finalizaron en Storage. Esas generaciones se usan como barrera física y la operación se elimina únicamente después de borrar ambas con precondición.
- Si falta el acuse y no se observan ambas generaciones, la operación permanece `cancelada` con sus rutas y evidencia conocida. El estado funcional es reconciliación pendiente; `setAssetModelImage`, `removeAssetModelImage` o `deleteAssetModel` vuelven a ejecutar el flujo autorizado sin edición manual ni TTL destructivo.
- `setAssetModelImage`, `removeAssetModelImage` y el reintento de `deleteAssetModel` retoman operaciones abandonadas; una operación activa impide declarar completa la limpieza de un Modelo eliminado.
- Las generaciones se descubren desde Storage cuando una caída impidió persistirlas. Las eliminaciones utilizan precondición de generación y nunca alcanzan otra versión.
- Los clientes no pueden leer o escribir esta colección; no se migran ni reescriben imágenes históricas.

## Colección `campus`

Este contrato fue aprobado el 9 de noviembre de 2026. La colección solo se materializa mediante un alta administrativa autorizada; el despliegue no crea datos.

```text
campus/{campusId}
  codigo: string
  codigoNormalizado: string
  nombre: string
  nombreNormalizado: string
  notas: string | null
  activo: boolean
  cantidadAreas: number
  cantidadActivos: number
  fechaCreacion: Timestamp
  fechaActualizacion: Timestamp
```

Restricciones:

- `campusId` es estable, generado por backend e independiente del código, nombre e identificadores externos.
- `codigo` se recorta, convierte a mayúsculas y admite letras sin diacríticos, números y guion medio; máximo 20 caracteres.
- `codigoNormalizado` es la representación canónica en mayúsculas y sin diacríticos usada para unicidad.
- `nombre` se recorta, colapsa espacios y conserva su presentación; máximo 120 caracteres.
- `nombreNormalizado` usa Unicode NFKD, elimina diacríticos, convierte a minúsculas, colapsa espacios y recorta.
- `notas` se recorta; una cadena vacía se guarda como `null` y admite máximo 1,000 caracteres.
- `activo` inicia en `true` y solo cambia mediante el caso de uso de estado.
- `cantidadAreas` y `cantidadActivos` inician en `0`, son enteros no negativos y solo backend podrá mantenerlos o reconciliarlos.
- No se embeben arreglos de Áreas, Coordinaciones, Usuarios o Activos.
- Las relaciones futuras referenciarán `campusId`; no usarán código ni nombre como clave foránea.
- `fechaCreacion` y `fechaActualizacion` usan tiempo del servidor; la fecha de creación es inmutable.

## Índice técnico `campus_claves`

```text
campus_claves/{claveKey}
  campusId: string
  tipo: "codigo" | "nombre"
  valorNormalizado: string
```

- `claveKey` es el SHA-256 hexadecimal de `tipo + valorNormalizado` con separadores no ambiguos.
- Código, nombre y sus dos reservas se crean, modifican o eliminan en una transacción.
- Ningún cliente podrá leer o escribir este índice.

## Colección `areas`

```text
areas/{areaId}
  campusId: string
  nombre: string
  nombreNormalizado: string
  notas: string | null
  activo: boolean
  fechaCreacion: Timestamp
  fechaActualizacion: Timestamp
```

- `areaId` es estable y generado por backend. `campusId` referencia un documento canónico de `campus`.
- `nombre` admite 120 caracteres; `nombreNormalizado` usa NFKD, elimina diacríticos y selectores de variación, usa minúsculas, colapsa espacios y se recorta. La identidad normalizada debe conservar contenido visible y nunca puede quedar vacía.
- `notas` admite 1,000 caracteres, se recorta y una cadena vacía se almacena como `null`.
- Todo registro inicia activo. Estado, normalización y fechas no son editables por clientes.
- El contador `campus.cantidadAreas` incluye todos los documentos existentes, activos e inactivos.
- Las mutaciones ordinarias exigen que `cantidadAreas` sea un entero no negativo. La reconciliación es la única operación que puede reparar un valor derivado ausente, nulo, negativo, no entero o de tipo inválido a partir de las relaciones canónicas; el diagnóstico no inventa un valor anterior numérico.

## Índice técnico `areas_claves`

```text
areas_claves/{claveKey}
  areaId: string
  campusId: string
  nombreNormalizado: string
```

- `claveKey` es SHA-256 de `campus + campusId + nombre + nombreNormalizado` con separadores no ambiguos.
- Área, reserva y contadores afectados se crean, transfieren o eliminan en una transacción.
- Ningún cliente puede leer o escribir esta colección.

## Lectura de activos individuales

La colección privada `activos` contiene bienes publicados con `placa`, `nombre`, `placaClave`, `nombreClave` (texto normalizado a minúsculas), `areaId`, `modeloId`, `estado`, `tipoEstado` (deployable, undeployable, pending o archived), `asignado` y los valores opcionales `numeroSerie`, `notas`, `precioCompra`, `fechaCompra`, `fechaVerificacion`. Las fechas de ficha usan AAAA-MM-DD. Los documentos pendientes de clasificación quedan fuera de esta colección. `usuarios.areaIds` contiene identificadores distintos, con lista vacía por defecto. La cobertura es independiente del catálogo global de Áreas.

El alta reserva `activos_placas/{sha256(placaClave)}` con el ID del bien y la clave normalizada. La consulta por `placaClave` también protege los bienes publicados antes de introducir las reservas. El alta guarda el UID del autor y la fecha del servidor. La carga posterior deberá respetar la misma reserva y los contadores de Campus y Categoría.

`inventario_configuracion/serie_placas` registra `lote`, `placaCorte` y `ultimaPlaca`. La herramienta de corte crea el documento una vez con la evidencia de la extracción. Cada alta posterior actualiza `ultimaPlaca` junto con el activo, su reserva institucional y sus contadores. El cliente solo recibe el modo de captura.

En modo automático, `solicitudId` identifica el intento del formulario. El servidor vincula su identificador al UID y guarda `solicitudAltaHash` en el activo para devolver la misma ficha al repetir la misma solicitud.

### Revisión de búsqueda de Activos por área

El alta y cada cambio efectivo de estado actualizan `areas/{id}.revisionBusquedaActivos` con fecha del servidor en la transacción del bien. La importación y cualquier escritura futura que afecte la búsqueda deben actualizar esta marca en cada área afectada, incluidas ambas si cambia la adscripción. Las áreas antiguas siguen siendo consultables. La búsqueda relee las etiquetas vigentes de Modelo, Campus y Área y no copia fotos a los bienes.

En Activos, la edición completa usa la versión compartida `versionEstado`. El registro privado `cambios_estado/{solicitudId}` también admite ediciones de ficha con `campos` (nombres modificados), `areaAnterior`, `areaId` de destino y `huella` de la solicitud para reintentos. El servidor mantiene los contadores de los dos campus o categorías cuando cambian y actualiza la revisión de búsqueda de ambas áreas. La edición manual de `asignado` admite true, false o null.

## Custodia personal de activos

El registro de cada entrega se guarda en `activos/{id}/custodias/{solicitudId}`. `responsableNombre` conserva el nombre de la entrega vigente para la tabla y la búsqueda. La entrega copia ese nombre y la devolución lo limpia en la misma transacción que actualiza la revisión de búsqueda del área. Los bienes anteriores con custodia abierta resuelven el nombre desde ese movimiento. `custodiaId` apunta a la entrega abierta y `usuarios/{id}.conHistorialCustodia` protege al destinatario frente a la eliminación. El cierre guarda su propia solicitud en la entrega. La ficha lee el historial por fecha de entrega. Una asignación relaciona el ID del activo con `usuarios/{documentId}` del destinatario. La ficha tendrá una referencia opcional a la entrega vigente. Cada entrega conservará su identificador, el destinatario, el área en el momento de la entrega, la fecha del servidor y el UID del operador. La devolución completará ese mismo registro con área, fecha y operador de cierre. Las entregas cerradas siguen vinculadas al mismo bien si cambia de área, estado o responsable.

La operación actualizará en una transacción la referencia vigente, el indicador `asignado`, la versión compartida con Editar y el historial. Un identificador de solicitud distinguirá la repetición de la misma operación de otra solicitud sobre una versión vencida. La validación de la actividad del destinatario al entregar y la protección frente a eliminar un usuario referenciado deben ser consistentes con escrituras concurrentes. La placa, su reserva y los contadores de Campus y Categoría se conservan en cada entrega o devolución. [Reglas de Activos](modulo-activos/spec.md#asignación-de-activos-a-usuarios)

## Responsivas · etapa 5

`responsivas_configuracion/plantilla` guarda revisión de concurrencia, número de versión activa, borrador opcional y auditoría (fecha del servidor, ID y nombre del administrador). `responsivas_plantillas/{version}` conserva una copia inmutable de la plantilla publicada, versión y auditoría. La configuración agrupa identidad, textos y alineaciones, firmantes con ID, nombre, cargo y etiqueta, diseño y propuesta de serie. El logotipo opcional es un PNG normalizado de hasta 160 KiB incluido en la configuración. El historial lista solo metadatos y carga una versión bajo demanda.

`responsivas_configuracion/serie` registra prefijo, dígitos, corte, último reservado y auditoría. Sin documento equivale a serie no iniciada. Leer la posible colisión de `responsivas_folios/{folio}` antes de cambiar la serie. Nunca crear una reserva en esta etapa.

## Responsivas · etapa 4

Consulta sin escrituras ni índices compuestos nuevos. Cruzar `responsivas.areaId` con `areaEntrega`, el par activo y custodia, titular y fecha. Usar los nombres de la entrega y la placa, nombre y serie disponibles del bien. Resolver la marca a partir del modelo de entrega. No copiar campos privados ni inferir la obligación desde la categoría actual.

## Responsivas (propuesta)

### Etapa 3. Datos al asignar

- En `activos/{activoId}/custodias/{custodiaId}`, además de `areaEntrega`, `usuarioId` y la fecha existentes, se guardan `requiereResponsiva` (booleano), `responsivaId` (ID o nulo), `modeloId`, `modeloNombre`, `categoriaId`, `categoriaNombre`, `areaNombre`, `campusId`, `campusNombre` y `campusCodigo`. Solo se añaden en nuevas entregas. La devolución no altera estos campos.
- Si se exige documento, `responsivas/{responsivaId}` se crea una vez. El ID es el SHA-256 hexadecimal del JSON compacto de `[activoId, custodiaId]` en UTF-8. Contiene `activoId`, `custodiaId`, `usuarioId`, `areaId` de entrega, `fechaEntrega` del servidor compartida con la custodia, `requiereResponsiva: true`, `estado: "pendiente"`, `version: 1` y `emisionVigenteId: null`. No existe campo de folio ni datos de emisión. Sin copias de correo, UID, notas ni imágenes en el expediente.
- El campo ausente en una categoría existente equivale a falso. La ausencia de decisión en una custodia anterior significa «Por revisar».
- Si la decisión es falsa no existe expediente para ese par. Sin índices nuevos. Para conocer la vigencia se consulta la custodia original. Una futura vista no debe tratar un pendiente de custodia cerrada como una entrega vigente.

### Diseño para etapas posteriores

Contratos de [RN-RESP-001 a RN-RESP-018](modulo-responsivas/spec.md).

- `responsivas/{expedienteId}` identifica de forma determinista el par `activoId` y `custodiaId`. Conserva `usuarioId` de Usuarios, área y fecha de entrega, decisión, referencia a emisión vigente, estado documental, versión y referencia a la devolución. La custodia sigue siendo la fuente de vigencia. La proyección para consultas cambia en la misma transacción de cierre.
- `responsivas/{expedienteId}/emisiones/{emisionId}` conserva folio, versión de plantilla, datos impresos de RN-RESP-010, fecha de emisión, operador, referencia privada al original, generación del objeto y huella de integridad. No se sobrescribe una emisión. Una sustitución apunta al ID anterior. Representar el dinero en unidades menores con moneda explícita y ausencia como `null`, distinta de cero.
- `responsivas/{expedienteId}/eventos/{solicitudId}` conserva acción, emisión afectada, actor, fecha del servidor, versión y datos mínimos de confirmación, anulación o cierre. La fecha efectiva de firma y entrega es una fecha civil institucional. Los eventos internos no forman parte de la respuesta personal.
- `responsivas/{expedienteId}/avisos/{emisionId}` registra un único intento de aviso por confirmación. Guardar estado y fecha de creación del servidor y, si hubo transporte, su resultado y fecha de actualización. No copiar dirección, cuerpo, datos del titular ni notas. El evento de confirmación permanece inmutable. La ausencia de aviso en una confirmación antigua no dispara envíos retroactivos.
- `responsivas_configuracion/serie` conserva prefijo, corte conciliado y último número reservado. `responsivas_folios/{folio}` vincula cada reserva con su emisión e intento lógico. `responsivas_configuracion/plantilla` apunta a la versión publicada en `responsivas_plantillas/{version}`, con identidad, textos, moneda y referencias a firmantes predeterminados. Los nombres y cargos impresos se fijan en la emisión.
- La proyección personal de cada emisión añade `estadoFisico` desde `datos.formulario.estadoFisico` (valor reconocido o `null` si falta). No se consulta el activo actual ni se migran documentos.
- Original privado en `responsivas/{expedienteId}/{emisionId}/original.pdf`. Vista previa transitoria. Sin campo ni objeto para archivos firmados. La eliminación de una referencia de catálogo no modifica originales previos.

Prever consultas paginadas por titular o por área documental, situación y fecha de entrega, con ID de desempate. Revisar índices y costes con datos sintéticos antes de habilitar búsqueda y totales. El listado no descarga archivos ni resultados de otras áreas para filtrarlos en el cliente.

## Persistencia de la etapa 6

La primera emisión usa el ID estable `inicial` dentro de cada expediente. La reserva transaccional registra el folio en el expediente y en el registro institucional, actualiza `ultimoReservado` y crea la emisión en fase `reservada`, con datos documentales, referencia a la versión inmutable de plantilla y la miniatura normalizada transitoria. La finalización almacena generación y SHA-256 del PDF privado, elimina la miniatura transitoria y cambia el expediente a `por_firmar`.

En nuevas emisiones de responsivas, `datos.origenValor = "precioCompra"` identifica el importe tomado de `activos.precioCompra`. La reserva conserva los centavos o `null`, la moneda, los nombres y cargos oficiales de su versión. Las reservas anteriores conservan la interpretación histórica de valor documental y cada descarga recupera el archivo original.

### Confirmación de firma y entrega

La emisión inicial admite un único evento inmutable en `responsivas/{id}/eventos/confirmar-inicial`. Registra acción, emisión, folio, operador canónico y nombre al confirmar, ambas declaraciones, observaciones internas, fecha efectiva civil, hora del servidor y versiones anterior y resultante. En la misma transacción el expediente avanza de `por_firmar` a `firmada_entregada` e incrementa su versión. La serie, el original y la custodia conservan sus datos.

### Proyección personal de emisiones

La etapa 8 lee el expediente por el ID de Usuarios del receptor. La fecha de devolución de su custodia decide la vista. Placa y nombre del bien se leen de la instantánea de la emisión. Se conserva la relación original aunque otra persona reciba el mismo equipo. La consulta y la descarga son operaciones de lectura.

### Responsivas · etapa 9

Cada entrega conserva un expediente. La primera emisión sigue en `emisiones/inicial`. Las sustituciones usan `sustitucion-<versión>` y un objeto original independiente bajo la ruta de su emisión. El expediente conserva el identificador de la siguiente emisión al anular y el vínculo a la anterior. Cada emisión anulada conserva su motivo, responsable, fecha y estado anterior. Los eventos de confirmación se identifican por emisión. La custodia sigue siendo la fuente de fecha, operador y área de devolución.

## Mantenimiento de equipos · Etapa 1

Se reutilizan `activos.modeloId`, `modelos_activos.categoriaId`, el documento de Categorías y `activos.tipoEstado`. `MANTENIMIENTO_CATEGORIA_ID` identifica la categoría del entorno en Functions. Se verificó por nombre únicamente al vincular staging. No se copia estado en activos, modelos o categorías. [Spec](modulo-mantenimiento/spec.md).

## Mantenimiento de equipos · Etapa 2

El mapa de usuarios admite misMantenimientos (ver) y mantenimientos (ver, programar, registrar). Las claves ausentes en perfiles previos equivalen a listas vacías. Los permisos se guardan con versionPermisos 5. [Contrato de Mantenimiento](modulo-mantenimiento/spec.md#etapa-2-permisos-y-navegación).

## Mantenimiento · Programación de visitas

El campo opcional activos.mantenimientoProgramadoId referencia mantenimientos/{visitaId}. La visita almacena activoId, placa, areaId, custodiaId y usuarioCustodioId opcionales, estado programada, fechaProgramada civil, versión, operador y fechas de registro. eventos/{solicitudId} conserva versión esperada, identidad del operador y transición de fechas. La reserva, la visita y el evento se escriben en una transacción. [Especificación](modulo-mantenimiento/spec.md#etapa-3-programar-y-reprogramar-visitas).

## Mantenimiento · Consulta general

La consulta lee el puntero de la agenda en Activos y los documentos de visitas de la etapa 3. Un índice de activos por areaId y mantenimientoProgramadoId permite consultar las computadoras programadas por cobertura. El área de programación permanece en la visita como dato de la operación. [Especificación](modulo-mantenimiento/spec.md#etapa-4-ver-mantenimientos-generales).

## Mantenimiento · Selección múltiple

La selección múltiple reutiliza la visita y el evento individual de la etapa 3. La selección y el resultado del lote son transitorios. [Programación](modulo-mantenimiento/spec.md#selección-múltiple-para-programar-visitas).

## Mantenimiento · Registro de actividades

El documento de la visita admite actividades, versionActividades, actividadesPor y actividadesActualizadasEn. Cada respuesta guarda id, estado y observacion (hasta 1000 caracteres). Su ausencia en una visita anterior equivale a la versión cero. Un evento por solicitud conserva autor, área, versión y huella del contenido. [Registro de actividades](modulo-mantenimiento/spec.md#etapa-5-registrar-las-actividades-de-una-visita).

**[Plantilla de mantenimiento](modulo-mantenimiento/spec.md#etapa-6-plantilla-configurable).** mantenimiento_configuracion/plantilla guarda revisión, versión publicada y borrador. mantenimiento_plantillas/{version} guarda cada publicación inmutable con fecha y autor. plantillaVersion en la visita referencia esa publicación. La ausencia del campo equivale a la versión inicial 0.

Desde [RN-MAN-046](modulo-mantenimiento/spec.md#correcciones-generales--etapa-6), las nuevas plantillas omiten `institucion` y `unidad`. En las versiones y borradores anteriores se descartan ambos textos al leer sin reescribir el original. Se conservan `logoInstitucion`, `logoUnidad`, el título para metadatos y los demás campos de la plantilla.

**[PDF de mantenimiento](modulo-mantenimiento/spec.md#etapa-7-hoja-de-mantenimiento-en-pdf).** La hoja de campo usa plantillaVersion y datos actuales del equipo. La operación es de lectura y no persiste PDF, folios, capturas ni eventos.

**[Franjas de mantenimiento](modulo-mantenimiento/spec.md#etapa-8-horario-semanal-y-cupos).** mantenimiento_configuracion/horarios contiene revision, franjas (dia ISO, inicio, fin, cupo), actualizadoPor y fechaActualizacion. mantenimiento_cupos/{fecha} guarda ocupados por intervalo HH:mm-HH:mm. La visita guarda franja y revisionHorario cuando aplica. Sus eventos registran franjaAnterior, franjaNueva y revisionHorario. Los documentos anteriores sin franja continúan vigentes.

**[Aviso de mantenimiento](modulo-mantenimiento/spec.md#etapa-9-aviso-de-programación-por-correo).** Los eventos de programación de mantenimientos/{visita}/eventos/{solicitud} incorporan avisoCorreo y, al finalizar el intento, fechaAviso. Sin guardar dirección, contenido o respuesta del proveedor. Los eventos anteriores se conservan sin migración.

**[Invitación de mantenimiento](modulo-mantenimiento/spec.md#etapa-10-responder-a-la-invitación).** En `mantenimientos/{visita}`, `invitacionId` es una referencia aleatoria de 192 bits codificada en hexadecimal o nula. `respuestaInvitacion` es nula hasta la respuesta (`aceptada` o `cambiada`). Cada reprogramación administrativa renueva ambos campos. La respuesta se registra en `eventos/respuesta-{invitacionId}` con acción, autor, área, custodio, custodia, fechas, franjas, revisión, versiones y hora del servidor. Antes de la primera respuesta, `actualizadoPor` identifica el UID que programó o reprogramó la invitación vigente. Se toma en la misma transacción antes de sustituirlo por el autor de la respuesta. El evento de respuesta que origina el aviso incorpora `avisoCorreo` y, al completar el intento de envío, `fechaAviso`, sin almacenar direcciones ni cuerpo. Se actualizan la versión de agenda y, si cambia el horario, los cupos existentes. Sin colecciones, índices compuestos ni migraciones adicionales.

[Cierre y hallazgos](modulo-mantenimiento/spec.md#etapa-11-cierre-y-seguimiento-de-hallazgos). En `mantenimientos/{visita}`, estado `realizada` y mapa `cierre` con areaId, area, placa, equipo, custodio, tecnico, fechaRealizada, observaciones, pendientes y hallazgos ordenados (descripcion, solucion nula o texto, resueltoPor y fechaResolucion al resolver). Se guardan cerradoPor, fechaCierre, version incrementada y la autoría de la última actualización. Se conserva la plantilla y la captura. El cierre sin anomalías crea las respuestas en `actividades`, `versionActividades` 1, `actividadesPor` y `actividadesActualizadasEn`. El único evento de cierre guarda además `sinAnomalias` verdadero para distinguir la declaración de una captura individual. El índice simple automático de cierre.areaId delimita la consulta. Se retiran mantenimientoProgramadoId del activo y la ocupación de esa franja. Los eventos `cierre-{solicitudId}` y `solucion-{solicitudId}` guardan acción, operador, área, hora, versión, huella y, al resolver, índice del hallazgo. Sin migración.

**Mantenimiento, etapa 12.** En `mantenimientos/{id}`, `cierre.avisoCorreo` y el `avisoCorreo` del evento de cierre utilizan el vocabulario de la programación. Tras el intento se actualizan juntos con `fechaAviso` de servidor en cada uno. Un estado ausente se interpreta como `sin_registro`. El resultado no modifica la versión de la visita, el aviso de programación ni los hallazgos. Sin copias del mensaje, destinatario ni credenciales. No requiere migración.

**Mantenimiento, etapa 13.** En nuevos cierres, `cierre.usuarioCustodioId` referencia el documento de Usuarios y `cierre.custodiaId` la entrega en `activos/{activoId}/custodias`. Se registran juntos en el cierre o quedan nulos sin vínculo comprobable. Son independientes de los campos de programación en la raíz. Para realizadas se consulta por el nuevo identificador de usuario y se comprueba la entrega histórica. Los cierres sin ambos campos se conservan en generales. No hay migración, colecciones ni índices compuestos nuevos.

**Mantenimiento, etapa 14.** Consulta por igualdad en `mantenimientos.activoId`, vínculo vigente con `activos.mantenimientoProgramadoId` y proyección del resumen de `cierre` según `cierre.areaId`. No se copia el historial al activo ni se necesitan migraciones o índices nuevos.

## Etapa 3.5 · Territorio, custodia y reserva

- Las altas de responsivas y los cambios de estado conservan identificadores y rótulos de la operación. Las devoluciones incorporan `areaDevolucionNombre` y `campusDevolucionId`. El cierre conserva el campus de realización y los identificadores de custodia disponibles. Los campos anteriores ausentes quedan desconocidos, sin rellenar originales.
- `mantenimientos/{id}` admite `cancelada`. Conserva actividades y `respuestaInvitacion`, anula `invitacionId` y guarda `cancelacion` con motivo, fecha del servidor, operador, solicitud y territorio. `eventos/cancelar-{solicitudId}` conserva huella, versiones, fecha y franja anteriores. Se retira el vínculo de agenda del activo y se descuenta la reserva una vez. Una cancelación no constituye un mantenimiento realizado.
- Los índices de grupo para custodias y cambios de estado y el compuesto de activo por modelo y cita se declaran en [firestore.indexes.json](../firestore.indexes.json). Su publicación y verificación en el entorno de destino requieren autorización separada. Las consultas de protección se limitan a una coincidencia por referencia y bloquean el cambio ante incertidumbre.

## 3.6 · Fotografías

En modelos_activos y activos, imagen es el descriptor principal privado. Se mantiene versioned-v2 con tres objetos para las altas nuevas, identificadas por nativeGeneration. original.webp es la visualización, thumbnail.webp la miniatura y native el archivo recibido. Registrar clase, titular, referencia de origen opaca, versión, transformación, estado, tipo, dimensiones, bytes y SHA-256 del nativo, tamaños y huellas WebP y generaciones. Cada toma adicional de origen conserva su identidad privada sin desplazar la principal. Los registros previos sin nativo se conservan como derivados. Trabajos y operaciones incluyen nativePath y nativeGeneration solo en el protocolo ampliado. Para bienes se separan activos_operaciones_imagen y activos_limpiezas. La revisión de búsqueda del área cambia al publicar o retirar foto individual. Sin permisos directos de cliente.

Las subcolecciones privadas operaciones_foto y fuentes_foto de cada titular almacenan respectivamente el recibo de la publicación (huella del operador y la operación como ID, hash, referencia, versión y fecha) y la reserva inmutable de origen (clase, ID, referencia opaca, hash, tamaño, versión, generación, estado y dimensiones y tipo solo para contenido admitido). Las fuentes se guardan en fuentes-foto/{clave}/native sin lectura de cliente. pending permite repetir la misma reserva. preserved y quarantined son evidencias privadas, sin asociación automática a la imagen visible. Los datos sensibles del nombre del fichero no se copian a los derivados.

## Etapa 3.7 · Rendimiento y costos

La foto del modelo registra `revisionImagenes` (marca de tiempo del servidor) en `control_catalogos/modelos` en la misma transacción que cambia la referencia publicada. La búsqueda usa updateTime completo, la ventana del selector conserva el contador version. Sin crear colecciones ni rellenar registros anteriores. Las fotos individuales conservan la revisión del área. Ninguna imagen ni URL se incluye en la proyección.

[Expediente de 3.7](auditorias/etapa-3-7-rendimiento-costos.md).
