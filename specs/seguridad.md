# Seguridad

MOD-073 · Revisión de Activos en un espacio privado, denegado por las reglas existentes. Sin lector web ni exportación pública. Solo el operador institucional autorizado contrasta la matriz protegida con la lectura independiente. Exigir exclusividad, respaldo y ratificación según el [procedimiento](migracion/etapa-4-8-revision.md).

**Dependencias.** [ADR-011](decisiones/ADR-011-seguridad-dependencias.md) exige evaluar también herramientas y paquete autónomo para 3.4. El [expediente de AUD-SEG-001](auditorias/etapa-3-4-dependencias.md) separa el riesgo residual de la CLI de las dependencias de ejecución. No cambia autenticación, autorización, permisos ni reglas.

## Decisión institucional de 3.3 · 22 de diciembre de 2026

Solo la Coordinación de Sistemas está autorizada para administrar integralmente el inventario, expedir responsivas y programar mantenimientos. Corresponde a Sistemas reservar esos accesos a su personal mediante las capacidades existentes y revisar su asignación antes de la operación real. Esta decisión de gobierno no acredita el padrón real ni añade un rol o un permiso implícito por pertenencia. Se conservan la consulta personal, la cobertura territorial y la comprobación canónica en servidor para cada acción.

Un mismo operador de Sistemas puede revisar y ejecutar la transferencia cuando reúna Ver y Asignar de Activos y, si corresponde revisión técnica, Ver generales y Registrar mantenimiento. Conservar el control de versiones, la constancia de revisión y todo el historial. No se requiere una segunda autorización. Véase el [expediente de 3.3](migracion/etapa-3-3.md).

## Estado

El endurecimiento y las restricciones administrativas desplegadas se describen en `estado-actual.md`. SEC-045–052 y las referencias a acciones granulares en SEC-012/013, SEC-022/023, SEC-027/028 y Campus pertenecen al incremento de ADR-007 autorizado. La publicación se limita a staging.

