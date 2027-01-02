# Integraciones

MOD-073 · [4.8-C](migracion/etapa-4-8-revision.md). Se publicaron Hosting de staging y cuatro funciones. `listInventoryAssets` resuelve filtros, caché y miniaturas del inventario activo. `createInventoryAsset` protege las reservas, `manageInventoryCustody` actualiza la revisión y `createArea` inicializa la marca. Se conservó la versión previa de `getInventoryAssetThumbnails` para Histórico. Sin cambios de reglas, mínimos ni índices. El cierre documental no habilita otro despliegue.

## MOD-072 · listInventoryAssets

En list con field todos se admiten campusId, categoriaId, fabricanteId, estado y condicion además de areaId. condicion admite persona, ubicacion, sinAsignacion y desconocido. includeFilters opcional solicita opciones de categoría y fabricante derivadas de activos visibles. Los cursores y la caché quedan vinculados a consulta y cobertura. La respuesta opcional `options` contiene `categorias` y `fabricantes` con `id` y `nombre` para el territorio consultado. Las áreas incluyen `campusId`. Se rechazan destinos, condiciones y estados inválidos. No hay nuevas colecciones ni cambios al contrato de miniaturas. Desplegar primero la consulta compatible con el cliente anterior, luego Hosting, solo con autorización posterior.

## Firebase

