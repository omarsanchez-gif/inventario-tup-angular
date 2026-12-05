# Pruebas de calidad

Para CAL-007 y CAL-008, instalar con `npm ci`, verificar las dos versiones con `npm ls websocket-driver websocket-extensions --all` y probar un intercambio de mensajes con `faye-websocket` en localhost. Ejecutar la auditoría de runtime y las suites de Angular, Functions, emuladores, Chromium y trazabilidad. Para CAL-008, comprobar el arranque en frío antes de cada suite de integración y de navegador.

Para CAL-006, instalar con `npm ci`, comprobar con `npm ls cross-spawn --all` que los consumidores usan la versión corregida y ejecutar la auditoría de runtime, las pruebas unitarias, las de emuladores y las de Playwright. La [matriz de trazabilidad](../matriz-trazabilidad.md) registra los resultados de la revisión.

- DEV-001: ejecutar dos veces la preparación sintética no duplica datos ni rompe reservas; los registros pueden editarse y eliminarse con lógica canónica, un nombre equivalente se rechaza y un proyecto no demo se bloquea. <!-- trace:required -->
- DEV-002: el verificador rechaza manifiesto vacío, entrada obligatoria ausente o duplicada, regla/criterio/prueba inexistente y evidencia ajena; acepta estados manuales o pendientes sin contarlos como aprobados. <!-- trace:required -->
- DEV-003: seed, renombrado mediante repositorios canónicos y segundo seed conservan documento y reserva vigentes, dejan reutilizar el nombre inicial y rechazan proyectos distintos de `demo-inventario-tup`. <!-- trace:required -->

- CAL-009: comprobar con npm ci el workspace, cotejar ambas resoluciones e integridades, verificar el intercambio local con faye-websocket y auditar por separado ambos lockfiles.

La [primera ejecución del PR #9](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/47156151067) falló en la auditoría por GHSA-j7r2-xppq-m353. Con 0.8.2 se verificaron versión, URL e integridad en ambos lockfiles, la instalación reproducible y el intercambio de texto por WebSocket local con cierre 1000. El workspace y el paquete autónomo de Cloud Build registraron cinco moderadas, cero altas y cero críticas en runtime. El [workflow de main](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/47160482916) aprobó con el mismo árbol.

El 5 de diciembre de 2026 la auditoría de runtime de desarrollo bloqueó el PR #42 con websocket-driver 0.8.2. El parche 0.8.3 actualiza versión, URL e integridad en los dos lockfiles. La validación de este incremento compara los dos árboles y conserva el umbral de altas y críticas.

La auditoría de runtime con 0.8.3 devolvió cinco avisos moderados, cero altos y cero críticos tanto en el workspace como en el paquete autónomo de Functions.
