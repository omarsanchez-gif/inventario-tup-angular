# Spec: Usuarios

## Estado

El módulo base y el incremento de permisos para Categorías, Fabricantes, Modelos, Campus y Áreas están implementados. La publicación se limita a staging.

## MOD-070 · Correspondencias de 4.7

Aplican las [decisiones de Sistemas](../migracion/etapa-4-7-usuarios-local.md#decisiones-de-sistemas) para la incorporación independiente por lote. La vigencia laboral confirmada habilita el acceso personal con independencia de la marca de origen. Conservar el límite de 500 perfiles incluidos los inactivos y revisar su ampliación al alcanzar 400. Para una regularización exigir confirmación individual de compatibilidad del rol y ausencia de revocación expresa vigente. Nunca reasignar una identidad existente por correo reciclado, restaurar permisos automáticamente ni usar la referencia territorial como cobertura.

## Objetivo

Permitir que `admin` gestione las autorizaciones institucionales del sistema.

## Alcance

- Ruta privada `/usuarios` visible solo para `admin`.
- Listado, búsqueda local y límite máximo de 500 registros.
- Alta, edición, activación, desactivación y eliminación.
- Roles iniciales `admin` y `usuario`.
- Sincronización de claims y revocación cuando exista UID.
- Asignación posterior e independiente de permisos sobre Categorías, Fabricantes, Modelos de activos, Campus y Áreas.

## Reglas críticas

- El alta no crea una cuenta de Authentication.
- Correo institucional único y normalizado.
- El correo no cambia después de asociar UID.
- UID, fecha y último acceso no son editables.
- Un administrador no puede reducir su propio acceso.
- Debe permanecer al menos otro administrador activo antes de reducir o eliminar uno.
- Toda mutación usa callable; las escrituras directas están prohibidas.
- El listado también usa callable; ninguna lectura directa de `usuarios` está permitida, aun con claim administrativo.
- Al reducir acceso, claims y revocación se intentan de forma independiente y cualquier fallo exige reconciliación.
- [RN-PER-005](../reglas-negocio.md) define las dos lecturas personales iniciales para altas con rol `usuario`.
- `admin` conserva acceso total por rol; `usuario` solo obtiene acciones explícitas y todo lo ausente se deniega.
- Solo `admin` puede reemplazar permisos de otro registro con rol `usuario`; nadie administra sus propios privilegios granulares.
- Cambiar el rol limpia el mapa de permisos para impedir reactivación accidental de autorizaciones antiguas.

## Modelo de permisos autorizado

Los permisos se guardan en el documento canónico `usuarios` como un mapa completo:

```text
permisos:
  categorias: ("ver" | "crear" | "editar" | "cambiarEstado" | "eliminar")[]
  fabricantes: ("ver" | "crear" | "editar" | "cambiarEstado" | "eliminar")[]
  modelosActivos: ("ver" | "crear" | "editar" | "cambiarEstado" | "eliminar")[]
  campus: ("ver" | "crear" | "editar" | "cambiarEstado" | "eliminar")[]
  areas: ("ver" | "crear" | "editar" | "cambiarEstado" | "eliminar")[]
  activos: ("ver" | "crear" | "editar" | "asignar")[]
  misResponsivas: ("ver")[]
  responsivas: ("ver" | "generar" | "confirmarEntrega" | "anular")[]
  misMantenimientos: ("ver")[]
  mantenimientos: ("ver" | "programar" | "registrar")[]
```

- Las listas no contienen duplicados y se persisten en el orden canónico mostrado.
- Cualquier acción distinta de `ver` exige incluir `ver`.
- En documentos anteriores, la ausencia de `permisos`, `permisos.campus` o `permisos.areas` equivale a listas vacías para los módulos ausentes de `usuario` y a acceso total para `admin`; no se necesita una migración destructiva.
- Un usuario inactivo conserva su configuración, pero no tiene ningún permiso efectivo hasta reactivarse.
- Los permisos son institucionales y funcionales para estos catálogos; `areas` permite administrar el catálogo global, pero no contiene alcance por Campus, Coordinaciones o activos de Áreas concretas.
- Los Custom Claims no incluyen este mapa. `usuarios` permanece como autoridad y `bootstrapAuthorization` devuelve una copia sanitizada para presentación y guards.

### Evolución histórica: Campus como cuarto módulo

El cuarto módulo vigente es:

```text
permisos:
  campus: ("ver" | "crear" | "editar" | "cambiarEstado" | "eliminar")[]
```

- La ausencia de `campus` en documentos anteriores se interpreta como lista vacía para `usuario` y acceso total para `admin` por rol.
- En ese corte la tabla resumía hasta cuatro módulos y Campus aparecía como cuarto `fieldset`; Áreas amplía ahora el mismo contrato a cinco.
- Guardar sigue siendo un reemplazo completo y atómico. En ese corte se exigían Categorías, Fabricantes, Modelos, Campus y Áreas.
- Un cliente anterior que envíe solo tres módulos recibirá `user-permissions-invalid`; el mapa existente no se modificará y la interfaz solicitará recargar.
- Conceder Campus no concede acceso a Activos de un Campus ni asigna Coordinaciones o Áreas.

## Administración de permisos

- La tabla agrega una columna `Permisos` con `Acceso total`, `Sin permisos` o la cantidad de módulos vigentes con `ver`; admite de uno a ocho. Las lecturas personal y general cuentan juntas dentro de Responsivas y dentro de Mantenimiento.
- Una acción iconográfica `Asignar permisos` abre un `AppDialog` independiente; no se incorpora al alta o edición de identidad.
- El diálogo identifica al usuario y presenta los módulos como un acordeón de apertura individual derivado del registro tipado: solo un módulo puede estar expandido y cada panel conserva su `fieldset` con las acciones declaradas mediante controles nativos etiquetados.
- Al abrir el diálogo se expande el primer módulo que ya tenga permisos; si ninguno los tiene, se expande el primero. Cada encabezado muestra el nombre, un resumen textual (`Sin acceso`, `Solo ver`, cantidad de permisos o `Acceso completo`) y un indicador de expansión.
- Contraer o cambiar de módulo no descarta selecciones. Los encabezados son botones nativos con `aria-expanded` y `aria-controls`; el acordeón admite teclado y mantiene todos los paneles en el mismo formulario.
- La apertura y el cierre interpolan altura y opacidad durante un intervalo breve, sin desplazar bruscamente el contenido. Todo panel contraído queda a altura cero, oculto para tecnologías de asistencia e inerte; `prefers-reduced-motion` reduce la transición al mínimo.
- Seleccionar Crear, Editar, Cambiar estado o Eliminar selecciona también Ver. Retirar Ver limpia las demás acciones del módulo.
- Guardar reemplaza el mapa completo mediante una sola callable; Cancelar, Escape, backdrop o cierre visible no persisten cambios.
- Durante el guardado se bloquean cierre y acciones duplicadas. Un error se anuncia dentro del diálogo con `role="alert"` y permite reintentar.
- En una fila `admin`, la tabla muestra `Acceso total por rol` y no ofrece una matriz editable.
- La interfaz funciona desde 320 px: los encabezados y paneles ocupan todo el ancho, las acciones se apilan cuando sea necesario y cada control conserva etiqueta, foco y objetivo táctil.

## Contrato callable autorizado

### `setAuthorizedUserPermissions`

Entrada:

```text
documentId: string
versionPermisos: 5
areaIds?: string[]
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
```

Comportamiento:

- Requiere solicitante `admin`, activo y distinto del objetivo.
- Requiere que el objetivo exista, esté activo o inactivo con rol `usuario` y permanezca sin cambios durante la escritura transaccional.
- Valida el vocabulario cerrado, elimina cualquier ambigüedad y reemplaza el mapa completo.
- Rechaza campos, módulos, acciones, duplicados o dependencias desconocidas sin realizar escrituras parciales.
- No modifica nombre, correo, UID, rol, estado, fechas ni claims.
- Responde con el mapa sanitizado persistido.
- `campus` y `areas` son obligatorios junto con los otros tres módulos; un mapa anterior de cuatro módulos es inválido y no produce escritura parcial.

Códigos funcionales nuevos:

- `user-permissions-invalid`
- `user-permissions-role-managed`
- `user-permissions-self-forbidden`
- Conserva `user-not-found`, `permission-denied`, `unauthenticated` y `reconciliation-required` cuando correspondan.

## Autorización vigente en frontend

- `bootstrapAuthorization` amplía su salida con el mapa efectivo sanitizado.
- El frontend conserva permisos en estado de sesión de solo lectura y descarta respuestas de UID o generación anteriores.
- Guards de capacidad revalidan la autorización canónica antes de entrar a una ruta de Configuraciones; el shell vuelve a comprobarla al recuperar foco.
- Una denegación backend refresca el perfil de forma deduplicada y elimina inmediatamente enlaces o acciones que ya no correspondan. La revocación selectiva del mismo UID sigue `../patrones/permisos-modulares.md`.
- La seguridad no depende del menú, guard o estado local.
- El listado y cada mutación capturan la generación de acceso administrativo además de la generación global de sesión. Todas las escrituras de estado se revalidan antes y después de cada espera relevante.
- La transición `admin → usuario` limpia inmediatamente listado, búsqueda, mensajes, indicadores y diálogos de Usuarios. Volver a `admin` con el mismo UID crea una generación nueva: ninguna respuesta de la etapa anterior puede restaurar datos, publicar mensajes, cerrar un diálogo posterior ni apagar su operación.
- Si `/usuarios` está activa durante la reducción de rol, el shell navega a `/dashboard` sin cerrar la sesión ni retirar capacidades granulares que el perfil vigente conserve.

## Presentación

- `Nuevo usuario` abre el formulario de alta dentro de `AppDialog`.
- `Editar` abre el mismo formulario modal con los datos permitidos.
- `Eliminar` abre una confirmación modal institucional; no usa `window.confirm`.
- Editar, activar, desactivar y eliminar se muestran como botones de icono en la columna de acciones, con nombre accesible y tooltip; no muestran texto visible.
- Asignar permisos sigue el mismo estándar iconográfico y solo aparece cuando el objetivo usa el rol `usuario`.
- La búsqueda filtra automáticamente por nombre o correo, ocupa todo el ancho y reinicia la paginación al cambiar.
- El listado muestra 10 usuarios por página mediante el paginador compartido e informa intervalo, total y página actual.
- Cancelar, Escape, backdrop o cierre visible descartan el diálogo sin mutar datos.
- Durante el guardado las acciones aplicables permanecen deshabilitadas.

## Fuera de alcance

Importación masiva, invitaciones, auditoría completa, perfiles reutilizables, puestos Jefe/Auxiliar, permisos para Usuarios, Coordinaciones, alcance territorial de Activos y roles adicionales.

## Ampliación vigente: Áreas como quinto módulo

- El diálogo `Asignar permisos` deriva todas sus secciones, etiquetas, controles y resumen del registro tipado: actualmente Categorías, Fabricantes, Modelos de activos, Campus y Áreas. Agregar un módulo al registro lo incorpora exactamente una vez sin editar otra lista de la página.
- Áreas admite `ver`, `crear`, `editar`, `cambiarEstado` y `eliminar`; marcar una escritura activa también `ver` y retirar `ver` limpia las escrituras del módulo.
- Las listas de los cinco catálogos quedan vacías al crear o cambiar el rol. Listado y bootstrap interpretan `areas` ausente como `areas: []` para `usuario`.
- `setAuthorizedUserPermissions` reemplaza exactamente los cinco módulos. Un payload antiguo de cuatro módulos responde `user-permissions-contract-outdated`, conserva íntegro el mapa almacenado y permite recuperar la operación recargando la aplicación.
- Guardar Áreas conserva las selecciones de los otros cuatro módulos. El resumen de tabla cuenta hasta cinco módulos con `ver`.

## Cobertura de Activos

Usuarios permite al administrador canónico asignar cero o más áreas por identificador, conceder consulta y distinguir edición. Las asignaciones y el mapa de permisos se guardan en una transacción. Cada área nueva debe existir y pertenecer a un Campus activo. Las relaciones anteriores pueden retirarse incluso después de inactivar un área.

El grupo Activos admite Ver, Crear y Editar. Crear requiere Ver y es independiente de Editar. Un formulario anterior que desconozca Crear no puede retirarlo accidentalmente.

## Usuarios como destinatarios de Activos

**RN-USR-013. Asignación implementada en Activos.** Usuarios será el único directorio para seleccionar a la persona que recibe el bien. El administrador podrá conceder «Asignar» en **Usuarios → Asignar permisos → Activos**. La acción requiere Ver, puede concederse sin Editar ni Crear y queda desactivada por defecto para los perfiles ordinarios existentes. Un cliente anterior que desconozca la acción deberá recargar antes de reemplazar una concesión que podría perderse.

Rosario, registrada como usuaria activa, puede recibir una PC aun con cero áreas, cero permisos y UID pendiente del primer inicio de sesión. Puede recibir varios activos usando el mismo registro. La desactivación impide nuevas entregas a Rosario y conserva las existentes para su devolución. Mientras su ID figure en una custodia vigente o histórica, se protege el registro frente a la eliminación definitiva y se ofrece la desactivación. Los cambios de nombre o de rol conservan la relación por ID.

La acción «Asignar» habilita un selector limitado al contexto del bien autorizado. La administración del directorio sigue siendo exclusiva del administrador. La futura lectura de responsivas personales se autorizará por titularidad del documento. Recibir un activo conserva los permisos operativos previos. [Flujo de custodia](../modulo-activos/spec.md#asignación-de-activos-a-usuarios)

## Responsivas · etapa 2

En Usuarios → Asignar permisos se incorpora una sección con Ver propias, Ver generales, Generar, Confirmar entrega y Anular. [Matriz de acceso de Responsivas](../modulo-responsivas/spec.md#acceso-y-navegación). Ver propias es independiente, sin áreas ni lectura de Activos. Solo las tres acciones operativas dependen de Ver generales. No se añade un rol ni un directorio. El mapa completo incluye `misResponsivas` y `responsivas`. Documentos antiguos sin estos ámbitos no otorgan acceso ordinario. Un cliente que no pueda conservar el mapa vigente deberá recargar antes de sustituirlo.

## Mantenimiento de equipos · Etapa 2

El panel Mantenimiento agrupa Ver propios, Ver generales, Programar y Registrar mantenimiento. Las áreas se seleccionan en el apartado Activos. El permiso personal y el general se pueden otorgar por separado. [Contrato de Mantenimiento](../modulo-mantenimiento/spec.md#etapa-2-permisos-y-navegación).

## Etapa 1 · Acceso personal al crear un usuario

En Usuarios → Nuevo usuario, la autorización administrativa y las dos lecturas de RN-PER-005 se guardan en la misma transacción de `createAuthorizedUser`. El formulario conserva nombre, correo, rol y estado. El servidor rechaza permisos y áreas enviados desde el formulario. El resumen muestra «2 módulos». Asignar permisos permite revisar «Ver propias» en Responsivas y «Ver propios» en Mantenimiento y revocarlos de manera independiente. La ayuda de cada panel identifica la vista personal que funciona sin áreas y distingue la cobertura de Ver generales.

Un perfil activo vinculado puede entrar en Mis responsivas y Mis mantenimientos desde su primera sesión institucional, incluso sin áreas. Rigen la titularidad de los documentos y la custodia de las visitas. Las listas generales, la programación, el registro, los catálogos y Activos requieren concesiones independientes. Un alta inactiva guarda el mismo mapa sin acceso efectivo hasta activarse. Se conservan todos los perfiles existentes, incluidas sus restricciones. Cambiar de rol sigue limpiando permisos y áreas según RN-PER-007.

[Pruebas de autorización y verificación visual del alta](pruebas.md#verificación-del-alta-con-lecturas-personales-en-staging).

## Etapa 3.7 · Límites

Usuarios conserva el límite institucional de 500 incluyendo inactivos. La paginación local requiere el conjunto administrativo ordenado y comprobado. El exceso se informa explícitamente. [Expediente](../auditorias/etapa-3-7-rendimiento-costos.md).

## Arranque de 3.7

El proceso de listAuthorizedUsers y setAuthorizedUserPermissions conserva las comprobaciones, transacciones y errores canónicos al arrancar de manera independiente. No almacenar decisiones de autorización en caché.

## CAL-012 · Accesibilidad transversal

Vincular los mensajes de nombre y correo a sus campos tras interacción, retirar el vínculo al corregirlos y dar acceso de teclado a la tabla. [Criterios y límites](../calidad/spec.md).