- SEC-001: Firestore aplica denegación por defecto.
- SEC-002: `usuarios` es la fuente canónica de autorización; los claims son una proyección.
- SEC-003: Solo Admin SDK escribe `usuarios` y custom claims.
- SEC-004: Ningún cliente puede leer directamente `usuarios`; el listado administrativo se entrega únicamente mediante callable.
- SEC-005: Ningún cliente puede escribir directamente en `usuarios`.
- SEC-006: Cada callable valida Authentication, claims y el documento canónico activo.
- SEC-045: Los Custom Claims conservan solo `authorized` y `role`; los permisos granulares se leen de `usuarios` en cada callable afectada.
- SEC-046: Para `usuario`, todo permiso ausente o desconocido se deniega. `admin` conserva acceso total por rol a los catálogos vigentes.
- SEC-047: `setAuthorizedUserPermissions` exige `admin` canónico, objetivo distinto con rol `usuario`, vocabulario cerrado y reemplazo completo; ningún cliente escribe el mapa directamente.
- SEC-048: Cambiar rol limpia permisos, una reducción se aplica inmediatamente en backend y la interfaz descarta cualquier revalidación de sesión obsoleta.
- SEC-049: Campus mantiene denegación por defecto: un `usuario` sin `permisos.campus` no puede listar ni mutar el catálogo y `admin` conserva acceso total por rol.
- SEC-050: Las cinco callables de Campus revalidan la acción exacta contra `usuarios`; el guard, menú y botones continúan siendo defensas de presentación.
- SEC-051: `setAuthorizedUserPermissions` acepta únicamente el mapa completo de cinco módulos. Un payload incompleto, anterior o desconocido se rechaza sin escritura parcial; la ausencia de `areas` informa que la aplicación debe actualizarse.
- SEC-052: El despliegue del contrato se ordena Functions antes de Hosting para que una pestaña antigua falle cerrada y nunca elimine silenciosamente permisos de Áreas.
- SEC-053: La revalidación del mismo UID aplica revisiones independientes por módulo y acción; un rechazo canónico no permite que respuestas pendientes restauren datos, mensajes, URLs temporales o acciones revocadas.
- SEC-054: Las negativas concurrentes de acceso a imágenes comparten una sola revalidación de autorización por ronda; Storage permanece cerrado y no existe reintento infinito de URLs firmadas.
- SEC-055: Un error o finalización de autorización solo puede modificar sesión, navegación, mensajes o carga cuando conserva UID, generación e intento vigentes. Cada negativa posterior al inicio de una ronda exige otra lectura canónica posterior, agrupable con negativas pendientes.
- SEC-007: Los errores expuestos se sanitizan y nunca incluyen tokens, secretos o stack traces.
- SEC-008: La configuración pública de Firebase no se considera autorización; Security Rules y Functions son obligatorias.
- SEC-009: Storage permanece cerrado a clientes; toda ruta y consumidor requiere especificación y acceso backend autorizado.
- SEC-010: El token de Snipe-IT será un secreto exclusivo de herramientas backend.
- SEC-011: `categorias` y `categorias_nombres` permanecen cerradas a toda lectura y escritura directa desde clientes; el módulo consume exclusivamente callables.
- SEC-012: Las cinco callables de Categorías validan Authentication, claim de autorización, documento canónico activo y `admin` o la acción granular requerida.
- SEC-013: Un `usuario` sin la acción de Categorías y toda solicitud anónima no pueden listar ni mutar el catálogo.
- SEC-014: La eliminación verifica referencias mediante backend y falla de forma segura cuando no puede demostrar que la categoría está libre.
- SEC-015: Modelos consume Categorías activas mediante `getAssetModelCatalogs`, que expone únicamente identificador y nombre.
- SEC-016: `cantidadActivos` solo puede escribirse o reconciliarse mediante backend autorizado; ningún payload administrativo acepta ese campo.
- SEC-017: La reducción de acceso intenta actualizar claims y revocar refresh tokens de forma independiente; cualquier fallo produce `reconciliation-required` y nunca habilita una mutación posterior sin perfil canónico activo.
- SEC-018: Hosting envía protección contra framing, MIME sniffing y fuga de referer, restringe capacidades no utilizadas y separa la caché del documento de entrada respecto de assets con hash.
- SEC-019: Las callables conservan revalidación canónica y un máximo explícito de instancias. App Check requiere proveedor web y aceptación autenticada antes de activarse; no se habilita parcialmente.
- SEC-020: La configuración web de Firebase es pública por diseño y debe conservar restricciones de sitio y API en Google Cloud; ningún secreto privado se guarda en Angular o Git.

## Fabricantes

- SEC-021: `fabricantes` y `fabricantes_nombres` permanecen cerradas a toda lectura y escritura directa desde clientes; el módulo consume exclusivamente callables.
- SEC-022: Las cinco callables de Fabricantes validan Authentication, claim de autorización, documento canónico activo y `admin` o la acción granular requerida.
- SEC-023: Un `usuario` sin la acción de Fabricantes y toda solicitud anónima no pueden listar ni mutar el catálogo.
- SEC-024: `deleteManufacturer` verifica de forma fail-safe referencias canónicas en `modelos_activos` antes de eliminar.
- SEC-025: Modelos consume Fabricantes activos mediante `getAssetModelCatalogs`, que expone únicamente identificador y nombre.

## Modelos de activos

