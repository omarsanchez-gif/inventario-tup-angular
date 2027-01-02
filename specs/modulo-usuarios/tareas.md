# Tareas: Usuarios

## MOD-070 · Usuarios y correspondencias 4.7

- [x] Comparar los cortes en lectura, distinguir acceso y vigencia laboral, contrastar custodias y preparar la revisión privada.
- [x] Probar la [proyección](../migracion/etapa-4-7-usuarios-local.md), los límites y el aislamiento de las consultas personales.
- [x] Recibir la resolución institucional, contrastar identidades, ratificar el alcance de permisos y comprobar la recuperación específica.
- [x] Ejecutar el lote ratificado, revisar el directorio completo y comprobar la repetición sin altas adicionales. Cierre condicionado a la reserva de recuperación integral.

## Responsivas · etapa 2

Verificada en `inventario-stg` desde `808368a` el 8 de diciembre de 2026.

Verificar un único panel de cinco permisos, independencia de las lecturas y conservación del mapa al editar. [Criterios y seguimiento](../modulo-responsivas/pruebas.md#etapa-2-usuarios-y-navegación).

- [x] Definir modelo y seguridad.
- [x] Crear casos de uso y repositorio backend.
- [x] Exponer cinco callables administrativas.
- [x] Desplegar y verificar las cinco callables únicamente en `inventario-stg`.
- [x] Crear gateway, facade y pantalla Angular inicial.
- [x] Migrar alta y edición al formulario modal compartido.
- [x] Sustituir la confirmación nativa de eliminación por diálogo institucional.
- [x] Agregar pruebas de presentación y confirmación modal.
- [x] Sustituir las acciones textuales del listado por botones de icono compartidos y accesibles.
- [x] Incorporar búsqueda automática a todo el ancho y paginación compartida de 10 registros.
- [x] Completar pruebas integrales Auth/Firestore/Functions Emulator para acceso, Rules, desactivación, claims, concurrencia y autoprotección.
- [x] Cerrar toda lectura directa de `usuarios` y consumir exclusivamente las callables administrativas.
- [x] Hacer independiente el intento de revocación ante fallos de sincronización de claims.
- [ ] Validación visual y funcional con cuentas sintéticas.

## Incremento autorizado: permisos granulares

- [x] Separar permisos funcionales del futuro alcance por Campus, Coordinación y Área.
- [x] Definir módulos, acciones, denegación por defecto y acceso total de `admin`.
- [x] Definir el mapa canónico, compatibilidad con documentos anteriores y limpieza al cambiar rol.
- [x] Definir la asignación posterior desde una acción independiente de la tabla.
- [x] Definir `setAuthorizedUserPermissions` y la ampliación de `bootstrapAuthorization`.
- [x] Registrar la decisión en ADR-007 y specs transversales.
- [x] Obtener validación final del responsable y autorización separada para implementar.
- [x] Implementar repositorio, caso de uso y callable de reemplazo completo.
- [x] Adaptar contratos de Usuario y Autenticación sin incluir permisos en claims.
- [x] Implementar acción, resumen y diálogo accesible en Usuarios.
- [x] Incorporar guards de capacidad y actualización segura de la sesión.
- [x] Adaptar las callables de Categorías, Fabricantes y Modelos por acción.
- [x] Agregar pruebas unitarias, Emulator Suite, Angular y Playwright.
- [x] Validar formato, lint, guardia visual, builds, trazabilidad y auditoría.
- [x] Desplegar exclusivamente los servicios afectados a staging después de validar y recibir autorización de implementación.
- [ ] Ejecutar aceptación autenticada sin usar datos reales ni producción.

## Ampliación autorizada: permisos de Campus

- [x] Separar permiso funcional de Campus del futuro alcance por Campus, Coordinación y Área.
- [x] Definir compatibilidad por denegación para documentos sin `permisos.campus`.
- [x] Definir reemplazo completo de cuatro módulos y rechazo atómico de clientes anteriores.
- [x] Definir el cuarto bloque del diálogo y el resumen de hasta cuatro módulos.
- [x] Obtener validación expresa del responsable sobre esta ampliación.
- [x] Incorporar Campus al contrato canónico, al diálogo y a las regresiones.
- [x] Implementar contratos, backend, interfaz y regresiones después de la aprobación.
- [x] Desplegar Functions antes de Hosting y verificar que una pestaña anterior falle sin sobrescribir permisos.

## Refinamiento visual: acordeón de permisos

- [x] Definir un acordeón de apertura individual sin modificar el contrato canónico de permisos.
- [x] Documentar resumen textual, estado inicial, teclado, accesibilidad y conservación de selecciones.
- [x] Implementar la primitiva visual compartida y aplicarla al diálogo de Usuarios.
- [x] Agregar regresión de expansión única, resumen dinámico y conservación de valores.
- [x] Suavizar apertura y cierre mediante altura/opacidad, respetando `prefers-reduced-motion`, `aria-hidden` e `inert`.
- [x] Validar y publicar únicamente Hosting en staging.

## Endurecimiento de revocación modular

- [x] Documentar el patrón común de revisiones por módulo y acción.
- [x] Mantener separado el alcance funcional del futuro alcance territorial.
- [x] Reforzar USR-034 con rechazo atómico real del payload anterior y conservación del mapa de cuatro módulos.

## Ampliación autorizada: permisos de Áreas

- [x] Añadir Áreas como quinto bloque del acordeón y del resumen modular.
- [x] Persistir el mapa completo de cinco módulos conservando permisos ajenos a Áreas.
- [x] Normalizar documentos anteriores sin `areas` y rechazar con mensaje recuperable una pestaña antigua de cuatro módulos.
- [x] Actualizar altas, cambios de rol, listado y bootstrap al mapa de cinco módulos.
- [x] Validar y desplegar primero Functions compatibles y después Hosting en staging.
- [x] Completar aceptación autenticada de la concesión y reducción de Áreas con la cuenta `PROFESOR`.
- [x] Derivar secciones, etiquetas, controles y mapa del formulario desde el registro tipado y cubrir cada módulo registrado sin otra enumeración de prueba.

## Endurecimiento del contexto administrativo

- [x] Vincular listado y mutaciones de Usuarios a la generación de acceso `admin`, además de la sesión.
- [x] Limpiar estado y cerrar diálogos al reducir el rol sin cerrar la sesión válida.
- [x] Impedir que `admin → usuario → admin` rehabilite respuestas de la primera etapa administrativa.

## Usuarios como destinatarios y permiso Asignar

- [x] Especificar la elegibilidad de cualquier usuario activo, incluso antes del primer inicio de sesión y con cero áreas.
- [x] Incorporar Asignar al registro de acciones de Activos, al diálogo de permisos y al contrato de reemplazo que protege las concesiones existentes.
- [x] Proteger frente a eliminación los usuarios referenciados por custodias y probar la desactivación, la revocación y la compatibilidad de clientes con USR-043 y USR-044.

## Etapa 1 · Acceso personal al crear un usuario

- [x] Delimitar RN-PER-005 al alta con rol `usuario`.
- [x] Guardar las lecturas personales en la transacción de alta y validar los límites de acceso.
- [x] Probar el resumen y las selecciones en Chromium y verificar el alta en staging.
- [x] Verificar en staging la ayuda de los dos paneles de permisos personales y retirar el perfil de prueba. [Resultados de la etapa 1](pruebas.md#verificación-del-alta-con-lecturas-personales-en-staging).

## Etapa 3.7 · Límites

Verificar la capacidad del directorio sin almacenar usuarios en caché. [Expediente](../auditorias/etapa-3-7-rendimiento-costos.md).

## Arranque de 3.7

Extraer los controladores de acceso del índice manteniendo la implementación usada en descubrimiento. Separar las llamadas independientes en las pruebas sin anticipar la lectura concedida ni la revocación.

## CAL-012 · Aplicación

- [x] Integrar el cambio de accesibilidad de la [especificación](spec.md) sin modificar operaciones, permisos ni consultas.
