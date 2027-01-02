# Pruebas: Usuarios

## MOD-070 · Incorporación en staging

El 30 de diciembre de 2026 pasaron cuatro [casos adicionales](../../scripts/migracion/pruebas-lote-usuarios.mjs) del constructor de altas y de la máscara de permisos, además de los ocho del ensayo. La copia protegida restauró los seis perfiles en emulador. Se verificaron confirmación normal y con acuse perdido, corte obsoleto, interrupción, carrera, reanudación, bloqueo ante edición ajena y retorno al contenido original.

En [Usuarios](https://inventario-stg.web.app/usuarios) se recorrieron dos veces cinco páginas de 10, 10, 10, 10 y 7 filas, antes y después de recargar. Se conservaron 47 correos distintos con los mismos nombres, roles, estados y accesos. El filtro encontró el correo individual corregido, su apellido y el último registro. Cero coincidencias para el buzón sustituido y la referencia funcional excluida. La revisión canónica confirmó cuatro UID anteriores, un administrador y las dos lecturas personales en los 46 perfiles ordinarios. Las sesiones individuales nuevas no se iniciaron.

## MOD-070 · Simulación de Usuarios

El 30 de diciembre de 2026 pasaron ocho [pruebas sintéticas del adaptador](../../scripts/migracion/pruebas-usuarios.mjs) y 22 comprobaciones en Authentication y Firestore emulados. Se invocaron los manejadores compilados con datos ficticios, sin comunicación con Google real. Se comprobó primer vínculo del UID, rechazo por dominio, verificación, inactividad y conflicto, concurrencia por correo, preservación de permisos y ausencia de cobertura automática. Dos titulares consultaron solo sus proyecciones de lectura. Se rechazaron la suplantación y la administración por el perfil ordinario.

El ensayo del directorio y el selector de destinatarios incluyó 50, 100, 250 y 500 perfiles, con dos inactivos. Se probaron el filtrado Angular antes de cortar páginas, la búsqueda del último correo y los destinatarios activos. A 500 se rechazó un alta y a 1.000 se rechazaron las consultas de desborde. Es una prueba funcional local, sin medición de latencia de producción. Ver [alcance y reservas](../migracion/etapa-4-7-usuarios-local.md).

## Responsivas · etapa 2

Verificada en `inventario-stg` desde `808368a` el 8 de diciembre de 2026.

Verificar un único panel de cinco permisos, independencia de las lecturas y conservación del mapa al editar. [Criterios y seguimiento](../modulo-responsivas/pruebas.md#etapa-2-usuarios-y-navegación).

- USR-001: `admin` accede; `usuario` y anónimo son rechazados.
- USR-002: toda lectura y escritura directa a Firestore se rechaza, incluso con token de `admin`.
- USR-003: alta válida crea autorización sin cuenta Authentication.
- USR-004: correo externo, inválido o duplicado se rechaza.
- USR-005: edición conserva campos administrados y bloquea correo con UID.
- USR-006: desactivar sincroniza claims y revoca refresh tokens.
- USR-007: nadie se elimina, desactiva o degrada a sí mismo.
- USR-008: siempre permanece un administrador activo.
- USR-009: 501 registros producen error y nunca lista parcial.
- USR-010: interfaz soporta carga, vacío, error, búsqueda y operación por teclado.
- USR-011: alta y edición abren el formulario modal compartido y Cancelar no persiste cambios.
- USR-012: eliminar requiere confirmación modal; cancelar no ejecuta la callable y confirmar la ejecuta una sola vez.
- USR-013: las acciones de cada usuario muestran únicamente iconos compartidos y conservan nombre accesible, tooltip, estado deshabilitado y operación por teclado.
- USR-014: la búsqueda ocupa el ancho disponible, filtra con cada entrada y reinicia el listado en la primera página.
- USR-015: el listado presenta 10 registros por página y el paginador informa intervalo, total y página actual con controles accesibles.
- USR-016: si falla `setClaims` durante una reducción de acceso, aun se intenta revocar refresh tokens y se responde `reconciliation-required`.
- USR-017: Auth, Functions y Firestore Emulator validan admin canónico, rechazo de `usuario` y anónimo, Rules cerradas, desactivación, claims, autoprotección y unicidad concurrente.
- USR-018: una lectura iniciada por una sesión anterior no repuebla el listado después de invalidar y limpiar su generación. <!-- trace:required -->
- USR-019: un error de duplicado iniciado en el formulario se anuncia dentro del diálogo en navegador real. <!-- trace:required -->

## Criterios del incremento de permisos

- USR-020: dos altas simultáneas del mismo correo crean un solo `usuario` con las dos lecturas personales y las ocho listas restantes vacías, sin áreas. <!-- trace:required -->
- USR-021: un documento anterior sin `permisos` se interpreta sin acceso granular cuando su rol es `usuario`; un `admin` conserva acceso total por rol. <!-- trace:required -->
- USR-022: solo un `admin` canónico puede reemplazar mediante `setAuthorizedUserPermissions` el mapa completo de otro registro con rol `usuario`. <!-- trace:required -->
- USR-023: módulo, acción, duplicado, campo o combinación desconocidos se rechazan sin escritura parcial; toda acción distinta de `ver` exige `ver`. <!-- trace:required -->
- USR-024: cambiar entre `admin` y `usuario` limpia permisos almacenados y nunca reactiva una configuración antigua al degradar el rol. <!-- trace:required -->
- USR-025: desactivar vuelve inefectivos los permisos sin perder su configuración; reactivar recupera solo el mapa canónico vigente. <!-- trace:required -->
- USR-026: `bootstrapAuthorization` entrega permisos sanitizados sin agregarlos a Custom Claims y una respuesta tardía no reemplaza la sesión actual. <!-- trace:required -->
- USR-027: la tabla resume Acceso total, Sin permisos o cantidad de módulos y muestra la acción iconográfica solo para filas `usuario`. <!-- trace:required -->
- USR-028: el diálogo separado usa fieldsets etiquetados, resuelve la dependencia de Ver, reemplaza el mapa una sola vez y conserva error, foco y reintento desde 320 px. <!-- trace:required -->
- USR-029: cancelar, Escape, backdrop o cierre visible no ejecutan la callable ni alteran el mapa. <!-- trace:required -->
- USR-030: un solicitante no puede asignarse permisos a sí mismo, modificar un `admin` mediante la matriz ni conceder acciones por payload desconocido. <!-- trace:required -->

## Criterios obligatorios para Campus

- USR-031: un documento anterior sin `permisos.campus` se sanitiza con Campus vacío para `usuario` y acceso total para `admin`, sin reescribir Firestore. <!-- trace:required -->
- USR-032: el diálogo presenta Campus como cuarto módulo, mantiene la dependencia de Ver y resume correctamente entre cero y cuatro módulos autorizados. <!-- trace:required -->
- USR-033: `setAuthorizedUserPermissions` acepta el mapa completo de cuatro módulos y rechaza sin escritura parcial un mapa anterior de tres módulos, campos adicionales o acciones desconocidas. <!-- trace:required -->
- USR-034: una pestaña anterior que envía el mapa de tres módulos recibe `user-permissions-invalid`; la prueba integral comprueba que el mapa canónico de cuatro módulos permanece íntegro y que un bootstrap posterior lo devuelve sin pérdida. <!-- trace:required -->
- USR-035: el diálogo presenta los módulos en un acordeón accesible de apertura individual, abre el primer módulo con permisos o el primero disponible, anima altura y opacidad sin exponer el panel contraído, actualiza el resumen textual y conserva selecciones al cambiar de panel desde escritorio y 320 px. <!-- trace:required -->

## Evidencia de endurecimiento local — 7 de noviembre de 2026

- `npm run test:emulators` aprobó 5 pruebas integrales en dos suites con Auth, Functions y Firestore Emulator.
- El flujo sintético aprobó `bootstrapAuthorization`, `listAuthorizedUsers`, desactivación mediante callable y sincronización de claims.
- Un token administrativo válido recibió HTTP 403 al intentar leer `usuarios` directamente; `usuario` y anónimo fueron rechazados por la callable.
- Las transacciones protegieron al solicitante y permitieron solo una de dos altas concurrentes con el mismo correo.
- Las pruebas unitarias verificaron que la revocación se intenta aunque falle `setClaims`.

## Evidencia de endurecimiento en staging — 7 de noviembre de 2026

- Firestore Rules se desplegaron sin advertencias y el acceso anónimo directo a `usuarios` respondió HTTP 403.
- Las cinco callables de Usuarios y `bootstrapAuthorization` quedaron `ACTIVE`, Node.js 22, `us-central1`, `maxInstances: 20`, y respondieron HTTP 401 sin sesión.
- En ese corte la aceptación autenticada real del listado y de las mutaciones administrativas permanecía pendiente para no alterar datos durante la verificación técnica; la aceptación acotada de permisos se completó el 13 de noviembre de 2026.

## Evidencia de staging — 6 de noviembre de 2026

- `npm run functions:build`, `npm run lint:functions` y `npm run format:check` aprobaron.
- `npm run test:functions` aprobó 4 pruebas en 2 archivos.
- Las cinco callables administrativas están `ACTIVE` en `inventario-stg`, región `us-central1`, con Node.js 22.
- Las cinco callables rechazaron solicitudes anónimas con HTTP 401.
- Queda pendiente validar USR-001 y el listado desde `/usuarios` con la sesión administrativa real; no se ejecutaron altas, ediciones, cambios de estado ni eliminaciones durante la verificación técnica.

## Evidencia local — acciones iconográficas

- USR-013 aprobó mediante prueba de componente: tres acciones sin texto visible, icono compartido, `aria-label` y tooltip dinámicos.
- Las 6 suites y 11 pruebas Angular aprobaron, junto con lint, guardia visual, formato y build de staging.
- El incremento fue desplegado únicamente en Hosting de `inventario-stg`; la comprobación remota confirmó HTTP 200 y los bundles esperados.
- Queda pendiente su aceptación visual autenticada en escritorio y móvil.

## Criterios de ampliación a Áreas

- USR-036: el acordeón presenta Áreas como quinto módulo y persiste sus acciones sin alterar Categorías, Fabricantes, Modelos o Campus. <!-- trace:required -->
- USR-037: cambiar de rol vacía todo el mapa y la cobertura, incluso al volver a `usuario`. Los perfiles previos sin `areas` mantienen el catálogo vacío. <!-- trace:required -->
- USR-038: un payload anterior de cuatro módulos responde `user-permissions-contract-outdated`, no escribe parcialmente y permite reintentar después de actualizar la pestaña. <!-- trace:required -->
- USR-039: el resumen de la tabla cuenta hasta cinco módulos con `ver` y no concede Áreas a usuarios existentes. <!-- trace:required -->
- USR-040: cada módulo del registro tipado aparece exactamente una vez en Asignar permisos, contiene todos los controles de acción registrados y el mapa enviado conserva exactamente las claves canónicas; la prueba deriva sus expectativas del registro y detecta omisiones sin copiar otra lista manual. <!-- trace:required -->
- USR-041: perder `admin` limpia datos visibles e invalida listado y mutación pendientes; restaurar `admin` al mismo UID no acepta sus respuestas, mientras una operación nueva sí puede publicar listado y mensaje sin ser alterada por la anterior. <!-- trace:required -->
- USR-042: perder `admin` cierra formularios de alta/edición, confirmación de eliminación y asignación de permisos; una respuesta anterior no cierra ni modifica un diálogo de la nueva etapa administrativa. <!-- trace:required -->

## Evidencia del mapa de cuatro módulos — 11 de noviembre de 2026

- USR-031–034 aprobaron sobre `2883ff57150bad1ef4fd3867a0d4ccd3190b9724`: Campus aparece como cuarto bloque, el resumen admite hasta cuatro módulos y el contrato anterior se rechaza sin perder el permiso almacenado.
- Las seis Functions administrativas de Usuarios y `bootstrapAuthorization` se actualizaron antes de Hosting únicamente en staging; quedaron `ACTIVE` y `setAuthorizedUserPermissions` rechazó una solicitud anónima con HTTP 401.
- En ese corte la aceptación autenticada del diálogo con una cuenta institucional parcial permanecía separada; se completó el 13 de noviembre de 2026 con la cuenta `PROFESOR`.

## Evidencia del acordeón de permisos — 11 de noviembre de 2026

- La primera implementación `77d84903f9ca5ad528014cd11518f74a8f1e29d2` no acreditó USR-035: aunque cambiaba `aria-expanded` y el atributo `hidden`, el `display: grid` encapsulado mantuvo visibles todos los paneles. La captura autenticada detectó la insuficiencia de las pruebas anteriores.
- La corrección `f6a91de5deea6d8c16c8075150112078e8909a59` renderiza estructuralmente solo el panel activo mediante `@if`; contraer un módulo lo retira del DOM sin perder los valores del `FormGroup`.
- La regresión nueva verifica presencia y ausencia reales de cada panel, expansión exclusiva y conservación de selecciones. Aprobaron 17 archivos y 73 pruebas Angular, 5 recorridos Chromium, lint, guardia visual, formato, build de staging y `git diff --check`.
- Se desplegó únicamente Hosting con `--only hosting --project staging`; `/usuarios`, `main-2AWLN5BY.js` y `styles-6O34NL67.css` respondieron HTTP 200. Functions, Rules, Storage, índices, datos, secretos, IAM y producción permanecieron intactos.
- Queda pendiente confirmar visualmente la corrección con la sesión institucional; la evidencia automatizada sí comprueba ahora el estado visible real en Chromium.
- El refinamiento `6f112780370f9f890efc773e21288efc4f4f9497` agregó una transición de altura y opacidad de 180 ms. Los paneles contraídos conservan el formulario, pero quedan a altura cero, `aria-hidden` e inertes. La regresión volvió a aprobar 73 pruebas Angular y 5 recorridos Chromium.
- Se redesplegó únicamente Hosting; `/usuarios`, `main-JZFE42HR.js` y `styles-K7H52MHM.css` respondieron HTTP 200. La preferencia global de movimiento reducido acorta la transición al mínimo.

## Aceptación visual de cierre — 12 de noviembre de 2026

- Una sesión real `Omar Sánchez / Administrador` abrió el diálogo de `Eventos` en escritorio y 320 px sobre `main-HZGOJ7WY.js` y `styles-TYZCJRJC.css`.
- El acordeón presentó una sola sección expandida, permitió contraer Categorías y abrir Fabricantes, conservó los resúmenes y cerró con Escape devolviendo el foco a `Asignar permisos a Eventos`.
- La matriz se inspeccionó sin modificarla: Categorías y Fabricantes conservan `Ver`, Modelos no tiene acceso y Campus conserva `Ver`.
- La presentación visual de USR-035 queda aceptada.

## Aceptación funcional de permisos — 13 de noviembre de 2026

- La cuenta real `PROFESOR` (`tup-d3001@tecplayacar.edu.mx`), con rol `usuario`, inició sin permisos y mostró únicamente Dashboard.
- Con Modelos `Ver + Crear` pudo acceder al listado y abrir `Nuevo modelo`; el formulario no mostró imagen y la tabla no mostró Editar, Cambiar estado ni Eliminar.
- Al retirar Modelos `Ver` con la ruta abierta, la pestaña volvió a Dashboard, desapareció el submenú, la sesión permaneció activa y la URL directa `/configuraciones/modelos-activos` también regresó a Dashboard.
- Con Modelos `Ver + Editar` y Campus `Ver`, retirar únicamente Editar cerró el diálogo de edición, retiró esa acción y conservó el listado de Modelos, Campus y la sesión.
- Al terminar se restauró el mapa vacío: la cuenta volvió a ver solo Dashboard y la tabla administrativa mostró `Sin permisos`. La autorización de `Eventos` no fue modificada.
- La aceptación funcional confirma concesión, dependencia de Ver, revocación inmediata y selectividad por módulo/acción sobre la versión de staging derivada de `5e645debf1df4239c6c5f73fc56ca9263ac65ae4`; no sustituye las pruebas automatizadas ni una revisión visual móvil integral de cada catálogo.

## Evidencia de aislamiento administrativo — 23 de noviembre de 2026

- USR-041 y USR-042 aprobaron sobre `161aabd271e2d6d79935b85470572a230097ae8b` dentro de 128 pruebas Angular: perder `admin` limpió listado, búsqueda, mensajes e indicadores, cerró los tres tipos de diálogo y descartó listados y mutaciones pendientes aun después de restituir el rol al mismo UID.
- Una operación administrativa nueva después de la restitución publicó su propio listado y mensaje; resolver después la mutación anterior no los alteró.

## Evidencia local — búsqueda y paginación

- USR-014 aprobó la búsqueda automática, el campo compartido a todo el ancho y el reinicio a página 1.
- USR-015 aprobó el límite de 10 filas, el intervalo visible, el total, la página actual y la navegación accesible.
- Las 7 suites y 13 pruebas Angular aprobaron, junto con lint, guardia visual, formato y build de staging.
- El incremento fue desplegado únicamente en Hosting de `inventario-stg`; la verificación remota confirmó HTTP 200 y los bundles esperados.
- Queda pendiente su aceptación visual autenticada en escritorio y móvil.

## Permiso Asignar y usuarios destinatarios

- USR-043: el administrador concede y retira Asignar con Ver, independientemente de Editar y Crear. Un perfil anterior a la ampliación empieza sin Asignar y guardar permisos desde un cliente anterior conserva la concesión o pide recarga antes de escribir. <!-- trace:required -->
- USR-044: el receptor mantiene los mismos permisos, áreas y rol después de la entrega. Su desactivación bloquea nuevas entregas y conserva las vigentes y cerradas. Una referencia de custodia protege al usuario frente a eliminación definitiva, incluso si una entrega y la eliminación coinciden. <!-- trace:required -->

Estos escenarios corresponden al diseño pendiente. Se comprobarán con los flujos de Usuarios y las operaciones de Activos.

La persona sintética sin áreas ni acceso previo recibió y devolvió un activo en inventario-stg. Se verificó la conservación de su rol y permisos. [Pruebas de custodia en staging](../modulo-activos/pruebas.md#pruebas-de-custodia-en-staging)

## Etapa 1 · Acceso personal al crear un usuario

- USR-045: alta por callable, primer acceso sin áreas a las dos consultas personales y denegación de las generales. Rechazar permisos o áreas en la solicitud, proteger cuentas inactivas, verificar altas de administrador, revocación independiente y persistencia al editar o reactivar. <!-- trace:required -->
- USR-046: crear un usuario en Chromium sin controles de permisos en el alta. Verificar «2 módulos» y las dos lecturas personales marcadas, con ambas generales desmarcadas y la ayuda de cada vista personal sin áreas. Revisar visualmente en staging con un perfil sintético sin identidad de acceso y retirarlo. <!-- trace:required -->

## Verificación del alta con lecturas personales en staging

El 17 de diciembre de 2026, la rama `feat/permisos-personales-alta` (`691c813`) pasó por [#147](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/147) a desarrollo (`53eca8a`) y por [#148](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/148) a main (`0a3b52a`). [Actions sobre el código integrado](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/50109550028) pasó al primer intento con 212 pruebas Angular, 82 unitarias de Functions, 92 de emuladores, 39 de Chromium y 8 de trazabilidad. También pasaron formato, lint, compilaciones y el umbral de auditoría de ejecución. Se mantienen las seis alertas moderadas de ejecución y las dos críticas y tres altas de la instalación completa ya documentadas. No se cambiaron dependencias. En el PR a main se repitió la validación porque una prueba de Fabricantes excedió cinco segundos. El mismo commit pasó sin modificar límites.

**USR-020, USR-037 y USR-045.** En emuladores, dos solicitudes del mismo correo crearon una sola autorización. Se rechazaron campos adicionales de permisos y áreas. El alta no creó una cuenta en Authentication. La primera vinculación de la identidad sintética sin áreas obtuvo únicamente las dos lecturas personales. Las dos consultas propias respondieron HTTP 200 y las dos generales y el alta por un usuario común respondieron HTTP 403. Retirar una lectura mantuvo la otra. Editar el nombre, reactivar y volver a iniciar sesión conservaron las revocaciones. El alta inactiva conservó el mapa y se denegó su acceso. El alta de administrador y el cambio de rol no recibieron las dos concesiones.

La primera ejecución local parcial en frío superó los límites de dos casos anteriores y reveló que USR-020 dependía de otra prueba para preparar al administrador. Se aisló la preparación. Con los emuladores ya iniciados pasaron las seis integraciones seleccionadas sin ampliar límites. En Chromium pasaron cuatro recorridos locales, incluida la revocación en los menús a 320 px.

**USR-046 en staging.** Se publicó únicamente `createAuthorizedUser`. La revisión cambió de `createauthorizeduser-00008-wun` a `createauthorizeduser-00009-bop`, con mínimo cero. Las otras 49 Functions y Hosting `e81df26652f5e471` conservaron sus revisiones. Se rechazó con HTTP 401 la solicitud anónima.

Desde [Usuarios](https://inventario-stg.web.app/usuarios) se creó un perfil sintético inactivo con rol Usuario. La tabla indicó «2 módulos». En Asignar permisos aparecieron marcadas solo «Ver propias» y «Ver propios». Se canceló el diálogo sin guardar. Firestore confirmó la ausencia de UID y áreas, las dos lecturas y las ocho listas restantes vacías. La sesión del destinatario se probó en emuladores. La inspección visual detectó una referencia obsoleta a la disponibilidad futura de las vistas en el panel Responsivas.

**Ayuda y verificación final.** La corrección de la ayuda (`204c17d`) pasó por [#149](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/149) a desarrollo (`f39f6f2`) y por [#150](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/150) a main (`938a638`). Se comprobaron los textos de ambos paneles en dos recorridos locales de Chromium. [Actions en main](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/50117138831) volvió a aprobar las 433 pruebas al primer intento. En este segundo despliegue solo se actualizó Hosting a `c52ce13fd95a204f`. Los 37 archivos comprobados coincidieron byte a byte con la compilación. Las 50 Functions conservaron sus revisiones.

Al volver a abrir el perfil en staging, los dos paneles explicaban el acceso personal sin áreas y conservaban marcadas únicamente las lecturas propias. Se retiró la autorización sintética. La interfaz confirmó la eliminación y la búsqueda exacta en Firestore devolvió cero registros. No se modificaron perfiles reales ni producción, no se enviaron correos ni se consumieron folios.

## Etapa 3.7 · Límites

Ejecutar `validate-catalog-bounds-3-7.mjs` con 499, 500 y 501 registros. Comprobar inactivos, alta al límite y rechazo explícito del exceso. [Expediente](../auditorias/etapa-3-7-rendimiento-costos.md).

## Arranque de 3.7

AUT-017 y USR-022 validan paquetes dirigidos en procesos nuevos y confrontan autorización, concesión, lecturas, rechazo de modificación y revocación. Mantener los tiempos originales de 15 y 20 segundos y no solapar cambios de permisos.

## CAL-012 · Regresión

Revisar nombre y correo en el formulario y el recorrido de la tabla con encabezados. Conservar búsqueda y alcance de consulta. [Registro común de mediciones y pruebas pendientes](../auditorias/etapa-3-8-accesibilidad-documentacion.md).
