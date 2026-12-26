# Proyecto

Sistema Institucional de Inventario TUP — migración progresiva desde Snipe-IT.

## Metodología

Desarrollo por especificaciones. Todo código debe ser trazable a `specs/`.

## Fuente de verdad

1. `specs/reglas-negocio.md`
2. `specs/modelo-datos.md`
3. `specs/seguridad.md`
4. `specs/integraciones.md`
5. `specs/arquitectura.md`
6. `specs/<modulo>/spec.md`
7. `specs/<modulo>/tareas.md`
8. `specs/<modulo>/pruebas.md`
9. `specs/design-system/spec.md`
10. ADR en `specs/decisiones/`

## Reglas obligatorias

- No implementar funcionalidades fuera de especificación.
- Todo cambio de código, configuración, dependencias, infraestructura, datos controlados o despliegue debe actualizar primero o conjuntamente las specs afectadas.
- Ningún cambio se considera terminado hasta reflejar su alcance y estado real en `spec.md`, `tareas.md`, `pruebas.md`, la matriz de trazabilidad y las specs transversales que correspondan.
- La documentación nunca debe anticipar como completado un cambio que todavía no haya sido implementado y verificado.
- Toda interfaz nueva o modificada debe superar `npm run lint:visual`; no se desactiva la guardia para aceptar estilos duplicados.
- Los SCSS encapsulados no redefinen primitivas globales ni introducen colores hexadecimales locales.
- Altas, ediciones y confirmaciones de eliminación de cualquier módulo usan `AppDialog`; no se permiten formularios administrativos inline ni `window.alert`, `window.confirm` o `window.prompt`.
- No crear colecciones, campos, roles, rutas o Functions no documentados.
- No modificar el modelo de datos o reglas de seguridad sin actualizar primero sus specs y pruebas.
- Angular nunca accede directamente a datos administrativos ni contiene secretos.
- Los guards del cliente no sustituyen Functions ni Security Rules.
- Toda mutación administrativa se ejecuta mediante Cloud Functions callable y valida el perfil canónico.
- No utilizar datos reales ni producción para desarrollo o pruebas manuales.
- `demo-inventario-tup` es exclusivamente el proyecto local de Emulator Suite.
- `staging` se usa únicamente como alias explícito de `inventario-stg`.
- En 3.8 y 3.9 se suspende la autorización continua de despliegue por instrucción expresa. Solo se autorizan demo local e integración GitHub. No reactivar al integrar o cerrar la fase. Compruebe la autorización específica de cada intervención y [el estado vigente](specs/estado-actual.md).
- Regla de publicación de los incrementos con autorización continua vigente en su momento. Todo cambio implementado y validado debe desplegarse también en `inventario-stg`, limitando `firebase deploy` mediante `--only` al servicio afectado y usando siempre `--project staging`.
- La autorización continua de staging no amplía el alcance funcional ni autoriza producción, datos reales o servicios no afectados por el cambio.
- El proyecto `inventario-stg` está autorizado exclusivamente para los módulos incluidos en el alcance vigente y su infraestructura documentada.
- El plan Blaze está habilitado únicamente en `inventario-stg`; toda creación de recursos con costo debe limitarse al alcance solicitado y documentarse.
- El alias y proyecto de producción permanecen pendientes; ningún despliegue productivo está autorizado.
- Las credenciales de Snipe-IT son secretos de backend y nunca se guardan en Angular o Git.
- La migración desde Snipe-IT se especificará e implementará como herramienta separada.
- Interfaz WCAG 2.2 AA y responsive desde 320 px.
- Ante contradicción o ambigüedad funcional, detener la implementación y actualizar specs.

## Skill Angular oficial

- Para tareas Angular sobre componentes, templates, estado reactivo, formularios, inyección de dependencias, navegación, accesibilidad, estilos o pruebas, consultar `.agents/skills/angular-developer/SKILL.md` y únicamente las referencias pertinentes a la tarea.
- Las especificaciones aprobadas determinan alcance, reglas, contratos y aceptación; la skill aporta orientación técnica y no autoriza módulos, cambios funcionales, arquitectura, dependencias o herramientas nuevas. Ante contradicción, explicar el efecto y conservar los contratos aprobados hasta contar con una decisión que los modifique.
- Conservar Angular standalone y TypeScript estricto, `Page → Facade → Gateway`, la estrategia vigente de Signals y formularios, las primitivas compartidas incluido `AppDialog`, WCAG 2.2 AA desde 320 px, el descarte de respuestas tardías de sesiones anteriores y la autorización canónica mediante backend y callables.
- Signal Forms, SSR, Angular Aria, MCP, migraciones y demás recomendaciones opcionales requieren un incremento especificado y aprobado; su presencia en la skill no implica adopción automática.
- Para cambios de código, ejecutar las validaciones proporcionales del repositorio. Instalar o actualizar esta skill no es un servicio Firebase desplegable.

