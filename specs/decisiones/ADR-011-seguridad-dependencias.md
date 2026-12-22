# ADR-011 · Seguridad de dependencias y herramientas de 3.4

La Coordinación de Sistemas autorizó el 22 de diciembre de 2026 el cambio acotado a Firebase CLI 16 y Java 25 local aislado y en Actions para resolver `tar`. Se mantienen Node 22, npm 11.13.0, Angular 22, todos los controles, los tiempos de espera y los contratos. El alcance excluye despliegues.

## Decisiones sobre ADR-002

- En CLI 15.35.0 a 15.40.0 el rango `tar ^7.5.21` excluye el arreglo necesario de la serie 8. Corregir solo una copia de `tar` o subir a 7.5.24 deja altas. Usar la [versión 16 de la CLI](https://github.com/firebase/firebase-tools/releases/tag/v16.0.0), que admite `tar ^8.1.2` y exige Java 25 para los emuladores. Actualizar también la rama independiente de `node-gyp` a 13.2.0, que admite `tar ^8.0.2`. La actualización de la CLI cambia el emulador de Firestore y el tratamiento de opciones antiguas. Repetir integración, navegador y escala. Cualquier uso remoto exigirá revisión y autorización aparte.
- Sustituir el constructor y la CLI de Angular dentro de 22.3. Es la primera línea 22 que reemplaza el Vite 8.3.5 exacto y `semver` 7.8.5. Conservar el compilador y las bibliotecas del navegador compatibles. Actualizar los consumidores de análisis estático dentro de sus versiones mayores para admitir `minimatch` 11 corregido y `semver` 7.8.6.
- Firestore 9.4.1 admite `@google-cloud/firestore-api ^0.7.0` y elimina la necesidad de imponer esa serie sobre el rango 0.2 de 9.4.0. Retirar la excepción de autenticación de `google-gax@5.0.8` al salir esa cadena. Conservar la resolución acotada de gRPC del cliente. Auditar tanto el workspace como el paquete de distribución independiente.
- Mantener la prohibición de forzar versiones incompatibles de [ADR-002](ADR-002-dependencias-tooling.md). Ante una regresión, detener la integración, aislar la cadena y revertir el conjunto de manifiestos, lockfiles y herramienta de CI en una revisión controlada. Reabrir el riesgo si reaparecen alertas. No liberar el árbol anterior con avisos graves.

Aplican [CAL-011](../calidad/spec.md#cal-011--seguridad-de-dependencias-de-34) y el [expediente de AUD-SEG-001](../auditorias/etapa-3-4-dependencias.md). La decisión no acredita la recuperación de 3.2 ni el cierre de otras reservas.
