# Pruebas: Autenticación

- AUT-001: sesión ausente redirige a `/login`.
- AUT-002: usuario institucional autorizado accede a `/dashboard`.
- AUT-003: usuario inexistente, inactivo, externo o con UID conflictivo no accede.
- AUT-004: primer acceso asocia UID y actualiza último acceso.
- AUT-005: claims se renuevan antes de exponer contenido privado.
- AUT-006: logout reemplaza historial y retira el estado autorizado.
- AUT-007: errores se muestran con mensajes funcionales sanitizados.
- AUT-008: Login funciona por teclado y desde 320 px.
- AUT-009: al negar una identidad se intentan retirar claims y revocar refresh tokens, incluso si una de las operaciones falla.
- AUT-010: cambiar correo, o correo y rol, entre búsqueda y transacción rechaza la asociación; primer acceso válido, UID conflictivo e inactividad conservan su resultado. <!-- trace:required -->
- AUT-011: una autorización que termina después de perder la sesión no restaura el perfil ni el contenido privado. <!-- trace:required -->
- AUT-012: cerrar sesión en otra pestaña navega a Login y limpia los estados administrativos de la pestaña abierta. <!-- trace:required -->
- AUT-013: cambiar de usuario descarta perfil, claims y respuestas de solicitudes pertenecientes al UID anterior. <!-- trace:required -->
- AUT-014: un error tardío de `bootstrap` o renovación de claims, incluso de una ronda sustituida para el mismo UID, no cierra, limpia, redirige, publica error ni apaga la carga de la autorización vigente; el error del intento vigente conserva el rechazo y cierre esperados. <!-- trace:required -->
- AUT-015: `bootstrapAuthorization` entrega el mapa efectivo sanitizado sin agregarlo a Custom Claims; `admin` recibe acceso total y `usuario` denegación por defecto o sus acciones canónicas. <!-- trace:required -->
- AUT-016: una revalidación de permisos tardía de A no modifica menú, acciones, perfil o navegación de una sesión B vigente. <!-- trace:required -->

## Criterio obligatorio para Campus

- AUT-017: `bootstrapAuthorization` incorpora `campus[]`, interpreta su ausencia histórica como denegación para `usuario` y conserva acceso total efectivo de `admin` sin ampliar Custom Claims. <!-- trace:required -->
- AUT-018: una reducción para el mismo UID invalida únicamente el módulo y la acción modificados; operaciones y estado de otros módulos permanecen vigentes. <!-- trace:required -->
- AUT-019: varias respuestas `permission-denied` acumuladas antes de iniciar la lectura comparten una sola revalidación canónica y no generan cierre de sesión ni bucles de navegación. <!-- trace:required -->
- AUT-020: cada negativa queda cubierta por una lectura iniciada después de recibirla; si llega durante bootstrap o claims, se ejecuta una ronda posterior agrupada. Las respuestas o errores sustituidos no modifican perfil, capacidades, navegación, sesión ni finalización. <!-- trace:required -->

## Evidencia de endurecimiento local — 7 de noviembre de 2026

- La suite integral con emuladores autenticó una cuenta institucional sintética verificada, ejecutó `bootstrapAuthorization` y permitió el listado administrativo solo después de validar token y perfil canónico.
- Las pruebas unitarias confirmaron la revocación tanto en una negativa funcional como cuando falla la eliminación de claims.
- La aceptación manual del popup real de Google en staging permanece separada y pendiente.

## Evidencia remota de endurecimiento — 7 de noviembre de 2026

- `bootstrapAuthorization` quedó `ACTIVE` en Node.js 22, `us-central1`, con máximo 20 instancias y rechazo anónimo HTTP 401.
- Hosting conserva HTTP 200 y COOP `same-origin-allow-popups`; la aceptación manual del popup institucional es el control pendiente para cerrar el flujo real.

## Evidencia del cuarto módulo — 11 de noviembre de 2026

- AUT-017 aprobó con Emulator Suite sobre `2883ff57150bad1ef4fd3867a0d4ccd3190b9724`: el bootstrap devolvió `campus[]` sin ampliar Custom Claims y la ausencia histórica permaneció denegada.
- `bootstrapAuthorization` se actualizó únicamente en staging, quedó `ACTIVE` en Node.js 22 y rechazó la solicitud anónima con HTTP 401.

## Evidencia local de ciclo de sesión — 9 de noviembre de 2026

- Las 38 pruebas Angular y las 42 pruebas unitarias de Functions comprobaron la invalidación por generación, el descarte de respuestas tardías y la revalidación transaccional del correo autenticado.
- Las 17 pruebas integrales con emuladores comprobaron primer acceso, inactividad, UID conflictivo y autorización canónica sin utilizar proyectos reales.
- Playwright aprobó cuatro recorridos en Chromium, incluido cierre entre pestañas y rechazo de un perfil inactivo con datos sintéticos.

## Criterios de compatibilidad con Áreas

- AUT-021: `bootstrapAuthorization` normaliza un perfil anterior sin Áreas a `areas: []` para `usuario` y mapa completo para `admin`. <!-- trace:required -->
- AUT-022: retirar y restituir `areas.ver` incrementa su generación y ninguna respuesta anterior modifica la autorización vigente. <!-- trace:required -->
- AUT-023: una reducción de Áreas conserva la sesión, UID, claims y capacidades no relacionadas. <!-- trace:required -->

## Evidencia de revocación selectiva — 11 de noviembre de 2026

- AUT-018 y AUT-019 aprobaron sobre `4013c35ae9e8d6eb95bbcefe9321706a876ce5af`: la generación cambia solo para el módulo y la acción reducidos, y las negativas concurrentes comparten una única revalidación canónica.
- La regresión acumulada aprobó 86 pruebas Angular y no cerró la sesión ni alteró módulos ajenos al permiso retirado.

## Evidencia de generación administrativa — 23 de noviembre de 2026

- Sobre `161aabd271e2d6d79935b85470572a230097ae8b`, USR-041, USR-042 y LAY-033 aplicaron el contexto `captureAdminAccess` / `isAdminAccessCurrent` a Usuarios y comprobaron `admin → usuario → admin` sin cerrar la sesión ni rehabilitar datos, operaciones, diálogos o ruta anteriores.

## Arranque de 3.7

AUT-017. Iniciar el objetivo en proceso limpio, comprobar las exportaciones, la exclusión de módulos pesados y los límites de instancia. Validar el acceso autorizado, rechazo de lectura directa, revocación y actualización de permisos en los emuladores. [Incidencias y resultados](../auditorias/etapa-3-7-rendimiento-costos.md).

## CAL-012 · Regresión

Revisar /login en 320 × 256 y texto al 200 %, incluida activación por teclado en demo. [Registro común de mediciones y pruebas pendientes](../auditorias/etapa-3-8-accesibilidad-documentacion.md).
