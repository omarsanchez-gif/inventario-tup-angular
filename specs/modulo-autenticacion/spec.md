# Spec: Autenticación

## Estado

El contrato base y la entrega de permisos sanitizados para Categorías, Fabricantes, Modelos, Campus y Áreas están implementados. La publicación del contrato de cinco módulos se limita a staging.

## Objetivo

Permitir acceso únicamente a cuentas institucionales previamente autorizadas y activas.

## Alcance

- Google Sign-In mediante Firebase Authentication.
- Callable `bootstrapAuthorization` sin identidad suministrada por el cliente.
- Validación de dominio, correo verificado, estado, rol y compatibilidad de UID.
- Asociación inicial de UID, actualización de último acceso y claims.
- Recuperación y cierre de sesión.
- Guards para rutas invitadas, autorizadas y administrativas.
- Al negar acceso se intenta retirar claims y revocar refresh tokens; una falla de limpieza no sustituye el error funcional original.
- La transacción que vincula el UID vuelve a comparar el correo canónico con el correo autenticado normalizado.
- La pérdida o sustitución de sesión invalida resultados pendientes, limpia estados privados y navega con reemplazo a `/login`.

## Contrato

```text
bootstrapAuthorization({}) →
  uid, nombre, correo, rol, activo: true, claimsUpdated,
  permisos: { categorias[], fabricantes[], modelosActivos[], campus[] }
```

Errores: `unauthenticated`, `domain-not-allowed`, `user-not-authorized`, `user-inactive`, `uid-conflict`, `invalid-role`, `service-unavailable`.

`recordSuccessfulAccess` recibe UID y correo autenticados. Antes de asociar el UID comprueba existencia, correo sin cambios, estado activo, rol válido y ausencia de conflicto. Un cambio de correo responde `user-not-authorized` y no actualiza UID, último acceso ni claims.

Angular mantiene una generación por identidad. Bootstrap, renovación de claims y lecturas administrativas solo pueden publicar estado si UID y generación continúan vigentes. `onAuthStateChanged(null)` y el logout invalidan primero la generación y luego retiran el shell privado.

`SessionScope` mantiene además una generación de acceso administrativo. Cambiar entre `admin` y `usuario` la incrementa aunque el UID no cambie; los consumidores exclusivos de `admin` capturan ese contexto y no pueden reutilizarlo después de retirar y restituir el rol.

ADR-007 amplía `bootstrapAuthorization` para devolver el mapa granular sanitizado desde `usuarios`; no lo copia a Custom Claims. `admin` recibe acceso efectivo total y `usuario` solo sus acciones explícitas. La misma operación revalida capacidades al entrar a una ruta protegida o recuperar foco, sin aceptar resultados de otra generación de sesión.

Un documento anterior se sanitiza con `campus[]` vacío para `usuario`; la ausencia del campo nunca concede acceso y no exige migración.

Para el mismo UID, Angular conserva además revisiones independientes por módulo y acción. La revalidación compara el mapa anterior con el nuevo: retirar `ver` invalida todo el módulo y retirar otra acción invalida solo las operaciones iniciadas con ella. Negativas acumuladas antes de iniciar una ronda la comparten; una negativa recibida durante perfil o claims agenda una ronda posterior. Los errores y finalizaciones de intentos sustituidos no modifican la sesión vigente. El patrón completo está en `../patrones/permisos-modulares.md`.

ACT-023 inicia la restauración de sesión de la entrada directa a `/activos` en el guard de la ruta protegida. Usa la misma autorización canónica mediante `listInventoryAssets`. La comprobación vale una sola vez dentro de esa navegación e intento vigentes. El resto de rutas conserva la inicialización general.

## Fuera de alcance

Registro público, contraseña, MFA, otros proveedores, invitaciones y alcance por Campus/Coordinación/Área.

## Compatibilidad del mapa de cinco módulos

`bootstrapAuthorization` entrega el mapa sanitizado de Categorías, Fabricantes, Modelos de activos, Campus y Áreas. Para un perfil `usuario` anterior sin `permisos.areas`, la respuesta contiene `areas: []`; `admin` recibe las cinco capacidades completas por rol. Los Custom Claims permanecen limitados a `authorized` y `role`. La reconciliación de una reducción de Áreas usa las generaciones de `SessionScope` y nunca rehabilita respuestas de una concesión anterior.

## Arranque de 3.7

La autorización inicial mantiene la solicitud vacía, los claims y el perfil canónico del servidor. Su proceso dirigido carga únicamente el objetivo solicitado con las dependencias de acceso. No inicializar imágenes, documentos ni correo.

## CAL-012 · Accesibilidad transversal

Permitir que la tarjeta y el botón de acceso se ajusten al ancho útil y al texto ampliado. [Criterios y límites](../calidad/spec.md).