- SEC-026: `modelos_activos` y `modelos_activos_claves` permanecen cerradas a toda lectura y escritura directa desde clientes; el módulo consume exclusivamente callables.
- SEC-027: Toda callable de Modelos valida Authentication, claim de autorización, documento canónico activo y `admin` o la acción granular requerida antes de acceder a Firestore o Storage.
- SEC-028: Un `usuario` sin la acción requerida, todo perfil inactivo y toda solicitud anónima no pueden listar, mutar ni obtener acceso temporal a imágenes de Modelos.
- SEC-029: `getAssetModelCatalogs` expone únicamente identificador y nombre de Categorías y Fabricantes aplicables; Angular no filtra documentos administrativos completos.
- SEC-030: `deleteCategory` y `deleteManufacturer` consultan `modelos_activos` y fallan de forma segura ante referencia, error o resultado no determinable.
- SEC-031: Storage Rules conserva denegación total; Admin SDK es el único escritor y las imágenes se leen mediante URLs firmadas de máximo cinco minutos emitidas por callable.
- SEC-032: Backend valida tamaño decodificado, firma real del archivo, dimensiones y formato; no confía únicamente en extensión, nombre o MIME declarado por el cliente.
- SEC-033: El procesamiento rechaza imágenes malformadas, bombas de descompresión y dimensiones fuera del límite técnico y elimina metadatos antes de guardar WebP normalizado.
- SEC-034: Sustitución, eliminación y borrado de Modelo aplican compensación entre Firestore y Storage y reportan reconciliación cuando no puede completarse la limpieza.
- SEC-035: La cuenta runtime `719448906735-compute@developer.gserviceaccount.com` recibe `roles/iam.serviceAccountTokenCreator` únicamente sobre sí misma para ejecutar `iam.serviceAccounts.signBlob`; no se concede ese rol a usuarios ni a nivel de proyecto y Storage continúa cerrado.
- SEC-042: `modelos_activos_limpiezas` permanece cerrada a clientes; solo Admin SDK crea, reintenta y elimina trabajos de limpieza.
- SEC-043: Las eliminaciones de objetos nuevos usan rutas versionadas y precondiciones de generación; una operación antigua no puede borrar la versión canónica posterior.
- SEC-044: `modelos_activos_operaciones_imagen` permanece cerrada a clientes; solo una operación con arrendamiento vigente puede confirmar metadata y toda recuperación revalida que su versión no sea la canónica.

## Campus

- SEC-036: `campus` y `campus_claves` permanecen cerradas a toda lectura y escritura directa desde clientes; el módulo consume exclusivamente callables.
- SEC-037: Las cinco callables de Campus validan Authentication y revalidan el documento canónico activo con la acción granular correspondiente antes de acceder a Firestore; `admin` obtiene acceso total por rol.
- SEC-038: Perfiles inactivos, solicitudes anónimas y `usuario` sin acción canónica explícita no pueden listar ni mutar Campus.
- SEC-039: Ningún payload administrativo puede escribir campos normalizados, reservas, cantidades, estado inicial, identificadores o fechas.
- SEC-040: `deleteCampus` falla de forma segura ante una referencia, error o resultado no determinable y se ampliará antes de habilitar cada consumidor.
- SEC-041: Los futuros catálogos para consumidores expondrán únicamente identificador, código y nombre de Campus aplicables; no entregarán documentos administrativos completos.

# Incremento Áreas

- SEC-056: `areas` y `areas_claves` deniegan toda lectura y escritura directa desde clientes.
- SEC-057: transferir o eliminar un Área exige que el inspector canónico responda explícitamente que no hay referencias. Un resultado verdadero, indeterminado o una excepción bloquean la transacción con reconciliación requerida.
- SEC-058: perder `areas.ver` invalida de forma irreversible el contexto asíncrono anterior, aunque el mismo UID recupere después el permiso; retirar otra acción invalida solo las operaciones dependientes.
- SEC-059: las seis callables ordinarias de Áreas exigen Authentication, claim `authorized`, perfil canónico activo y `areas.ver` más la acción exacta cuando corresponda. `reconcileAreaCounts` exige además rol `admin` canónico.
- SEC-060: la interfaz, el guard y el menú no conceden autoridad; cada lectura, mutación y reconciliación revalida en backend.
- SEC-061: Áreas forma parte del mapa granular como permiso funcional global y se deniega por defecto. No concede alcance territorial, Coordinaciones, administración de Usuarios ni reconciliación.
- SEC-062: cada mutación ordinaria de Áreas revalida su capacidad exacta dentro de la transacción. `getAreaCatalogs` puede entregar la proyección mínima de Campus con `areas.ver` sin exigir `campus.ver`.
- SEC-060: errores no exponen reservas, hashes, stack traces, rutas internas ni datos administrativos de Campus fuera del resumen permitido.

