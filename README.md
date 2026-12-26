# Sistema de Inventario TUP

## Preparación de la migración

Desde el 26 de diciembre rigen [ADR-013](specs/decisiones/ADR-013-migracion-incremental.md) y el [procedimiento incremental](specs/migracion/procedimiento-incremental.md). En 4.0 se comprueba la preparación. La publicación continua está suspendida. No reutilice un permiso vencido. Lea el [dictamen](specs/auditorias/etapa-4-0-preparacion.md) antes de solicitar cualquier intervención. El ensayo, la carga, el saneamiento y la apertura requieren autorizaciones distintas.

Sistema institucional de inventario en construcción, desarrollado con Angular 22, Firebase y desarrollo por especificaciones.

## Cómo retomar el proyecto

Consulte primero el [estado vigente](specs/estado-actual.md), [AGENTS](AGENTS.md), [hallazgos](specs/auditorias/seguimiento-hallazgos.md), la [matriz](specs/matriz-trazabilidad.md), la spec, tareas, pruebas y ADR del alcance autorizado. En Codex, abra la raíz del clon, verifique la rama y los cambios locales, indique la etapa permitida y sus límites. Para Angular use la skill versionada. No deduzca permisos de una tarea histórica.

## Antecedentes de publicación

Este resumen describe cortes anteriores en staging. La referencia de cada entrega está en su expediente.

- Login institucional con Google y autorización canónica.
- Shell privado y Dashboard inicial sin KPI simulados.
- Administración inicial de usuarios autorizados.
- Administración de Categorías dentro del grupo Configuraciones.
- Administración de Fabricantes con Nombre y Notas dentro del grupo Configuraciones.
- Administración de Modelos de activos con Categoría, Fabricante e imagen normalizada dentro del grupo Configuraciones.
- Administración de Campus con Código, Nombre, Notas y contadores preparados dentro del grupo Configuraciones.
- Administración de Áreas por Campus y asignación de áreas a usuarios.
- Activos e Histórico con consulta por área, alta, edición, asignación a usuarios y registro de devoluciones. En Activos, «Solo equipos para mantenimiento» identifica las computadoras elegibles.
- Responsivas para nuevas entregas. Las etapas 1 a 9 cubren la emisión del PDF, la confirmación manual de firma y entrega, la consulta personal y por área, las devoluciones, las anulaciones y el historial.
- Cloud Functions, Firestore Rules y Emulator Suite.
- Proyecto `inventario-stg` configurado y publicado; producción no está configurada ni autorizada.
- La migración desde Snipe-IT y la preparación del histórico de responsivas de Google Sheets siguen pendientes.

## Requisitos

- Node.js 22 para reproducir el runtime de Cloud Functions.
- npm 11.
- Java 25 para Firebase Emulator Suite con Firebase CLI 16 del lockfile.

## Inicio local

Instale Git, Node y Java para su plataforma. Compruebe `node -v`, `npm -v` y `java -version` en la misma terminal. En PowerShell use `npm.cmd` y `npx.cmd` si la política bloquea scripts. No hace falta cambiar la política ni iniciar sesión remota. Con acceso autorizado al repositorio ejecute

    git clone https://github.com/omarsanchez-gif/inventario-tup-angular.git
    cd inventario-tup-angular
    git switch desarrollo
    git pull --ff-only
    git status -sb

    npm ci
    npm run functions:build
    npm run firebase:emulators

En otra terminal, cuando Emulator Suite ya responda:

    npm run seed:emulator
    npm start

La aplicación local usa exclusivamente `demo-inventario-tup`. `seed:emulator` compila primero la lógica canónica, rechaza cualquier otro proyecto, comprueba Auth y Firestore Emulator y prepara de forma idempotente la identidad sintética local, su autorización canónica, dos catálogos mínimos y sus reservas de nombre. No reinicializa otras colecciones del emulador. En compilación de desarrollo el botón de acceso usa esa identidad de Auth Emulator; staging conserva Google real.

Si Functions Emulator indica que no encuentra `functions/lib/index.js`, ejecute de nuevo `npm run functions:build` antes de iniciar los emuladores. Si Java no está disponible, confirme `java -version` con Java 25. Los puertos esperados son Auth 9099, Functions 5001, Firestore 8085, Storage 9199, UI 4000 y Angular 4200. Se usa 8085 para evitar la colisión documentada con software local que reserva 8080.

## Validación