El predeploy compila TypeScript y genera la entrada empaquetada de `listCategories` con las dependencias de desarrollo del workspace raíz. En runtime, el cliente generado y el transporte se resuelven desde la instalación de Firestore identificada por Admin SDK. [Especificación de Categorías](modulo-categorias/spec.md#piloto-de-primera-apertura).

La reescritura exacta de Hosting `/api/listCategories` precede a la ruta comodín de Angular. El SDK envía la sesión de Firebase a esa ruta cuando coinciden el proyecto y el dominio oficial de staging. El servidor valida los permisos en los dos POST del recorrido, primero para la navegación y después para el listado. [Hosting y Cloud Functions](https://firebase.google.com/docs/hosting/functions).

- Angular usa Firebase Authentication y Cloud Functions callable.
- Firestore conserva el perfil canónico.
- Emulator Suite usa `demo-inventario-tup`.
- Firestore Emulator usa el puerto 8085; 8080 está ocupado por software local en el entorno Windows validado. Auth usa 9099, Functions 5001, Storage 9199 y la UI 4000.
- La preparación sintética crea autorización, Categoría, Fabricante y sus reservas canónicas; puede repetirse sin duplicar datos y las pruebas ejercen edición, unicidad y eliminación mediante callables.
- Si una Categoría o Fabricante sintético fue renombrado mediante el repositorio canónico, una nueva preparación conserva ese nombre y su reserva, no recrea la reserva inicial y no modifica reservas de otros documentos.
- El proyecto Firebase de staging autorizado es `inventario-stg`, asociado exclusivamente al alias `staging`.
- La autorización continua del 6 de noviembre de 2026 sigue suspendida. El [mandato de 4.0](decisiones/ADR-013-migracion-incremental.md) terminó sin despliegue. Solo con nuevo permiso puntual se podrá usar `--project staging` y `--only` para servicios exactos. El ensayo no utiliza esta vía, credenciales operativas, correo ni tareas externas.
- `inventario-stg` fue creado el 6 de noviembre de 2026.
- La app web de staging es `Inventario TUP - Staging` (`1:719448906735:web:5c52a80957b8e1ea28341a`).
- Google Sign-In usa la marca `Inventario TUP - Staging` y el correo de soporte institucional autorizado.
- Firestore y Functions se ubican en `us-central1`.
- Google Sign-In, Firestore estándar con protección contra eliminación, las reglas de seguridad y Hosting quedaron configurados el 6 de noviembre de 2026.
- Hosting publica el build de staging validado en `https://inventario-stg.web.app` y responde HTTP 200.
- El 20 de noviembre de 2026 se desplegaron primero y únicamente once Functions compatibles con el mapa de cinco módulos: `bootstrapAuthorization`, `listAuthorizedUsers`, `setAuthorizedUserPermissions`, `createAuthorizedUser`, `updateAuthorizedUser`, `listAreas`, `getAreaCatalogs`, `createArea`, `updateArea`, `setAreaStatus` y `deleteArea`. Las once quedaron `ACTIVE` en Node.js 22, `us-central1`, con hash `6508c9d6fb576d85b8dceb857d79381897465d64`; después se publicó únicamente Hosting con `main-BXI7LJCY.js` y `styles-TYZCJRJC.css`. Hosting respondió HTTP 200 y `bootstrapAuthorization`, `listAreas`, `createArea` y `setAuthorizedUserPermissions` rechazaron solicitudes anónimas con HTTP 401. No se desplegaron Rules, Storage Rules, índices, datos, secretos, IAM ni producción.
- La aceptación autenticada posterior confirmó con la cuenta `PROFESOR` que la asignación de `ver`, `editar` y `crear` habilita las operaciones correspondientes en Áreas; al retirar los permisos, el usuario perdió el acceso al módulo. El responsable confirmó la restauración de la configuración al finalizar. La conservación de otro módulo ante la revocación permanece cubierta por pruebas automatizadas y no se reinterpreta como parte de esta aceptación manual.
- El 11 de noviembre de 2026 se desplegaron primero y únicamente 12 Functions del contrato de cuatro módulos: `bootstrapAuthorization`, seis administrativas de Usuarios y cinco de Campus. Las doce quedaron `ACTIVE` en Node.js 22 y `us-central1`; después se desplegó únicamente Hosting con `main-AQFFZNH7.js`. La ruta de Campus respondió HTTP 200 y las callables `listCampuses` y `setAuthorizedUserPermissions` rechazaron solicitudes anónimas con HTTP 401. No se modificaron Rules, Storage Rules, índices, datos, secretos ni producción.
- El 11 de noviembre de 2026 se desplegaron primero y únicamente 12 Functions del contrato de cuatro módulos: `bootstrapAuthorization`, seis administrativas de Usuarios y cinco de Campus. Las doce quedaron `ACTIVE` en Node.js 22 y `us-central1`; después se desplegó únicamente Hosting con `main-AQFFZNH7.js`. La ruta de Campus respondió HTTP 200 y las callables `listCampuses` y `setAuthorizedUserPermissions` rechazaron solicitudes anónimas con HTTP 401. No se modificaron Rules, Storage Rules, índices, datos, secretos ni producción.
- El 6 de noviembre de 2026 se publicó únicamente Hosting con el layout estandarizado, iconos compartidos y navegación responsive.
- Ese mismo día se actualizó únicamente Hosting con `AppDialog`, formularios modales de alta/edición y confirmación modal de eliminación; sirve `main-PASDWI4I.js` y `styles-BHMDTSOU.css`.
- El 6 de noviembre de 2026 se desplegó únicamente Hosting de `inventario-stg` con búsqueda automática y paginación compartida. La verificación remota confirmó HTTP 200 y los bundles `main-EJ7XPHJ4.js`, `styles-BYOAK37E.css` y `chunk-wVPnxYqq.js`; Functions, Rules, datos y producción no fueron modificados.
- El 6 de noviembre de 2026 se desplegó con autorización expresa únicamente Hosting de `inventario-stg` con las acciones contextuales iconográficas estandarizadas. El sitio responde HTTP 200 y sirve `main-L7C4WPFM.js`, `styles-MJOK67HH.css` y el módulo de Usuarios `chunk-j_aye9gZ.js`; Functions, Rules, datos y producción no fueron modificados.
- El plan Blaze está habilitado únicamente en `inventario-stg` mediante la cuenta de facturación autorizada.
- `bootstrapAuthorization` está `ACTIVE` en `us-central1`, usa Node.js 22, carga `INSTITUTIONAL_DOMAIN=tecplayacar.edu.mx` y rechaza solicitudes anónimas con HTTP 401.
- El despliegue de las cinco callables administrativas de Usuarios en staging fue autorizado expresamente y completado el 6 de noviembre de 2026. `listAuthorizedUsers`, `createAuthorizedUser`, `updateAuthorizedUser`, `setAuthorizedUserStatus` y `deleteAuthorizedUser` están `ACTIVE` en `us-central1`, usan Node.js 22 y rechazaron solicitudes anónimas con HTTP 401.
- Este despliegue se limitó a esas cinco Functions de `inventario-stg`; no modificó Hosting, Rules, datos ni producción.
- Artifact Registry elimina automáticamente las imágenes de Functions con más de un día para limitar costos de almacenamiento.
- El perfil canónico activo de `omar.sanchez@tecplayacar.edu.mx` existe como `admin`; su `uid` se asociará en el primer acceso válido.
- La autorización vigente cubre Autenticación, Usuarios, Categorías y el endurecimiento transversal documentado en ADR-004, siempre limitado a staging y a los servicios afectados.
- La autorización vigente también cubre Fabricantes conforme a su spec aprobada, siempre limitado a staging y a los servicios afectados.
- La autorización vigente cubre Modelos de activos y ADR-005 conforme a sus specs aprobadas, limitada a las reglas, Functions y Hosting afectados de staging; no incluye datos reales, migración ni producción.
- El proyecto y alias de producción permanecen pendientes y no están autorizados.
- La auditoría conserva cuatro alertas moderadas transitivas en utilidades de archivos de `google-gax`, sin altas ni críticas; el detalle y la decisión están en ADR-002.
- El 7 de noviembre de 2026 se desplegó el endurecimiento previo a Fabricantes por servicios separados: Firestore Rules, las 11 callables existentes y Hosting. No se modificaron datos, índices, secretos ni producción.
- Las 11 callables están `ACTIVE` en Node.js 22, `us-central1`, con `maxInstances: 20`; todas rechazaron solicitudes anónimas con HTTP 401.
- Firestore remoto rechazó con HTTP 403 el acceso anónimo directo a `usuarios` y `categorias`; Auth/Functions/Firestore Emulator también confirmó que un token `admin` válido no puede leer `usuarios` directamente y debe usar la callable.
- Hosting responde HTTP 200 en raíz y rutas SPA, envía CSP, COOP, `X-Frame-Options`, `nosniff`, Referrer-Policy y Permissions-Policy. Las rutas usan `no-store` y los bundles con hash `max-age=31536000, immutable`.
- Firestore conserva protección contra eliminación; PITR está deshabilitado y será una decisión con costo previa a producción.
- App Check no se activó parcialmente: requiere proveedor web, prueba autenticada y procedimiento de recuperación antes de exigir tokens.

## Snipe-IT

- Acceso API de solo lectura confirmado manualmente con respuesta HTTP 200.
- La migración se diseñará como proceso independiente y trazable.
- No hay extracción, sincronización ni credenciales almacenadas en este incremento.

## Categorías

- El 7 de noviembre de 2026 se desplegaron por separado y únicamente a `inventario-stg` Firestore Rules, `listCategories`, `createCategory`, `updateCategory`, `setCategoryStatus`, `deleteCategory` y Hosting.
- Ese mismo día se publicó únicamente Hosting con la corrección del grupo `Configuraciones`: permite contraerlo sobre una ruta activa y extiende los submenús a todo el ancho disponible. La verificación remota confirmó HTTP 200 y los bundles `main-3IK73UUE.js` y `styles-CISTRGAV.css`; Functions, Rules, datos y producción no fueron modificados.
- Posteriormente se publicó únicamente Hosting con la normalización tipográfica de `Configuraciones` respecto de Dashboard y Usuarios. La verificación remota confirmó HTTP 200 y los bundles `main-IQTLWJGB.js` y `styles-CISTRGAV.css`; Functions, Rules, datos y producción permanecieron intactos.
- Las cinco callables están `ACTIVE` en `us-central1`, usan Node.js 22 y rechazaron solicitudes anónimas con HTTP 401; Firestore rechazó con HTTP 403 la lectura anónima directa de `categorias`.
- Hosting responde HTTP 200 y sirve `main-XXPSXP7R.js` y `styles-CISTRGAV.css`.
- El despliegue no incluyó índices, datos, secretos, migración ni producción.
- La futura migración de categorías desde Snipe-IT utilizará una herramienta backend separada y no formará parte de las pantallas administrativas.

## Fabricantes

- El 7 de noviembre de 2026 se desplegaron por separado y únicamente a `inventario-stg` Firestore Rules, `listManufacturers`, `createManufacturer`, `updateManufacturer`, `setManufacturerStatus`, `deleteManufacturer` y Hosting.
- Las cinco callables están `ACTIVE` como Functions v2 en `us-central1`, usan Node.js 22 y rechazaron solicitudes anónimas con HTTP 401.
- Firestore remoto rechazó con HTTP 403 la lectura anónima directa de `fabricantes`.
- Hosting responde HTTP 200 en `/` y `/configuraciones/fabricantes`, referencia `main-TOQX2LZJ.js` y publica el lazy chunk `chunk-D2Sg13iw.js`; conserva CSP y la política diferenciada de caché.
- El despliegue no incluyó índices, datos, secretos, migración ni producción.
- La futura migración de Fabricantes desde Snipe-IT utilizará una herramienta backend separada y se ejecutará antes de Modelos de activos.

## Modelos de activos

- El 24 de noviembre de 2026 se desplegó el SHA de `main` `33ddd6d86058108401fd1b99f3f8e0ebbdcb70a6`, después de confirmar `Validación continua / validate` en `success` y ejecutar con Node.js `22.23.5` y npm `11.13.0` los builds de Functions y staging. Se actualizaron exclusivamente `setAssetModelImage`, `removeAssetModelImage` y `deleteAssetModel`; quedaron `ACTIVE`, `nodejs22`, `us-central1`, en las revisiones `setassetmodelimage-00006-wil`, `removeassetmodelimage-00006-fab` y `deleteassetmodel-00006-gom`. Las tres rechazaron solicitudes anónimas con HTTP 401.
- Después de confirmar esas tres actualizaciones se desplegó únicamente Hosting. La raíz respondió HTTP 200 y sirvió `main-HXAPQR7E.js` y `styles-TYZCJRJC.css`; los tamaños y SHA-256 remotos coincidieron con el build local (`b6ac592821a5cdbaee4b7958886bc05906398c0a6d824b617af2ff277b5c45e2` y `0bf59d7608bd09c5be0e998dfb44a88b39b549e08226f14058f1bf17b0a44782`). Esta evidencia es verificación técnica de despliegue, no aceptación funcional autenticada. No se modificaron datos, Rules, Storage Rules, índices, secretos, IAM ni producción.
- El bucket predeterminado `inventario-stg.firebasestorage.app` se inicializó el 7 de noviembre de 2026 como bucket regional en `US-CENTRAL1`, clase Standard y reglas de producción cerradas; no se cargaron objetos.
- Las cargas nuevas usan exclusivamente ese bucket de staging y rutas inmutables `modelos-activos/{modeloId}/versiones/{version}/original.webp` y `thumbnail.webp`; las rutas históricas sin versión solo se leen o limpian de forma compatible.
- Storage Rules permanecerá en denegación total; el binario viajará por callable y Admin SDK realizará las operaciones.
- El acceso de lectura será temporal mediante URLs firmadas de máximo cinco minutos, emitidas solo después de revalidar al administrador canónico.
- La prueba integral de imágenes utiliza Admin SDK contra Firestore y Storage Emulator reales para comprobar bytes WebP, metadata, sustitución y retirada; los dobles de Storage se conservan únicamente para fallos y carreras deterministas.
- La regresión determinista de escrituras tardías retiene las dos escrituras del adaptador, vence el reloj del arrendamiento y prueba que la primera recuperación conserva el tombstone. Aprobó dentro de las 27 pruebas de Emulator Suite sobre `58a0ab3f4e7452d349cf5bf93632258f0068aeac`; la integración separada con Admin SDK y Storage Emulator real también aprobó. Esta evidencia es local y no constituye un despliegue.
- El cierre concurrente y el escritor ausente aprobaron sobre `ef8ae667cb3d30104edc1cc4ebd4fc2f8d5ddd04` dentro de 29 pruebas de Emulator Suite. La primera regresión conservó acuse y generaciones llegados después de los borrados; la segunda recuperó ambos objetos mediante generaciones autoritativas sin fabricar `cargaFinalizada`. La integración separada con Storage Emulator real permaneció aprobada. Esta evidencia es local y no constituye despliegue ni aceptación con Google real.
- El seguimiento del 10 de noviembre de 2026 validó `1706695cc3d2a302ac490c3b917417bf4d6dacd2`, pero antes de cualquier escritura remota `firebase projects:list` rechazó las credenciales locales y exigió `firebase login --reauth`. No se ejecutó `firebase deploy`, `inventario-stg` no se modificó y producción permaneció intacta. El despliegue deberá reanudarse por servicio con `--only` y `--project staging` después de renovar explícitamente la sesión de Firebase CLI.
- La sesión se renovó posteriormente y el 10 de noviembre de 2026 se desplegaron únicamente `setAssetModelImage`, `removeAssetModelImage` y `deleteAssetModel` con `--project staging` y `--only` explícito. Las tres quedaron `ACTIVE` en Node.js 22: revisiones `setassetmodelimage-00003-did`, `removeassetmodelimage-00003-rov` y `deleteassetmodel-00003-tuw`; las tres rechazaron solicitudes anónimas con HTTP 401. No se desplegaron Hosting, Firestore Rules, Storage Rules, índices, datos, secretos ni producción. En ese corte la aceptación funcional seguía pendiente; se completó el 13 de noviembre y se documenta al final de la sección de Áreas.
- El cierre definitivo se publicó el 10 de noviembre de 2026 mediante tres despliegues separados y explícitos a `inventario-stg`: `setAssetModelImage`, `removeAssetModelImage` y `deleteAssetModel`; `firestore:rules`; y Hosting. Las Functions quedaron `ACTIVE` en revisiones `setassetmodelimage-00004-piy`, `removeassetmodelimage-00004-bum` y `deleteassetmodel-00004-fay`, con HTTP 401 anónimo. Firestore liberó `projects/inventario-stg/rulesets/8559cc9e-51fc-4bef-b6c2-49c02033abcf` como `cloud.firestore`. Hosting publicó 14 archivos y su `index.html` respondió HTTP 200 con ETag `028ae4befd85f186b23eaeb1fc5c5236b9fc056e0f167e10281a7bd829522cec-br`, `main-525UVZWO.js` y `styles-CISTRGAV.css`, ambos HTTP 200. No se desplegaron Storage Rules, índices, datos, secretos ni producción. La aceptación autenticada se completó el 13 de noviembre de 2026.
- El despliegue debe verificar en staging que las nueve callables queden activas, que las solicitudes anónimas sean rechazadas, que Rules permanezca cerrada y que Hosting sirva la ruta. La firma y el ciclo completo de imagen requieren una aceptación autenticada posterior.
- No se almacenarán URLs permanentes, credenciales o contenido base64 en Firestore, logs o repositorio.
- La API de Snipe-IT seguirá siendo solo una fuente futura de migración backend; la pantalla no extraerá imágenes ni datos externos.
- El 7 de noviembre de 2026 se desplegaron por separado y únicamente a `inventario-stg` Firestore Rules, Storage Rules, las nueve callables de Modelos, `deleteCategory`, `deleteManufacturer` y Hosting. No se desplegaron índices, secretos, datos, migración ni producción.
- Las nueve callables de Modelos están `ACTIVE` en Node.js 22, `us-central1`, con `maxInstances: 20`, usan `inventario-stg.firebasestorage.app` y rechazaron solicitudes anónimas con HTTP 401.
- Firestore y Storage rechazaron acceso anónimo directo con HTTP 403. Hosting sirve la ruta de Modelos y los bundles `main-ALBLFGKY.js`, `styles-CISTRGAV.css` y `chunk-CA-BBvnz.js` con HTTP 200; la versión final descarta miniaturas fuera de página y renueva accesos próximos a vencer.
- La primera prueba autenticada de miniatura del 7 de noviembre de 2026 detectó `SigningError`: la cuenta runtime podía validar Firestore y Storage, pero no firmar URLs. La política IAM confirmó que faltaba el vínculo propio `roles/iam.serviceAccountTokenCreator`.
- Con autorización expresa se agregó ese rol únicamente a `719448906735-compute@developer.gserviceaccount.com` sobre sí misma y se actualizó solo `getAssetModelImageAccess`. Tras recargar la sesión administrativa, desapareció la alerta y se mostró la imagen del Modelo `MSI`; el bucket continuó cerrado a acceso directo. Sustitución, retirada, eliminación y expiración quedaron aceptadas el 13 de noviembre; la revisión visual móvil integral permanece pendiente.
- El 9 de noviembre de 2026 se publicó el endurecimiento versionado mediante despliegues separados de Firestore Rules, ocho Functions afectadas y Hosting. `bootstrapAuthorization`, `listAssetModels`, `updateAssetModel`, `setAssetModelStatus`, `deleteAssetModel`, `setAssetModelImage`, `removeAssetModelImage` y `getAssetModelImageAccess` quedaron `ACTIVE` en Node.js 22 y rechazaron solicitudes anónimas con HTTP 401.
- Hosting respondió HTTP 200 y sirvió `main-6R3WBRSA.js` y `styles-CISTRGAV.css`; Firestore rechazó con HTTP 403 la lectura anónima de `modelos_activos_limpiezas`. No se desplegaron Storage Rules, índices, secretos, datos, migración ni producción.

## Campus

- El 9 de noviembre de 2026 se aprobaron los specs y se autorizó implementar, probar y desplegar Campus únicamente en `inventario-stg` mediante servicios separados.
- La implementación usa cinco callables administrativas en `us-central1` y conserva Firestore cerrado a clientes.
- FCS y TUP no se crearán durante build o despliegue. Cualquier carga inicial será una operación de datos separada, explícitamente autorizada y evidenciada.
- La pantalla no consultará Snipe-IT. La futura migración resolverá correspondencias externas desde backend y referenciará `campusId`.
- Producción, migración y creación de datos de negocio permanecen fuera de alcance.
- El 9 de noviembre de 2026 se desplegaron por separado y únicamente a `inventario-stg` Firestore Rules, `listCampuses`, `createCampus`, `updateCampus`, `setCampusStatus`, `deleteCampus` y Hosting.
- Las cinco callables están `ACTIVE` como Functions v2 en `us-central1`, usan Node.js 22, máximo 20 instancias y `listCampuses` rechazó una solicitud anónima con HTTP 401.
- Firestore rechazó con HTTP 403 la lectura anónima directa de `campus`. Hosting respondió HTTP 200 en `/configuraciones/campus` y sirve `main-HWJHCEZJ.js`, `styles-CISTRGAV.css` y `chunk-DMN2xbo-.js`.
- La verificación administrativa autenticada confirmó el estado vacío y el modal aprobado sin crear documentos. No se desplegaron índices, Storage, secretos, migración ni producción.

## Permisos granulares — publicados en staging el 11 de noviembre de 2026

- ADR-007 y las specs asociadas gobiernan `bootstrapAuthorization`, Usuarios, Layout y las callables existentes de Categorías, Fabricantes y Modelos.
- No se creará una integración externa ni un proveedor nuevo. `usuarios` seguirá siendo la fuente canónica y Custom Claims conservará solo `authorized` y `role`.
- `setAuthorizedUserPermissions` reemplaza la matriz completa de otro registro `usuario`; cada callable de catálogo revalida la acción exacta contra el perfil canónico y el frontend solo presenta rutas y controles permitidos.
- La regresión local sobre `f3a4ca208d550cb3ba4569e28efe0258f177b832` aprobó 63 pruebas Angular, 47 unitarias de Functions, 30 con Auth/Firestore/Functions/Storage Emulator, 5 recorridos Chromium y 7 pruebas negativas del verificador de trazabilidad.
- Se desplegaron con `--only` y `--project staging` las 26 Functions afectadas y Hosting. Firebase confirmó la creación de `setAuthorizedUserPermissions` y 25 actualizaciones exitosas en Node.js 22 y `us-central1`.
- Hosting publicó 14 archivos, respondió HTTP 200 y sirve `main-XLEMZUF4.js`; la nueva callable respondió HTTP 401 sin sesión.
- La verificación posterior detectó y corrigió un desplazamiento de guards: Usuarios había recibido la capacidad de Categorías, Categorías la de Fabricantes, Fabricantes la de Modelos y Modelos conservaba `adminGuard`. La regresión sobre rutas reales aprobó 67 pruebas Angular en `d1d5b7bec7fe827bd79654ab0f25f93175c915ea`.
- El 11 de noviembre de 2026 se desplegó únicamente Hosting con esa corrección. La ruta `/configuraciones/modelos-activos` respondió HTTP 200 y sirvió `main-33DNKVBQ.js`; Functions, Rules, Storage, datos, secretos, IAM y producción permanecieron intactos.
- El 11 de noviembre de 2026 se publicó únicamente Hosting del acordeón de permisos sobre `77d84903f9ca5ad528014cd11518f74a8f1e29d2`. Firebase cargó 14 archivos; `/usuarios`, `main-G6DKMJDP.js` y `styles-YBUAO7AQ.css` respondieron HTTP 200. No se desplegaron Functions, Rules, Storage, índices, datos, secretos, IAM ni producción.
- La comprobación autenticada detectó que el CSS encapsulado anulaba visualmente `hidden`. Se corrigió en `f6a91de5deea6d8c16c8075150112078e8909a59` mediante renderizado estructural y se redesplegó únicamente Hosting. Firebase cargó 14 archivos; `/usuarios`, `main-2AWLN5BY.js` y `styles-6O34NL67.css` respondieron HTTP 200. Functions, Rules, Storage, índices, datos, secretos, IAM y producción permanecieron intactos.
- El refinamiento visual `6f112780370f9f890efc773e21288efc4f4f9497` añadió una transición de altura y opacidad de 180 ms sin reabrir controles cerrados. Se desplegó únicamente Hosting: Firebase cargó 14 archivos y `/usuarios`, `main-JZFE42HR.js` y `styles-K7H52MHM.css` respondieron HTTP 200. Functions, Rules, Storage, índices, datos, secretos, IAM y producción permanecieron intactos.
- El cierre `4013c35ae9e8d6eb95bbcefe9321706a876ce5af` implementó revocación selectiva por módulo y acción, revalidación deduplicada y separación entre Crear Modelo y Editar imagen. Tras aprobar 86 pruebas Angular, 47 unitarias de Functions, 31 de Emulator Suite, 7 recorridos Chromium y los controles de calidad, se desplegó únicamente Hosting con `--project staging --only hosting`. Firebase publicó 14 archivos; la raíz respondió HTTP 200 con `main-BEAIWWJ4.js`, `styles-K7H52MHM.css` y `no-store`. No se desplegaron Functions, Rules, Storage Rules, índices, datos, secretos, IAM ni producción.
- No se desplegaron Firestore Rules, Storage Rules, índices, datos, secretos, IAM ni producción. El 13 de noviembre de 2026 la aceptación funcional autenticada se completó con la cuenta `PROFESOR`; la revisión visual móvil integral permanece separada.

# Áreas

- Las callables `listAreas`, `getAreaCatalogs`, `createArea`, `updateArea`, `setAreaStatus`, `deleteArea` y `reconcileAreaCounts` operan en `us-central1` mediante Admin SDK.
- `deleteCampus` se vuelve a publicar porque ahora consulta canónicamente `areas` activas e inactivas.
- Firestore Rules mantiene `areas` y `areas_claves` cerradas. No se agregan índices compuestos, Storage, secretos, IAM, cron, datos o integraciones externas.
- El despliegue autorizado se limita a estas Functions, Rules y Hosting de `inventario-stg`; producción queda intacta.
- Publicación del 12 de noviembre de 2026: las siete Functions nuevas y `deleteCampus` quedaron activas en `us-central1`, Node 22. Las siete callables nuevas respondieron `401` sin sesión, Firestore respondió `403` para `areas` y `areas_claves`, y Hosting final respondió `200` con `main-2LPPUI52.js` y `styles-K7H52MHM.css`. No se crearon documentos.
- Endurecimiento del 12 de noviembre de 2026 sobre `5df7763ca23d862c7b4629f1088299b077d63b8d`: se desplegaron por separado y con `--project staging` únicamente `createArea`, `updateArea`, `deleteArea`, `reconcileAreaCounts` y Hosting. Las cuatro callables quedaron disponibles como v2, Node 22 en `us-central1` y respondieron HTTP 401 sin sesión; Hosting respondió HTTP 200 con `main-5BT6D7I5.js` y `styles-K7H52MHM.css`. No se desplegaron Rules, Storage Rules, índices, datos, secretos, IAM ni producción.
- Corrección final del 12 de noviembre de 2026 sobre `88ea3afaa568bcc46a4aed45951e50049c2703fe`: el diff real actualizó por separado y con `--project staging` únicamente `createArea`, `updateArea` y Hosting. Firebase confirmó ambas Functions v2 Node 22 en `us-central1`; las dos respondieron HTTP 401 sin sesión. Hosting publicó 15 archivos, respondió HTTP 200 y sirve `main-HZGOJ7WY.js` y `styles-K7H52MHM.css`. Firestore Rules, Storage Rules, demás Functions, índices, datos, secretos, IAM y producción permanecieron intactos. Esta comprobación técnica no acredita ARE-033.
- Aceptación autenticada del 12 y 13 de noviembre de 2026: `Omar Sánchez / Administrador` ejercitó en `inventario-stg` y `main-HZGOJ7WY.js` alta, edición, transferencia, desactivación, reactivación, duplicado rechazado, nombre obligatorio y eliminación de Áreas. Para completar la eliminación se usó exclusivamente `QA-DEL-20261112-1620`; la comprobación posterior confirmó su ausencia. Los Campus `QAARE33A-121126`, `QAARE33B-121126` y las Áreas protegidas `Área ARE-033 editada 20261112` y `Área temporal eliminación ARE-033 20261112-1525` permanecen activos. ARE-033 quedó aceptado sin despliegue adicional ni cambios en producción.
- La revisión autenticada a 320 px reprodujo desplazamiento global por el mínimo fijo del `body`. `5e645debf1df4239c6c5f73fc56ca9263ac65ae4` lo corrigió y reforzó LAY-020; 8 recorridos Chromium y los controles proporcionales aprobaron. Se desplegó únicamente Hosting con `--only hosting --project staging`; la aplicación conserva `main-HZGOJ7WY.js` y sirve `styles-TYZCJRJC.css`. La repetición autenticada aprobó escritorio y 320 px sin desbordamiento global. Functions, Rules, Storage, índices, secretos, IAM y producción permanecieron intactos.
- Aceptación funcional del 12 y 13 de noviembre de 2026: la Categoría `QA Imagen cierre 121126` y el Fabricante `QA Fabricante imágenes 121126` permanecieron protegidos. `QA-MODELO-IMG-20261112-1620` confirmó carga roja, sustitución azul, retirada y eliminación. `QA-EXP-20261113-A` mostró la miniatura roja con URL válida hasta `2026-11-13T16:41:56Z`; después de expirar, sin recarga manual, la aplicación obtuvo otra válida hasta `2026-11-13T16:46:51Z`. El modelo se eliminó y su ausencia posterior quedó verificada.
- La cuenta `PROFESOR` (`tup-d3001@tecplayacar.edu.mx`) confirmó el comportamiento real de permisos: inicialmente solo Dashboard; Modelos `Ver + Crear` sin imagen ni acciones no concedidas; revocación de `Ver` con redirección, submenú oculto y sesión conservada; revocación aislada de Editar con el diálogo abierto, conservando Modelos, Campus y sesión; y restauración final a `Sin permisos`. La autorización de `Eventos` no se modificó. Estas aceptaciones no requirieron desplegar Functions, Rules, Hosting, datos, IAM ni producción.

## Autorización del piloto de Categorías

Firebase empaqueta el directorio `functions/` para Cloud Build. El lockfile de distribución `functions/package-lock.json` contiene las resoluciones del workspace necesarias para ese paquete, incluido `websocket-driver@0.8.3` en el corte de 3.4. Antes de publicar se compararon las versiones e integridades con el lockfile raíz, se validó el plan de instalación con el manifiesto autónomo y se auditaron ambos árboles de runtime. La CLI compila TypeScript en el hook `predeploy` y sube el JavaScript generado.

`listCategories({ operation: 'authorizeNavigation' })` devuelve únicamente el perfil canónico personal y utiliza los mismos controles y errores que `bootstrapAuthorization({})`. Solo acepta la clave `operation` en esta modalidad. El listado habitual conserva su contrato `listCategories({})` y su comprobación de `categorias.ver`. Ambas solicitudes usan el mismo servicio de `us-central1` con `minInstances: 0`.

El 2 de diciembre se ejecutó `firebase deploy --only functions:listCategories --project staging`. Tras confirmar la revisión al 100 % y el contrato callable, se ejecutó `firebase deploy --only hosting --project staging -m "Piloto Categorias dbb74bcabbcafb714b6f1fef782fca1845aa8b9a"` con el build de staging de ese commit. [Revisiones y comprobaciones](modulo-categorias/pruebas.md#publicación-en-staging-del-2-de-diciembre-de-2026).

Si se necesita retirar el piloto, restaurar primero la versión de Hosting `86bd0dfb5da66945` del canal `live` de `inventario-stg` (release anterior `1795533634143000`). La función actual admite el listado del cliente anterior. Conservarla mientras haya clientes abiertos que soliciten `authorizeNavigation`. La revisión previa de la función era `listcategories-00004-tas`.

## Lectura de Fabricantes en staging

Hosting reenvía /api/listManufacturers a la callable del mismo nombre en us-central1 antes de la regla de la SPA. La navegación y el listado usan esta ruta en los dominios oficiales de inventario-stg. El contrato y los controles de acceso se describen en [Fabricantes](modulo-fabricantes/spec.md#primera-apertura-con-mínimo-cero).

## Lectura de Modelos en staging

Desde la versión 9a7b4dd24091a5a9, Hosting reenvía /api/listAssetModels en los dos dominios oficiales a la callable listAssetModels de us-central1 antes de la regla de la SPA. Se publicaron únicamente el listado y Hosting para este incremento. [Contrato de lectura](modulo-modelos-activos/spec.md#primera-apertura-con-mínimo-cero).

## Lectura de Campus en staging

Hosting dirige `/api/listCampuses` a la callable del mismo nombre en us-central1 antes de la regla general de la aplicación. Publicar primero la función compatible con el listado anterior y después el cliente de Hosting. [Contrato y alcance de Campus](modulo-campus/spec.md#primera-apertura-desde-dashboard).

El 3 de diciembre de 2026 se publicaron la revisión `listcampuses-00003-zeh` y Hosting `15be5e2d622b8d82` desde el árbol integrado en `28fd933`. [Evidencia de publicación y rendimiento](modulo-campus/pruebas.md#publicación-y-mediciones-en-staging).

## Apertura de Áreas

Los dominios oficiales de Hosting de inventario-stg envían `/api/listAreas` a la función regional en us-central1. La modalidad `{operation: 'authorizeNavigation'}` devuelve el perfil canónico. La llamada con `{}` devuelve el listado autorizado. El filtro y los formularios usan `getAreaCatalogs`. El límite inferior de instancias de `listAreas` es cero.

En inventario-stg, la revisión `listareas-00003-xib` recibe el 100 % del tráfico con mínimo cero. La versión de Hosting `68093b2e64932b02` sirve el listado en el mismo origen. [Verificación del despliegue de Áreas](modulo-areas/pruebas.md#publicación-y-mediciones-en-staging).

## Consulta por área de Activos

listInventoryAssets sirve autorización de navegación, páginas de hasta 25 bienes y ficha por ID con mínimo de instancias cero. setAuthorizedUserPermissions acepta areaIds y comprueba las nuevas referencias antes de persistir permisos y cobertura. La consulta no requiere conexión a Snipe-IT.

`manageInventoryCustody` recibe `id` de activo. `recipients` devuelve en `items` el directorio de usuarios activos ordenado por nombre y correo para el único desplegable, dentro del máximo admitido de 500 usuarios y previa comprobación de Asignar sobre el bien. `search` admite `term` de cero a 100 caracteres y `page` opcional desde 1. Devuelve `items`, `page` y `total`. Cada página contiene hasta diez usuarios activos ordenados por nombre, correo e identificador. Un filtro vacío lista todos los destinatarios autorizados para esta operación. `assign` recibe `recipientId`, `confirmarDisponibilidad`, `expectedVersion` y `solicitudId` UUID. `return` recibe `custodyId`, `expectedVersion` y `solicitudId`. En los dominios de staging, el SDK llama a `/api/manageInventoryCustody` en el mismo origen de Hosting. Ante un 401 de autenticación, el cliente revalida la sesión y puede repetir una vez con el mismo identificador si el operador conserva su cobertura. El mínimo de instancias es cero. `listInventoryAssets` expone el tipo de estado, el identificador de custodia vigente y la versión en las filas autorizadas. La fila incluye `responsableNombre` de la entrega vigente, sujeto a la cobertura de lectura del bien. El detalle proporciona el historial. `setAuthorizedUserPermissions` admite desde `versionPermisos: 3` para conceder o retirar Asignar.

`getInventoryAssetCreateCatalogs` devuelve las opciones autorizadas del alta. `createInventoryAsset` valida y guarda el bien. Ambas callables utilizan autenticación Firebase, validación canónica de permisos y mínimo cero.

### Activación de la serie de placas al migrar

Con Snipe-IT cerrado a nuevas emisiones, el responsable concilia la última placa institucional con el extracto completo, incluidos los archivados y pendientes. Debe revisar también las placas emitidas en destino antes del corte. La herramienta separada recibe solo `lote`, `ultimaPlaca` y una lista `placas` de la extracción conciliada. Ejecutar primero la validación y luego activar con el mismo archivo. El formulario pasa automáticamente a asignación en servidor. Un corte repetido conserva los números ya asignados.

La preparación usa `npm run functions:build` y `node scripts/serie-placas.mjs corte.json`. Para el ensayo en el emulador se agrega `--activar demo-inventario-tup` con `FIRESTORE_EMULATOR_HOST` configurado. El archivo contiene, por ejemplo, `{"lote":"ensayo","ultimaPlaca":"TUP-0099","placas":["TUP-0098","TUP-0099"]}`. La primera placa de ese ejemplo es `TUP-0100`. El comando comprueba el máximo del extracto y, al activar, los bienes ya presentes en destino. La escritura requiere acceso administrativo a Firestore.

### Consulta general de Activos

ACT-025 cambia únicamente cómo se compila `list-inventory.bundle.mjs` para `listInventoryAssets`. Se incluyen el cliente de Firestore, google-gax y gRPC con las versiones resueltas por cada consumidor. Node conserva la resolución de rutas auxiliares de protocolos desde el paquete correspondiente. Storage sigue externo. No cambian los endpoints, el cuerpo de las solicitudes, el proyecto, la región, los límites de instancias ni el transporte. Se publica solo esta función. Para revertir, reconstruir y publicar la misma función desde main anterior a ACT-025.

ACT-024 añade `listInventoryAssets({ operation: 'thumbnails', ids: string[] })` para la vista activa. Se admiten entre uno y diez identificadores válidos sin duplicados. Responde `{ images: [{ ids, webp, imagenClave? }] }` con grupos autorizados por modelo y WebP base64 de hasta 256 KiB antes de codificar. Se omiten bienes fuera de cobertura, archivados e imágenes ausentes o inválidas. Sin identidad se devuelve UNAUTHENTICATED, con perfil o permiso insuficiente PERMISSION_DENIED y con entrada inválida INVALID_ARGUMENT. La operación no carga el cliente de Storage hasta tener imágenes autorizadas. La lista y la ficha no esperan una descarga.

La ruta existente de Hosting usa la misma callable. Se publica primero `listInventoryAssets` y después Hosting. Se conserva `getInventoryAssetThumbnails({ view, ids })` para Histórico y clientes anteriores. Para revertir se restaura primero Hosting. No se modifican los mínimos de instancias ni se crean servicios.

ACT-023 usa en la entrada directa a `/activos` la operación existente `listInventoryAssets({ operation: 'authorizeNavigation' })`, que delega en `authorizeRequest`. El guard de sesión inicia esa comprobación y el de capacidad consume el resultado para esa navegación. Se elimina el POST adicional a `bootstrapAuthorization` en este recorrido. Solo se publica Hosting, sin modificaciones de Functions, mínimo de instancias, reglas ni datos.

`listInventoryAssets` admite búsqueda automática sobre los valores visibles y conserva el contrato anterior de campo explícito para clientes ya abiertos. Con el buscador vacío mantiene la consulta paginada con índices. Cuando hay texto, el servidor consulta las proyecciones de las áreas autorizadas. Una instancia puede reutilizarlas hasta un minuto si sigue vigente la revisión del área. La primera búsqueda o un área sin revisión requiere leer las filas de esa área y vista. La respuesta entrega una página con su total.

ACT-022 conserva el contrato y el mínimo de cero de `listInventoryAssets`. Solo se publica esta función. Se permiten 64 páginas por instancia, 30 segundos sin renovación, hasta 100 documentos dependientes y 128 KiB por entrada serializada. El servidor compara la fecha de actualización de cada área existente, incluidas las antiguas. Las escrituras deben seguir marcando las áreas en la misma transacción. Se revalidan en lote los documentos dependientes antes de omitir las consultas de selección, conteo y presentación. Si se exceden los límites, se conserva el recorrido normal. La caché de proyecciones de búsqueda se aplica al recalcular la página. En staging se registra únicamente el resultado de la caché y si la consulta llevaba texto.

`getInventoryAssetThumbnails` devuelve en una llamada las miniaturas de los bienes autorizados de la página o la ficha. Desde los dominios de staging, la consulta pasa por el mismo origen de Hosting. Si la primera petición recibe HTTP 401, la interfaz revalida la sesión y reintenta una vez si conserva la cobertura. Los bienes de un mismo modelo comparten la lectura de Storage. La carga de fotos se inicia después de recibir los datos del inventario.

ACT-021 añade `imagenClave` a los bienes con foto del inventario activo en `listInventoryAssets` y a sus grupos en `getInventoryAssetThumbnails`. Se deriva mediante SHA-256 del identificador de modelo, versión, disposición de almacenamiento y generación de la miniatura. Es una referencia opaca de comparación, sin URL, ruta ni capacidad de lectura. Si falta la clave en una de las respuestas se mantiene la visualización sin guardar esa descarga. Las entradas de ambas funciones y el contrato de Histórico se conservan. El despliegue se limita a estas dos Functions con mínimo cero y a Hosting.

La callable existente updateInventoryAssetStatus admite prepareEdit y edit para la edición completa. La preparación devuelve el borrador, la versión, la placa y los catálogos dentro del alcance canónico del editor. Edit recibe el borrador completo, un identificador de solicitud y la versión esperada. La respuesta indica el bien y su vista. Las anteriores operaciones prepare y update siguen admitiendo cambios de etiqueta.

## Permisos de Responsivas · etapa 2

`setAuthorizedUserPermissions` v4 exige el mapa completo de ocho ámbitos. Las versiones anteriores (sin versión, 2 y 3) pueden guardar el mapa anterior si no introducen ni suprimen permisos de Responsivas. Ante incompatibilidad se rechaza con `user-permissions-contract-outdated` y se solicita recargar. La transacción comprueba el valor vigente. El listado, alta y cambio de rol de Usuarios, el perfil inicial y los listados con autorización integrada comparten el registro. Sin endpoints nuevos.

## Responsivas · etapa 5

`manageResponsivaSettings` es una callable administrativa en us-central1 con mínimo cero. Admite `read` con página de historial, `version` con número para recuperar una copia y `draft` o `publish` con plantilla y revisión esperada. Publicar añade la confirmación de serie. La lectura incluye opciones mínimas de hasta 500 usuarios activos para distinguir homónimos. La escritura devuelve la revisión confirmada. Cada publicación añade una versión y actualiza puntero y serie en la misma transacción. Sin llamadas al generador, cambios de reglas ni Storage.

## Responsivas · etapa 4

`listResponsivas` (us-central1, mínimo cero) se expone también por `/api/listResponsivas` en Hosting. Admite `authorizeNavigation`, `list` con búsqueda de hasta 150 caracteres, área, categoría, fechas ISO de calendario y página positiva, y `detail` con ID. Cada página recalcula el alcance y total antes de recortar a diez, sin cursores reutilizables ni acceso por UID recibido. Devuelve opciones derivadas de las custodias autorizadas y el indicador sin áreas. Una sola función para lista y detalle general. El contrato personal se reserva para la etapa 8.

`listInventoryAssets` agrega la etiqueta opcional `responsiva` en lista y detalle activos para usuarios autorizados. Las dos consultas usan lecturas agrupadas. El coste de lista general depende de expedientes y relaciones en alcance, incluso al filtrar. Aplicar espera breve al escribir. Sin suscripciones ni instancias mínimas de pago.

## Responsivas · etapa 3

`manageInventoryCustody` mantiene el contrato de `assign` y responde solo con `{ id }`. Además de las lecturas de custodia, una entrega nueva consulta modelo, campus y categoría, reutiliza el área y añade como máximo una escritura de expediente. La decisión se resuelve al confirmar en servidor. Las referencias inválidas o la colisión con un expediente existente impiden la entrega con `failed-precondition`. El formulario existente permite cerrar y actualizar la ficha. Se conserva la idempotencia por solicitud. Sin llamadas desde el navegador a Responsivas, funciones nuevas ni cambios en `return`, `search` o `recipients`. Mínimo de instancias en cero.

## Responsivas (propuesta)

[RN-RESP-001](modulo-categorias/spec.md#etapa-1-de-responsivas) amplía `listCategories`, `createCategory` y `updateCategory` con el booleano `requiereResponsiva`. La autorización de navegación conserva su respuesta. Los contratos siguientes corresponden a etapas futuras.

| Operación prevista                     | Entrada y resultado esperado                                                                                                                                                                                                                |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `listResponsivas`                      | Vista propia o general, filtros, página y cursor ligado a la consulta. Devolver filas e indicadores autorizados. El servidor deriva el titular y el alcance.                                                                                |
| `getResponsiva`                        | Vista e ID de expediente. Proyección personal mínima o detalle de gestión. La preparación devuelve los dos firmantes de la versión publicada y el precio del activo.                                                                        |
| `manageResponsivaSettings`             | Consultar y publicar versiones o inicializar la serie conciliada. Solo administrador. No permitir retroceso del contador.                                                                                                                   |
| `issueResponsiva`                      | Vista previa sin reserva o emisión con ID de solicitud, versión del expediente, referencias revisadas y campos de entrega. El servidor reconstruye los datos canónicos y valida el permiso. Una discrepancia obliga a revisar el documento. |
| `confirmResponsiva` y `voidResponsiva` | ID de expediente, emisión, versión e ID de solicitud. Confirmar requiere dos afirmaciones y fecha efectiva. Anular exige motivo. Devolver el estado confirmado sin cambiar la custodia.                                                     |
| Descarga autenticada                   | Entregar el PDF original de la emisión solicitada tras validar Ver generales y la cobertura del área documental. No aceptar rutas de almacenamiento del cliente ni exponer enlaces permanentes.                                             |

Las escrituras distinguen un reintento idéntico de una petición distinta que reutiliza el mismo identificador. Denegar solicitantes anónimos o sin permiso y rechazar campos inesperados. Una versión vencida exige recargar. Los fallos al generar el PDF permiten recuperar la reserva. Sheets y Autocrat son referencias para el formato y la futura conciliación. La operación diaria no requiere leer ni escribir en estos servicios.

## PDF de responsivas

La callable `manageResponsivaPdf` acepta preparar, previsualizar, emitir, recuperar y descargar por ID de expediente. El servidor genera PDF carta con PDFKit. La vista previa y la descarga devuelven contenido PDF codificado en base64 y nombre de archivo. El original tiene una ruta determinada por el servidor. El navegador usa una URL de objeto temporal. `listResponsivas` incluye folio, estado y reservas recuperables. `listInventoryAssets` refleja el nuevo estado documental.

### Responsivas · etapa 7

`manageResponsivaPdf` admite la operación `confirmDelivery` con ID, versión esperada, folio, dos indicadores booleanos verdaderos, fecha efectiva ISO civil y observaciones. Confirma en Firestore y devuelve el folio y el estado de aviso, sin dirección. El servidor resuelve el receptor por la custodia coincidente. Un resultado `aceptado`, `fallido`, `incierto`, `sin_destinatario`, `deshabilitado` o `simulado` se comunica al operador. Un reintento idéntico devuelve `ya_confirmada`. La transacción crea una marca de aviso por emisión y únicamente su creador puede enviar al confirmar el commit. El transporte Gmail verifica entorno y dominio institucional y usa HTML con alternativa de texto y enlace a `/responsivas/mis-responsivas`. Si hay fallo o incertidumbre, el estado de la responsiva queda confirmado y no se repite el envío. `listResponsivas` incorpora el estado firmado, su contador y la versión para confirmar. El detalle agrega la confirmación y la descarga sigue utilizando el original.

En `inventario-stg` el indicador `RESPONSIVAS_GMAIL_ENTREGA=activo` habilita Gmail de Inventario para avisar al receptor activo. Sin indicador se simula, igual que en emuladores. Otros proyectos quedan deshabilitados. Se reutiliza el transporte institucional y el marco HTML de Mantenimiento. Un lote marcado se simula salvo que coincidan el ID exacto de expediente de `RESPONSIVAS_GMAIL_MUESTRA`, la marca de prueba en activo, custodia, expediente y emisión, el folio sintético y el operador como titular. Solo en ese caso se permite un aviso a `inventario@tecplayacar.edu.mx`. Retirar el indicador temporal al terminar. La aceptación SMTP no prueba recepción en bandeja.

### Lectura personal de Responsivas

La ruta `/responsivas/mis-responsivas` revalida el acceso al navegar. `listResponsivas` acepta `listMine` con vista `vigentes` o `historico` y página positiva. El servidor resuelve al titular y proyecta nombre, placa, folio, fecha de custodia, estado físico y estado documental. `manageResponsivaPdf` rechaza la operación retirada `downloadMine`, incluso en clientes anteriores. Las descargas de gestión siguen autorizadas por área.

### Responsivas · etapa 9

`listResponsivas` admite la vista de custodias cerradas y devuelve la cronología autorizada en el detalle. `manageResponsivaPdf` admite anular por folio, versión y motivo, y descargar una emisión histórica identificada dentro del expediente. La serie se consume únicamente al reservar una emisión confirmada.

## Equipos elegibles para mantenimiento

`listInventoryAssets` admite `soloMantenimiento: true` en el listado activo con búsqueda general. La ficha incluye `elegibleMantenimiento` (booleano o nulo si no se puede verificar). Ante categoría institucional sin configurar o inexistente, el filtro informa que la configuración necesita revisión. El listado habitual conserva su contrato. [Spec](modulo-mantenimiento/spec.md).

## Mantenimiento de equipos · Etapa 2

El bootstrap y las siete autorizaciones de navegación devuelven el mismo mapa que Usuarios. El guardado usa la callable administrativa existente con versionPermisos 5. [Contrato de Mantenimiento](modulo-mantenimiento/spec.md#etapa-2-permisos-y-navegación).

## Mantenimiento · Programación de visitas

manageMaintenanceSchedule acepta lookup con placa, o save con activoId, visitaId (nulo al crear), version, fecha y solicitudId UUID. Devuelve el equipo autorizado y su visita programada. La operación se publica en us-central1 con mínimo cero y una ruta de Hosting del mismo nombre bajo /api/. [Especificación](modulo-mantenimiento/spec.md#etapa-3-programar-y-reprogramar-visitas).

## Mantenimiento · Consulta general

listMaintenanceVisits recibe page, search y areaId. Devuelve items, áreas disponibles, page, total y sinAreas. Se publica como callable en us-central1 con mínimo de instancias en cero y reescritura de Hosting /api/listMaintenanceVisits. [Especificación](modulo-mantenimiento/spec.md#etapa-4-ver-mantenimientos-generales).

## Mantenimiento · Selección múltiple

manageMaintenanceSchedule incorpora candidates, que devuelve la lista autorizada de equipos y la versión de sus visitas. La operación save admite areaId como precondición del listado y conserva el contrato anterior. [Programación](modulo-mantenimiento/spec.md#selección-múltiple-para-programar-visitas).

## Mantenimiento · Registro de actividades

manageMaintenanceSchedule incorpora readActivities y saveActivities con visitaId y areaId. Guardar recibe las nueve respuestas, versionActividades y solicitudId. La respuesta contiene la versión y las respuestas canónicas. [Registro de actividades](modulo-mantenimiento/spec.md#etapa-5-registrar-las-actividades-de-una-visita).

**[Plantilla de mantenimiento](modulo-mantenimiento/spec.md#etapa-6-plantilla-configurable).** La callable manageMaintenanceSettings permite consultar, guardar borrador, recuperar versiones y publicar desde la configuración administrativa. La vista previa se compone en el navegador.

**[PDF de mantenimiento](modulo-mantenimiento/spec.md#etapa-7-hoja-de-mantenimiento-en-pdf).** manageMaintenanceSchedule acepta la operación visitPdf con visitaId, areaId y fecha programada en formato AAAA-MM-DD. Devuelve pdfBase64, placa y plantillaVersion. La vista, descarga e impresión comparten la respuesta.

**[Franjas de mantenimiento](modulo-mantenimiento/spec.md#etapa-8-horario-semanal-y-cupos).** manageMaintenanceSchedule incorpora readHours y saveHours (revision y franjas) para Administración y availability (fecha) para Programar. save incluye franja y revisionHorario tras activar el horario. listMaintenanceVisits y los equipos candidatos incluyen la franja si existe.

**[Aviso de mantenimiento](modulo-mantenimiento/spec.md#etapa-9-aviso-de-programación-por-correo).** La operación save de manageMaintenanceSchedule devuelve avisoCorreo sin aceptar campos nuevos. Solo el backend utiliza Nodemailer 10.6.7 (Node.js 22, carga diferida) para Google Workspace por SMTP con TLS implícito en smtp.gmail.com, puerto 465. Los emuladores simulan. El remitente es `inventario@tecplayacar.edu.mx`. En `inventario-stg`, `MANTENIMIENTO_GMAIL_INSTITUCIONAL=invitaciones` habilita invitaciones y respuestas a una dirección institucional validada por el servidor. `MANTENIMIENTO_GMAIL_CONCLUSION=activo` habilita además el aviso al custodio al cerrar. El canal excluye equipos, visitas, custodias y perfiles identificados como pruebas. Requiere `MANTENIMIENTO_GMAIL_APP_PASSWORD` en Secret Manager, vinculado a `manageMaintenanceSchedule` y, cuando está habilitado el aviso de firma, a `manageResponsivaPdf`. Sin el indicador, se vuelve a simulación al publicar la función. El indicador temporal `MANTENIMIENTO_GMAIL_PRUEBA` tiene prioridad y restringe cualquier envío a la casilla del remitente. Se exige un lote sintético identificado en el servidor. El lote de la etapa 9 admite programar y reprogramar una vez. El de la etapa 10 solo admite la programación inicial. Para MAN-042 se admite una programación inicial y una aceptación en el equipo ficticio del lote `qa-man-respuesta-20261216`, con custodia del mismo lote y el operador autenticado como su propio custodio de prueba. Se retiran los datos ficticios y el indicador de prueba. La cuenta de ejecución conserva acceso al secreto para el canal institucional. No se guardan credenciales en Git, archivos de entorno o el cliente. No hay envío en otros proyectos. Sin nuevos servicios en ejecución permanente.

[Configuración SMTP de Google Workspace](https://support.google.com/a/answer/176600?hl=es) · [Secretos en Firebase Functions](https://firebase.google.com/docs/functions/config-env?gen=2nd) · [Transporte de Nodemailer](https://nodemailer.com/smtp).

**[Invitación de mantenimiento](modulo-mantenimiento/spec.md#etapa-10-responder-a-la-invitación).** El asunto y la cabecera muestran «Invitación de mantenimiento». El botón «Revisar y responder» apunta a `https://inventario-stg.web.app/mantenimiento/invitacion/{id}`. `manageMaintenanceSchedule` admite `viewInvitation`, `invitationSlots`, `acceptInvitation` y `moveInvitation` con `invitacionId`. La disponibilidad solo expone franjas elegibles y revisión. `listMaintenanceVisits` incorpora el estado de respuesta sin devolver el identificador de la invitación. Al aceptar o confirmar un cambio, el servidor resuelve al autor de la invitación vigente por UID. Solo el primer cambio confirmado puede emitir el aviso, que se procesa después de confirmar la transacción. El resultado SMTP se registra en el evento de respuesta y se excluye de la vista del custodio. El cambio incluye cita anterior y nueva. Ninguna respuesta genera otra invitación.

[Cierre y hallazgos](modulo-mantenimiento/spec.md#etapa-11-cierre-y-seguimiento-de-hallazgos). `listMaintenanceVisits` admite vista opcional programadas (predeterminada), realizadas o pendientes. El listado incluye versión y al cerrar muestra fecha realizada y recuentos. `manageMaintenanceSchedule` recibe visitaId y areaId con readClosure, closeVisit o resolveFinding. Las escrituras añaden solicitudId UUID, version y, para cierre, versionActividades, fechaRealizada, observaciones y hallazgos (textos), o para resolver, indice y solucion. El cierre sin anomalías añade únicamente `sinAnomalias: true` con versionActividades cero y hallazgos vacíos. Devuelve el detalle con versión, captura y hallazgos. Se aplica el aviso de conclusión.

## Aviso de conclusión de mantenimiento

Etapa 12, RN-MAN-029 a RN-MAN-031. El aviso de conclusión se simula siempre en emuladores y, en staging, hasta habilitar su indicador junto con el canal institucional. En la etapa 12 se autorizó un solo cierre ficticio en `inventario-stg`, con remitente y destino exclusivos `inventario@tecplayacar.edu.mx`. Se exige coincidencia del lote `qa-man12-gmail-20261215` en visita, activo, custodia y usuario, el ID de visita igual al lote y el equipo del lote terminado en `-E`. La habilitación temporal de `MANTENIMIENTO_GMAIL_PRUEBA` y del secreto en `manageMaintenanceSchedule` no activa invitaciones. Finalizada esa prueba, se retiraron los datos sintéticos, la habilitación y el acceso temporal. Desde RN-MAN-043, la conclusión se autoriza también en staging. Las cinco variantes usan HTML y texto. El indicador temporal `MANTENIMIENTO_GMAIL_MUESTRA` solo admite el lote ficticio de MAN-045 con equipo y custodia marcados y el operador de la prueba como custodio. Permite la primera invitación, la aceptación y la conclusión exclusivamente a `inventario@tecplayacar.edu.mx`, sin interrumpir la entrega institucional. Se retiran el indicador y el lote al terminar. Producción queda fuera de alcance.

**Mis mantenimientos.** La callable `listMaintenanceVisits` admite `operation: 'listMine'` con `vista` (programadas o realizadas), `page` y `search`. Devuelve solo la página del titular, el total personal filtrado y la página efectiva según [RN-MAN-032 a RN-MAN-035](modulo-mantenimiento/spec.md#etapa-13-mis-mantenimientos). El enlace usa la invitación vigente de la etapa 10. La consulta no envía correo.

**Historial en Activos.** `listMaintenanceVisits` acepta `operation: 'assetHistory'`, `activoId`, `view` (activo o historico) y `page` entera positiva. Devuelve `programada` (fecha y franja opcional o null si no hay visita), `items`, `total` de cierres visibles y `page` efectiva según [RN-MAN-037](modulo-mantenimiento/spec.md#etapa-14-historial-en-activos). No invoca el envío de avisos.

## 3.6 · Fotografías

Sin ampliar las entradas de las callables de consulta. Resolver por lote, sin originales, dentro de cada vista. Los bytes WebP de una alternativa por daño no se reutilizan al volver a consultar. El acceso de los PDF no cambia. La incorporación individual es una primitiva interna, sin abrir otro acceso de importación.

setAssetModelImage admite además operationId opcional en formato UUID. La aplicación envía una identidad de operación por solicitud. Repetir la misma operación con los mismos bytes no publica otra versión. Un identificador con otra huella se rechaza. El servicio interno privado permite preserve, reconcile y repair sin exponerlos como callables.

## Etapa 3.7 · Rendimiento y costos

listInventoryAssets admite `includeAreas: true` únicamente en list sin areaId. Devuelve el mismo conjunto autorizado de opciones que areas junto con la página, en el mismo corte. Permanece la operación separada para el filtro de área y consumidores anteriores. Publicar primero el servidor cuando se autorice en otra intervención.

[Expediente de 3.7](auditorias/etapa-3-7-rendimiento-costos.md).