## Activos e Histórico

ACT-023 vincula la autorización inicial a la navegación directa de la lista activa y al intento vigente. Un cambio de identidad, cierre de sesión, nueva autorización o navegación sustituida impide aprovecharla. El servidor sigue verificando cada lectura por área. Solo con `claimsUpdated === false` y coincidencia de sujeto, rol y autorización se admite el token vigente. Una discrepancia obliga a renovar y volver a comprobar. Un fallo cierra el acceso.

Firestore permanece cerrado a clientes. La callable listInventoryAssets valida identidad, perfil canónico activo y permiso de consulta en la misma lectura transaccional que los bienes. Los resultados y los totales se restringen a las áreas autorizadas. Una ficha fuera de ámbito y una inexistente producen la misma respuesta. Una cuenta admin activa tiene cobertura completa. Las asignaciones son exclusivas del administrador.

El alta comprueba `activos.crear` y `activos.ver` con la cobertura vigente dentro de la transacción, antes de comprobar una placa. El conflicto de placa carece de referencias al bien existente. El cliente carece de escritura directa sobre bienes, reservas o contadores.

### Miniaturas consultadas desde Activos

ACT-024 vuelve a validar el perfil canónico y la cobertura en una transacción independiente de la lista. La operación de miniaturas de `listInventoryAssets` solo admite IDs de bienes y fija la vista activa en el servidor. Se rechazan campos adicionales. No acepta rutas, versiones, áreas ni URLs del cliente. Se mantienen los límites de ACT-021 y la lectura de Storage desde servidor, sin cambiar IAM ni reglas.