Desde la raíz, con los servidores manuales detenidos antes de iniciar las suites que gestionan sus propios emuladores, ejecute

    node --test scripts/ci-mode.test.mjs
    node scripts/check-doc-links.mjs
    npm test
    npm run test:functions
    npm run test:emulators
    npm run traceability:check
    npx playwright install chromium
    npm run test:e2e
    npm run lint
    npm run format:check
    npm run functions:build
    npm run build:staging
    npm run build
    npm audit
    npm audit --omit=dev
    npm audit --workspace functions
    npm audit --workspace functions --omit=dev
    npm --prefix functions --workspaces=false audit
    npm --prefix functions --workspaces=false audit --omit=dev
    git diff --check
    git status -sb

`npm run test:e2e` inicia Angular y Emulator Suite, prepara nuevamente los datos sintéticos y ejecuta Chromium. No usa credenciales, Google real, staging ni producción.

La validación de primitivas visuales se incluye en `npm run lint`. Si falta Chromium, instale el binario de la versión fijada. Ante puertos ocupados, identifique al propietario antes de detener una sesión propia. Ante divergencia entre lock y manifiesto deténgase, conserve el diagnóstico y verifique rama y versiones. Ante un fallo revise el primer error, capturas y trazas locales, confirme destino demo, dependencias y servicios antes de repetir. No aumente esperas, omita controles ni comparta trazas con datos sensibles.

## Ramas, promoción y reversión

1. Parta de desarrollo actualizado y limpio. Con cambios ajenos conserve el trabajo y aísle su rama. Registre base, especificación y prueba reproducible. Separe los commits y compruebe el diff, incluidos workflows y archivos de bloqueo.
2. Con autorización publique un PR a desarrollo. El clasificador del repositorio decide la vía documental o integral. Verifique todos los trabajos en el SHA del PR y el push integrado. Compare `git diff origin/main origin/desarrollo` tras actualizar referencias. Ante cambios ajenos pare la promoción. Repita el control en el PR a main y su push integral. Compruebe contenido idéntico y sincronice solo por avance rápido.
3. Si una integración falla, suspenda la promoción, identifique la primera revisión afectada y conserve evidencia. En una rama desde la rama afectada prepare, previa autorización, una reversión de los commits propios en orden inverso. Para un merge verifique el padre de destino antes de usar `git revert -m 1 <sha>`. Repita pruebas y PR sin reescribir historial. Revertir Git no restaura datos ni cambia una publicación remota. La recuperación independiente requiere su propio procedimiento y autorización.

## Operación sin un staging remoto separado

Use exclusivamente emuladores y datos ficticios para desarrollo y QA. Un build local de staging solo compila. No sirva ese artefacto para pruebas. Desde 3.8, incluida [la revisión de 3.9](specs/auditorias/etapa-3-9-regresion-cierre.md), permanece suspendida cualquier autorización continua de despliegue. La eventual conversión de entorno requiere decisión institucional independiente. [Evidencia y controles de accesibilidad](specs/auditorias/etapa-3-8-accesibilidad-documentacion.md).

## Alias históricos

`staging` apunta exclusivamente a `inventario-stg`; el proyecto predeterminado continúa siendo `demo-inventario-tup`. El procedimiento histórico de despliegue usa `--only` y `--project staging`, se limita al servicio afectado y actualiza evidencia en specs. Producción permanece fuera de alcance.

La configuración web de Firebase es pública y no funciona como secreto. Las restricciones de sitio/API, Rules, callables y autorización canónica constituyen la protección efectiva. Credenciales privadas, tokens de Snipe-IT y cuentas de servicio nunca se guardan en el frontend o repositorio.

## Especificaciones

El [estado actual](specs/estado-actual.md) distingue la publicación en staging de las decisiones futuras. La [fase 2](specs/auditorias/cierre-fase-2.md) cerró oficialmente con reservas. La Coordinación de Sistemas aprobó el [contrato documental de 3.1](specs/migracion/contrato-migracion.md), sus [decisiones](specs/migracion/decisiones-pendientes.md), [equivalencias](specs/migracion/matriz-equivalencias.md) y [criterios de aceptación](specs/migracion/criterios-aceptacion.md). Sistemas formalizó el [cierre administrativo de 3.2](specs/decisiones/ADR-010-cierre-administrativo-3-2.md). La restauración independiente sigue pendiente y es obligatoria antes de la fase 4. Sistemas aceptó el [cierre técnico de 3.3](specs/estado-actual.md) desarrollado en paralelo por [ADR-009](specs/decisiones/ADR-009-secuencia-3-3.md). La entrega quedó integrada sin despliegue. El [plan de fase 3 y los hallazgos](specs/auditorias/seguimiento-hallazgos.md) distinguen el cierre documental de las correcciones pendientes. La limpieza, la conversión a producción y la migración no están autorizadas.

Las tareas Angular cuentan con la skill oficial `angular-developer`, instalada localmente para Codex. Su procedencia, uso y mantenimiento están en la [guía de Angular Skills](specs/herramientas/angular-skills.md).