## Alcance autorizado inicial · archivo histórico

Las siguientes autorizaciones y estados corresponden a sus cortes. ARE-033 quedó aceptado el 13 de noviembre de 2026 para la revisión `5e645de` según [las pruebas de Áreas](specs/modulo-areas/pruebas.md). Las menciones previas de revisión pendiente se conservan como antecedentes. Ningún SHA de esta sección acredita el HEAD actual.

- Base Angular standalone estricta.
- Firebase Authentication con Google, autorización canónica y emuladores.
- Shell privado inicial.
- Login institucional.
- Dashboard inicial de bienvenida, sin KPI simulados.
- Usuarios administrativos con los roles iniciales `admin` y `usuario`.
- Firestore Rules de denegación por defecto.
- `modulo-categorias` y el grupo administrativo `Configuraciones`, autorizados para implementación, pruebas y despliegue exclusivo a staging el 7 de noviembre de 2026, limitados a sus specs vigentes.
- `modulo-fabricantes`, autorizado expresamente el 7 de noviembre de 2026 para implementación, pruebas y despliegue exclusivo a staging, limitado a Nombre, Notas y su administración conforme a sus specs vigentes.
- Fabricantes fue desplegado únicamente a `inventario-stg` el 7 de noviembre de 2026: Firestore Rules, cinco Functions y Hosting. Las Functions están activas y rechazan solicitudes anónimas; producción, datos y migración permanecieron intactos.
- `modulo-modelos-activos`, autorizado expresamente el 7 de noviembre de 2026 para implementación, pruebas y despliegue exclusivo a staging, limitado a Nombre, Categoría, Fabricante, Modelo No., Notas e Imagen conforme a sus specs vigentes y ADR-005.
- Modelos de activos fue desplegado únicamente a `inventario-stg` el 7 de noviembre de 2026: Firestore Rules, Storage Rules, nueve Functions nuevas, dos Functions de eliminación reforzadas y Hosting. El bucket regional `inventario-stg.firebasestorage.app` quedó en `US-CENTRAL1`, vacío y cerrado a clientes. Producción, datos reales y migración permanecieron intactos.
- La primera lectura autenticada de una miniatura reveló falta de permiso de firma. Con autorización expresa se concedió `roles/iam.serviceAccountTokenCreator` únicamente a la cuenta runtime de staging sobre sí misma y se actualizó solo `getAssetModelImageAccess`; la miniatura cargó en sesión administrativa, Storage siguió cerrado y producción no fue modificada.
- `modulo-campus`: aprobado el 9 de noviembre de 2026 como raíz física para Áreas, coberturas de Coordinaciones, asignaciones y Activos; implementación, pruebas y despliegue exclusivo a staging están autorizados conforme a sus specs. No incluye crear FCS, TUP ni otros datos.
- Campus fue desplegado únicamente a `inventario-stg` el 9 de noviembre de 2026: Firestore Rules, cinco Functions y Hosting. Las Functions están `ACTIVE`, la ruta administrativa fue verificada vacía y no se crearon datos de negocio; producción permaneció intacta.
- `modulo-areas`: autorizado el 12 de noviembre de 2026 como catálogo físico dependiente de Campus, limitado a Campus, Nombre y Notas, integridad transaccional, reconciliación manual y despliegue exclusivo a staging. La decisión inicial de administración ordinaria exclusiva de `admin` fue sustituida el 20 de noviembre de 2026 por capacidades granulares; `reconcileAreaCounts` permanece exclusivo de `admin` canónico.
- Áreas fue desplegado únicamente a `inventario-stg` el 12 de noviembre de 2026: Firestore Rules, siete Functions nuevas, `deleteCampus` y Hosting. Las ocho Functions afectadas están en Node 22, las siete callables de Áreas rechazan anónimo con `401`, Rules niega ambas colecciones con `403` y Hosting final sirve `main-2LPPUI52.js`; no se crearon datos y producción permaneció intacta.
- El cierre de endurecimiento `5df7763ca23d862c7b4629f1088299b077d63b8d` validó generaciones administrativas, respuestas fuera de orden, revalidación posterior a negativas, guardado por operación, aislamiento de diálogos, contadores inválidos, nombres invisibles e inspector indeterminado. Se actualizaron por separado únicamente `createArea`, `updateArea`, `deleteArea`, `reconcileAreaCounts` y Hosting en staging; las cuatro callables rechazaron anónimo con `401` y Hosting sirve `main-5BT6D7I5.js`. Rules, datos, secretos, IAM y producción permanecieron intactos; ARE-033 continúa pendiente de aceptación autenticada real.
- La corrección `88ea3afaa568bcc46a4aed45951e50049c2703fe` cerró errores de autorizaciones sustituidas, frescura ante negativas posteriores, `loading` huérfano de Áreas, identidades normalizadas vacías, carreras transaccionales y recuperación posterior al alta. Aprobó 112 Angular, 52 Functions, 42 Emulator Suite y 8 Chromium. Se desplegaron únicamente `createArea`, `updateArea` y Hosting en staging; ambas callables rechazaron anónimo con `401` y Hosting sirve `main-HZGOJ7WY.js`. Rules, demás servicios, datos, secretos, IAM y producción permanecieron intactos; ARE-033 continúa pendiente.
- La corrección responsive `5e645debf1df4239c6c5f73fc56ca9263ac65ae4` retiró el ancho mínimo global que excedía los 305 px útiles cuando el viewport de 320 px mostraba barra vertical y reforzó LAY-020 contra `documentElement.clientWidth`. Ocho recorridos Chromium y los controles proporcionales aprobaron; se desplegó únicamente Hosting a staging y la repetición autenticada aprobó escritorio y 320 px con `main-HZGOJ7WY.js` y `styles-TYZCJRJC.css`. Functions, Rules, Storage, datos, secretos, IAM y producción permanecieron intactos.
- Endurecimiento transversal previo a Fabricantes, autorizado el 7 de noviembre de 2026: cierre de lectura directa de Usuarios, revocación defensiva, encabezados y caché de Hosting, CI y reconciliación documental conforme a ADR-004.
- Permisos granulares para Categorías, Fabricantes, Modelos de activos, Campus y Áreas: asignación posterior desde Usuarios, denegación por defecto para `usuario`, autorización canónica en backend y filtrado defensivo de navegación y acciones conforme a ADR-007 y `specs/patrones/permisos-modulares.md`. No incluye Coordinaciones ni alcance territorial de Activos.