El cliente solicita hasta diez identificadores de bienes y su vista. El servidor comprueba el perfil canónico, Ver en Activos, la vista y la existencia y cobertura del área antes de resolver la miniatura de cada modelo. Devuelve los bytes de la miniatura privada. La búsqueda y las imágenes descartan respuestas tardías al cambiar la sesión o la cobertura. [Reglas de Activos](modulo-activos/spec.md#búsqueda-general-e-imagen-del-modelo).

En ACT-021 solo puede reutilizarse una miniatura en memoria tras recibir la clave de la lista o ficha autorizada para ese bien. Se purga la caché al invalidar la sesión, cambiar de identidad, rol o cobertura o perder Ver. No se persisten fotos en disco ni se comparten entre cuentas o vistas. Una clave nunca sustituye las verificaciones de acceso.

ACT-022 limita las páginas a la memoria de una instancia del servidor. Cada solicitud repite la autorización y valida las versiones en una transacción de lectura. La clave incluye la identidad, la versión del perfil y las áreas efectivas con sus versiones. Sin cobertura no se reutilizan páginas. Se impide publicar listas compartidas en Hosting, devolver datos sin conexión o registrar identificadores, filtros o contenido de filas como métricas de caché.

En la edición completa de un activo, el servidor revalida Editar y la cobertura canónica del origen y destino en la misma transacción. El selector ofrece únicamente destinos vigentes de la cobertura. La placa y los campos derivados quedan fuera del contrato de escritura.

## Custodia personal de activos

Cada búsqueda de destinatarios y cada entrega o devolución se autoriza en el servidor contra el perfil activo y el área canónica actual del activo. La lectura de su historial requiere Ver en esa área. El destinatario se elige entre registros activos de Usuarios mediante una búsqueda acotada que devuelve únicamente identificador, nombre y el dato institucional necesario para distinguir homónimos. UID, roles, permisos y áreas del destinatario quedan fuera de la respuesta. El servidor vuelve a comprobar su actividad al entregar. Una devolución admite un destinatario que después fue desactivado.

3.3.5 · El servidor comprueba el perfil activo, Ver y Asignar, adscripción y destinos físicos de entrada y salida. La intervención técnica exige además Ver y Registrar de Mantenimiento y una revisión de la visita vigente. El cliente no decide procedencia, efectos documentales ni destinatarios de avisos. Los comprobantes de operaciones y la revisión del catálogo quedan bajo la denegación por defecto de Firestore.

La cobertura exigida es la del operador. El vínculo de custodia conserva los derechos previos de la persona que recibe el equipo. La autorización para una futura responsiva propia deberá comprobar en el servidor que el documento pertenece al usuario autenticado. [Criterios de aceptación](modulo-activos/pruebas.md#asignación-y-devolución-de-activos)

## Responsivas · etapa 5

Solo un perfil único de administrador activo, coherente con la sesión, consulta o cambia configuración. Revalidar en la transacción y al abrir una versión. Ver generales o Generar no conceden este acceso. Limpiar datos, editor y respuestas tardías al revocar el rol. Revalidar ID, nombre y actividad de firmantes antes de publicar. Rechazar campos extra, versiones obsoletas y series en conflicto. Sin HTML arbitrario, enlaces externos ni acceso directo a Firestore o Storage. Decodificar imágenes con límites de formato, tamaño y píxeles y descartar metadatos. No registrar contenido en logs.

## Responsivas · etapa 4

Revalidar UID único, actividad, rol, permiso general y cobertura en una transacción de lectura por operación. Limitar la consulta por área de entrega antes de obtener filas, opciones o totales. Ocultar tanto el expediente inexistente como el ajeno con el mismo error. Comprobar también la custodia abierta, su área, titular y vínculo con el activo. No exponer permisos, correos, notas ni UID. Descartar resultados tardíos, filtros y detalle al cambiar la cobertura. Sin acceso directo a Firestore ni concesiones nuevas.

## Responsivas · etapa 3

Solo el servidor crea el pendiente en la misma transacción de la asignación. Se mantienen el perfil canónico activo, la cobertura y los permisos de RN-ACT-012. El operador no necesita permisos de Responsivas. El cliente no elige la categoría, la decisión, la fecha, el titular documental ni la clave de expediente. Se conserva la denegación global de Firestore para lectura y escritura directa, incluso con sesión administrativa. La respuesta y el historial de Activos no exponen campos documentales. Sin cambios de claims, reglas ni IAM.

## Responsivas (propuesta)

La [etapa 1 en Categorías](modulo-categorias/spec.md#etapa-1-de-responsivas) aplica los permisos canónicos del catálogo a `requiereResponsiva`. Los cambios verifican de nuevo el permiso en la transacción. El campo no concede acceso a Activos. Cambiarlo nunca modifica una custodia existente. La etapa 2 aplica la [matriz de capacidades](modulo-responsivas/spec.md#acceso-y-navegación) con perfil canónico activo en servidor y revocación por ámbito en sesión. No se almacenan permisos en claims ni se habilita acceso directo a documentos. Las operaciones documentales siguientes son futuras.

Aplicar [RN-RESP-004 a RN-RESP-006](modulo-responsivas/spec.md#acceso-y-navegación) y ADR-007. En cada lectura, acción y descarga, el servidor revalida la sesión, perfil canónico único, actividad, rol, permiso y alcance. Las claims no contienen áreas ni sustituyen la comprobación. La vista personal resuelve el ID de Usuarios desde el UID autenticado y comprueba la titularidad de la entrega, sin aceptar otro destinatario desde el cliente. Los nombres y correos no sirven como clave de autorización.

Ver generales exige cobertura vigente del área documental o administrador activo. Cero áreas da cero expedientes generales para un usuario común. Un traslado preserva el área de la entrega para la consulta. Ningún operador hereda acceso histórico por poder devolver el activo. Filtrar también indicadores, búsquedas, cursores, proyecciones de Activos y metadatos. Ver propias no concede ninguna mutación.

Denegar acceso directo del cliente a documentos de Firestore y objetos de Storage. Servir el original privado por backend tras cada autorización, sin URL pública permanente, caché compartida ni registro de datos personales en logs. No admitir cargas de escaneos. Descartar datos y vistas previas obsoletos ante cambio de usuario o alcance. Revalidar antes de finalizar una emisión y rechazar versiones sustituidas o custodias cerradas. Separar el registro manual de cualquier firma electrónica.

La etapa 6 requiere Ver generales en el área de entrega para descargar y, además, Generar para preparar, previsualizar, reservar o recuperar. La Storage Rule existente deniega todo acceso directo. El servidor verifica generación y SHA-256 antes de liberar los bytes. No se expiden URLs permanentes.

Al generar una responsiva, el cliente solo envía clasificación, estado físico, accesorios y observaciones. El servidor obtiene el precio de Activos y valida la identidad y actividad de los firmantes oficiales en la revisión y la reserva. Cualquier campo extra en el formulario se rechaza.

### Responsivas · confirmación manual

Ver generales y Confirmar entrega se revalidan dentro de la transacción, con perfil activo y cobertura del área histórica, también para un reintento. El titular y los permisos de Generar o de Activos por sí solos no autorizan. Solo el detalle general autorizado devuelve información interna. El contrato rechaza archivos, rutas y campos adicionales.

### Mis responsivas

El aviso de entrega toma exclusivamente el correo institucional del perfil activo que coincide con la custodia y el expediente. No acepta dirección, enlace o contenido del navegador. Nunca incluye adjuntos, enlaces de Storage ni notas internas. Abrir el enlace no cambia la responsiva ni omite la autorización. Las marcas de aviso son privadas y no se devuelve su contenido al titular. La acción se autoriza por el área de entrega y el permiso de confirmación habitual. El correo no se envía antes de completar la transacción ni se reintenta si hay duda sobre la aceptación.

La lectura personal exige identidad vinculada, perfil canónico activo y `misResponsivas.ver`, con independencia del rol y las áreas. El servidor limita la consulta por `usuarioId` y verifica los vínculos de custodia y emisión, incluidos los documentos de entregas cerradas. La proyección excluye identidad ajena, datos de gestión y observaciones internas. La respuesta a un ID ajeno es la misma que a uno inexistente. Se excluyen también enlaces y descargas. El servidor rechaza `downloadMine`. Las únicas descargas son las de gestión, previa validación de Ver generales y del área de la entrega. Un cambio de cuenta o la revocación descarta la lista y las respuestas tardías.

### Responsivas · etapa 9

La anulación valida Ver generales y Anular en el área original, el folio y la versión observados. El original anulado solo lo descarga gestión con acceso al expediente. La vista personal muestra el folio anulado exclusivamente a su titular. Emitir o confirmar exige que la custodia siga abierta.

## Mantenimiento de equipos · Etapa 1

El perfil canónico y las áreas de Activos se validan antes de resolver elegibilidad, fichas, totales y páginas. La categoría proviene de configuración del servidor. La lectura no otorga facultades para programar servicios. [Spec](modulo-mantenimiento/spec.md).

## Mantenimiento de equipos · Etapa 2

La callable administrativa valida el vocabulario y la dependencia de Ver generales. Una transacción impide a editores anteriores retirar permisos de Mantenimiento que no conocen. Las consultas futuras deberán validar custodia o área en el servidor. [Contrato de Mantenimiento](modulo-mantenimiento/spec.md#etapa-2-permisos-y-navegación).

## Mantenimiento · Programación de visitas

Programar requiere ver y programar en mantenimientos. Cada lectura y escritura comprueba el perfil y el área actual del activo en el servidor. El administrador tiene cobertura global. La regla de denegación por defecto protege visitas y eventos frente al acceso directo. [Especificación](modulo-mantenimiento/spec.md#etapa-3-programar-y-reprogramar-visitas).

## Mantenimiento · Consulta general

listMaintenanceVisits valida en una transacción el perfil activo, rol, permiso mantenimientos.ver y áreas actuales. Filtra equipos elegibles y verifica el vínculo entre activo y visita antes de devolver filas, opciones y totales. [Especificación](modulo-mantenimiento/spec.md#etapa-4-ver-mantenimientos-generales).

## Mantenimiento · Selección múltiple

La lista exige Programar y cobertura vigente. Al confirmar desde el listado, el servidor comprueba también que el área actual sea la que vio el operador. La revisión de cada equipo es independiente. [Programación](modulo-mantenimiento/spec.md#selección-múltiple-para-programar-visitas).

## Mantenimiento · Registro de actividades

La captura requiere el permiso Registrar y Ver generales sobre el área actual. La transacción verifica perfil, área, modelo, categoría, estado del activo y vínculo de visita antes de leer o guardar respuestas. [Registro de actividades](modulo-mantenimiento/spec.md#etapa-5-registrar-las-actividades-de-una-visita).

**[Plantilla de mantenimiento](modulo-mantenimiento/spec.md#etapa-6-plantilla-configurable).** La función de configuración vuelve a comprobar el perfil administrativo en la transacción y exige revisión vigente para escribir. Los documentos carecen de acceso cliente directo. Las operaciones de captura conservan el control por área actual.

**[PDF de mantenimiento](modulo-mantenimiento/spec.md#etapa-7-hoja-de-mantenimiento-en-pdf).** Solo Administración o el perfil activo con Ver generales y Registrar mantenimiento en el área actual pueden obtener la hoja. El servidor rechaza versiones rotas y referencias desactualizadas. Se revoca la URL temporal al cerrar o perder acceso.

**[Franjas de mantenimiento](modulo-mantenimiento/spec.md#etapa-8-horario-semanal-y-cupos).** Solo Administración activa configura. La consulta de cupos exige Programar y cobertura para el usuario ordinario, sin exponer reservas individuales. La transacción vuelve a validar la reserva y evita sobrecupos. El cliente no accede directamente al horario ni a los contadores.

**[Aviso de mantenimiento](modulo-mantenimiento/spec.md#etapa-9-aviso-de-programación-por-correo).** El servidor resuelve la custodia y el correo institucional. El cliente no especifica el destino, asunto, cuerpo o canal. Las Rules vigentes impiden acceso directo a eventos. No se exponen direcciones en la respuesta, registros de aplicación ni eventos. En staging se autoriza el envío institucional de invitaciones y respuestas únicamente al destinatario canónico del dominio `tecplayacar.edu.mx`. El canal de prueba solo admite la casilla y los lotes autorizados en [Integraciones](integraciones.md). El secreto institucional se vincula a `manageMaintenanceSchedule` y al habilitar el aviso de firma también a `manageResponsivaPdf`. Ninguna otra función requiere ese secreto.

**[Invitación de mantenimiento](modulo-mantenimiento/spec.md#etapa-10-responder-a-la-invitación).** Una referencia opaca no otorga permiso. Cada operación valida sesión institucional verificada, UID, perfil único activo, rol, custodia y elegibilidad en transacción. El destinatario nunca se toma de datos del cliente. Se deniega de forma indistinguible una invitación ajena, vencida o inexistente. El retorno del login solo admite el identificador validado de la ruta local. Sin accesos directos ni excepciones para Administración. Para el aviso a Sistemas se resuelve el autor de la última programación antes de responder y se valida su autorización vigente sobre el área actual. El cliente nunca indica el destinatario.

[Cierre y hallazgos](modulo-mantenimiento/spec.md#etapa-11-cierre-y-seguimiento-de-hallazgos). Se exige el perfil canónico activo en la transacción. Ver generales autoriza leer realizadas en el área de cierre. Cerrar y resolver requieren además Registrar o rol administrador. El servidor fija identidad, área, equipo y fechas de registro. Se descartan resultados tardíos y se retira el diálogo al perder sesión o cobertura. Se mantiene la denegación directa de Firestore.

**Mantenimiento, etapa 12.** El cliente no elige dirección, canal ni contenido adicional. Solo se consulta la custodia abierta del equipo asignado y el perfil canónico asociado en el cierre autorizado. La dirección no se devuelve ni se registra. Solo el área de realización puede consultar el resultado con los permisos de la etapa 11. Solo se habilitan los destinos definidos en [Integraciones](integraciones.md#aviso-de-conclusión-de-mantenimiento). El HTML escapa todos los valores interpolados. La confirmación sin anomalías exige una visita sin captura y la autorización del cierre detallado, y usa únicamente la lista que resuelve el servidor.

**Mantenimiento, etapa 13.** `listMaintenanceVisits` separa `listMine` de la lectura general. Deriva al titular del perfil canónico único y verifica Ver propios dentro de la lectura transaccional. Comprueba entrega y visita antes de buscar, contar o paginar. No acepta identificadores del cliente. La invitación propia requiere además la identidad institucional verificada de la etapa 10. El rol administrativo no amplía el alcance personal. Sin cambios de reglas ni lectura Firestore desde Angular.

**Mantenimiento, etapa 14.** En una lectura transaccional se verifica perfil canónico único, activo y de rol coincidente, Ver Activos y Ver generales, vista y área actual del bien. Se omiten los cierres fuera de cobertura antes de cualquier recuento. Administración tiene cobertura global. El cliente no selecciona áreas ni titulares. La ausencia de acceso al equipo no revela su existencia.

## Usuarios · Lecturas personales al alta

Solo `createAuthorizedUser` persiste las dos concesiones de [RN-PER-005](reglas-negocio.md) dentro de la transacción autorizada por Administración. No se agregan claims, permisos implícitos al leer, campos de entrada ni migraciones. Las consultas personales exigen identidad vinculada, perfil activo y el permiso vigente. La ausencia o revocación de cada lectura se respeta incluso después de volver a iniciar sesión.

## Etapa 3.5 · Alcance territorial

El permiso de catálogo no concede cifras institucionales. Para devolverlas el servidor exige Administración activa, con rol coincidente. El cursor de Activos vincula posición, consulta, versión del perfil y áreas mediante una huella. Se autoriza cada solicitud antes de reutilizar resultados. La huella evita mezclar páginas y carece de valor como credencial. En una entrega física se comprueba de nuevo el destino y su campus. La persona receptora puede carecer de áreas. La cobertura para un expediente sigue siendo la original.

Cancelar exige Ver generales y Programar en el área actual y Registrar si hay captura. Se revalidan el solicitante, la cobertura y ambas versiones en la transacción. Ningún rol nuevo, doble aprobación ni privilegio global para Sistemas. Aplican [las decisiones de 3.5](auditorias/etapa-3-5-integridad.md).

## 3.6 · Fotografías y alcance

Storage y metadatos técnicos permanecen privados. El servicio interno de Activos exige autorización canónica y cobertura para editar. Inventario vuelve a autorizar el lote de hasta diez bienes. La clase y las rutas se derivan en servidor. Detener la cadena ante denegación. Incidencias estructuradas para Sistemas sin rutas, usuarios o contenido. No ofrecer URL del nativo.

## Etapa 3.7 · Rendimiento y costos

Cada solicitud comprueba identidad, perfil y área antes de consultar cualquier proyección. El servidor toma la sesión de la autenticación verificada, nunca del cuerpo. Los permisos no se memorizan. Las invitaciones, custodias y autorización de fotografías conservan sus comprobaciones propias.

[Expediente de 3.7](auditorias/etapa-3-7-rendimiento-costos.md).