- Activos individuales, primer incremento aprobado el 4 de diciembre de 2026. Incluye la consulta por área de Activos e Histórico, administración de coberturas desde Usuarios y publicación por desarrollo y main hacia inventario-stg. Se mantiene el mínimo de instancias en cero.

- Alta manual de Activos autorizada con permiso Crear independiente, área vigente y placa institucional única, también en Histórico. La verificación en inventario-stg admite datos y cuenta sintéticos temporales con retirada posterior.

- Edición de la ficha de Activos e Histórico con placa inmutable y autorización sobre ambas áreas conforme a RN-ACT-011.

- Entrega y devolución de Activos a personas activas del módulo Usuarios, autorizadas conforme a RN-ACT-012–015 y RN-USR-013 en emuladores e inventario-stg.

- Responsivas para nuevas entregas, etapas 1 a 9 publicadas en staging. El alcance y las pruebas se recogen en la [spec de Responsivas](specs/modulo-responsivas/spec.md).

- Mantenimiento de equipos, etapas 1 a 14: historial en Activos y ciclo completo, Mis mantenimientos del custodio, cierre detallado o sin anomalías, seguimiento de hallazgos, correos HTML de invitación y conclusión al custodio y avisos de aceptación y cambio a quien programó la visita, con envío institucional autorizado únicamente en staging, horario semanal y cupos, generación e impresión del PDF por visita, plantilla configurable, registro de las nueve actividades oficiales, consulta general por área actual, programación y reprogramación de visitas, identificación por categoría estable en Activos, permisos en Usuarios y submenú Mantenimiento, con pruebas y publicación exclusiva en staging conforme a [su spec](specs/modulo-mantenimiento/spec.md).

## Fuera de alcance actual

- Coordinaciones y catálogos independientes de personas y ubicaciones.
- Preparación de la migración histórica de responsivas desde Google Sheets (etapa 10 diferida).
- Migración o sincronización de Snipe-IT.
- Métricas funcionales del Dashboard.
- Creación o despliegue de proyectos Firebase de producción.
- Datos reales.

El corte vigente y la separación entre implementación, validación, integración, staging y aceptación se resumen en `specs/estado-actual.md`; la secuencia futura no autorizada está en `specs/plan-siguientes-modulos.md`.

## Definición de terminado

- Cumple specs, seguridad, modelo y ADR aplicables.
- Pruebas, lint, formato y build están en verde.
- No introduce datos simulados como información real.
- No expone secretos ni identificadores productivos.
- Documentación y trazabilidad están actualizadas.
- Todo módulo funcional nuevo incorpora durante su implementación su identificador tipado en frontend y backend, acciones realmente soportadas, sección en Usuarios → Asignar permisos, persistencia, validación canónica, guard, navegación, interfaz condicionada, revocación en sesión, denegación por defecto, prueba de contrato y trazabilidad. Un módulo que omita cualquiera de estos elementos no está terminado.
