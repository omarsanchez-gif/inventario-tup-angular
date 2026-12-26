# 3.9 · Regresión integral y dictamen de fase 3

## 3.9.1 · Corte previo a la intervención

26 de diciembre de 2026. Árbol limpio `4053df2faae9cfe1b7232125132c31b98e39fb97` en desarrollo `c7591699d1d476d2c7e81244d3d128ee4fd34084` y main `4a89969b0d24aee802146854c2c8ef246768a917`. Últimas validaciones correctas [desarrollo](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/51454498995) y [main](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/51454946900). Sin PR abierto. Único workflow activo de validación, sin despliegue. Rama `feature/etapa-3-9-regresion-cierre-auditoria`. Se suspende cualquier permiso continuo de despliegue.

Fuentes revisadas antes de cambiar código: acta y matrices 04/05 de fase 2, [seguimiento](seguimiento-hallazgos.md), ADR 001–012, contrato, decisiones y CA. 12 áreas × 5 controles, diez pendientes, 18 hallazgos originales con siete cierres técnicos y once abiertos (5 P1, 5 P2, 1 P3). [3.8](etapa-3-8-accesibilidad-documentacion.md) acredita 531 casos y 258 criterios obligatorios. El estado «bloqueada» de 3.9 corresponde al corte anterior. No se reabren las decisiones de 3.1 ni la aceptación acotada de 3.3. Tecplayacar 0.2.0 como referencia aplicable, sin declarar adopción completa.

Se conserva como antes la salida final E/C de 3.7. `git diff d9d39c6 c759169 -- functions/src scripts/scale-3-7.mjs scripts/validate-scale-3-3.mjs package-lock.json functions/package-lock.json` vacío. Mismo protocolo y universo, tiempos de días distintos. Exigir igualdad de resultados, separar primera consulta y repeticiones y registrar regresiones incluso si mejora el agregado. Diagnóstico de partida: filtro literal de estados incompleto en inventory-search, lectura de campus repetida, coste proporcional al alcance en frío y aviso de 5,95 kB sobre 4 kB del shell.

Solo máquina local y demo-inventario-tup. Sin acceso a origen o destino, envío real, simulación de migración, cambios de infraestructura, copias ni ejecución de fases 4 o 5.

## Bitácora del incremento

- Se fijó el corte con revisión de matrices y CI antes de cambiar código. Instalación limpia reproducible con npm 11.13.0, Node 22 y Java 25 local. Se verificaron los dos locks sin cambio. El entorno de pruebas es independiente de los servicios institucionales.
- CAL-013, búsqueda. Una lista literal incompleta podía omitir estados de responsiva al filtrar por «firmada», «anulada» o «firmar». Se consultan términos faltantes frente a la familia completa y se verifica la custodia y el área de entrega solo cuando una etiqueta podría completar la coincidencia. La presentación sigue autorizando las filas, incluso si el texto base coincidió. Se conserva el contrato de sesión, TTL, revisión y límite de dependencias de ADR-012.
- CAL-013, lecturas. Una decodificación por proyección, referencias cortas en grupos de 200 con cuatro grupos concurrentes como máximo, antes 100 por ocho. Se reutiliza la proyección de Campus observada en la misma transacción, sin devolver opciones adicionales si no se pidieron. Se sigue leyendo el modelo de página con la información necesaria para la clave de imagen.
- CAL-013, layout. ModuleNavigation mantiene las opciones reactivas, expansión, ruta activa y enlaces. El shell conserva autorización tardía, foco, salida, navegación adaptable y cierre mediante el evento de selección. Se unificaron estilos repetidos. Sin mover reglas del menú a estilos globales ni tocar presupuestos.
- Se reutiliza el analizador de 3.7 y se habilita la comparación de costos con `--3-9` para evitar atribuir por segunda vez el ahorro de combinar áreas con la primera página. El modo anterior sigue disponible.

## 3.9.2 · Protocolo y seguridad

En la laptop de desarrollo sobre Windows, Node 22.23.5, npm 11.13.0, Firebase CLI 16 del lock y JDK 25 aislado. Uso de `npm ci --prefer-offline --no-audit` seguido por auditorías explícitas completas y de ejecución, sin tolerar altas ni críticas. Raíz, workspace Functions y paquete Functions con su lock independiente. Los comandos de integración usan Auth, Firestore, Storage y Functions locales con las variables de Emulator Suite, sin paralelismo entre los nueve archivos. El emisor institucional se deshabilita en el emulador y fuera del ID operativo. Los escenarios de avisos emplean simulación.

| Árbol de dependencias              | Completo            | Sin desarrollo |
| ---------------------------------- | ------------------- | -------------- |
| Raíz                               | 7 moderadas, 1 baja | 0              |
| Functions en el workspace          | 0                   | 0              |
| Functions con lock de distribución | 0                   | 0              |

Mismo conjunto que 3.8. Siete paquetes con avisos moderados en archiver, archiver-utils, exegesis, firebase-tools, glob, minimatch y zip-stream. Hono conserva una baja. El conteo de paquetes afectados no equivale a ocho causas independientes. Se mantienen ADR-002 y ADR-011, sin forzar versiones mayores ni intervenir los locks por alertas preexistentes fuera de ejecución. Vigilar herramientas por separado. La CLI avisa sobre la versión de firebase-functions y el runtime Java de reglas sobre API obsoleta. No constituyen evidencia de vulnerabilidades de ejecución ni autorización de migración de herramientas.

### Artefactos

Compilaciones locales de Functions y Angular, producción 433,79 kB iniciales y staging 433,82 kB. Se eliminó el aviso del shell antes de 5,95 kB con el presupuesto intacto (4 kB aviso, 8 kB error). Como contraste independiente, Sass y esbuild en modo minificado arrojan 3.896 bytes de shell y 1.695 de navegación. No es la medición de transferencia del navegador.

Se aplicó el procedimiento de [3.8](etapa-3-8-accesibilidad-documentacion.md), incluyendo compilación con estadísticas y `node scripts/inventario-atribuciones.mjs --check`. El [inventario por ruta](atribuciones-3-8.csv) se regenera en su ruta canónica, con quince referencias de artefactos Angular actualizadas. [Versión histórica](https://github.com/omarsanchez-gif/inventario-tup-angular/blob/4a89969b0d24aee802146854c2c8ef246768a917/specs/auditorias/atribuciones-3-8.csv). Total 1.564 rutas, 15 avisos Angular y 82 de Functions sin cambios de texto. Integridad del inventario SHA-256 `a70c8f6c4f65b0f55f7f67c925a3be39195b9ce110ead37d90be54746a462ca5`. No se acreditan derechos de recursos institucionales ni excepciones de plataforma con esa lista.

## 3.9.3 · Integridad, permisos y capacidad

- Se conserva el alcance de Sistemas mediante administración y permisos canónicos existentes. La concesión de facultades integrales, emisión y programación es responsabilidad de Sistemas. El servidor valida permisos y área, no una adscripción laboral por nombre. Antes de operar, Sistemas debe certificar qué cuentas poseen esas capacidades. Los demás perfiles conservan permisos y áreas propios. La cifra de una consulta se restringe a su alcance. Ninguna ruta adicional devuelve totales institucionales.
- Fronteras demo con inactivos, claves completas y rechazo de alta al alcanzar máximo. Usuarios, Áreas, Categorías y Fabricantes devolvieron 499/499 y 500/500 y rechazaron 501. Campus devolvió 99/99 y 100/100 y rechazó 101. Comprobados los consumidores de Campus en Áreas y de Categorías y Fabricantes en Modelos. [Justificación de los topes](../migracion/limites-catalogos.md).
- Modelos a 499, 500, 501, 736 y 5.000. Primera página, repetición y siguiente pidieron once por vez para diez visibles. Con 736, las dos primeras mediciones fueron 78,5 y 76,5 ms. Búsqueda progresiva hasta el último de 5.000 en 100 pasos, máximo 51. Datos y referencias sintéticas. Ningún aumento de límite sustituye la acreditación de saldos.
- Por escala se comprobaron contadores y total, consultas acotadas, cursor, permisos denegados, retirada de área y acceso personal separado. Cuatro operaciones de movimiento con tres asientos de historial y versión final cinco. Se evalúa la integridad de las muestras generadas, sin pronunciamiento sobre duplicados, huérfanos o referencias no normalizadas de otras bases.

## 3.9.4 · Matriz de regresión funcional

| Recorrido                     | Evidencia reproducible                                                                       | Invariante que se exige                                                                                                                                                                                                 |
| ----------------------------- | -------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Activos, Histórico y búsqueda | users-emulator, inventory.spec, CAL-013 y escala                                             | Placa y reserva únicas. Filtro mixto por estado y placa, consulta en caliente tras cambio documental, traslado y retirada de permisos sin filtración de etiquetas.                                                      |
| Catálogos y usuarios          | Repositorios de los cinco grupos de referencias, directorio, guardias y contrato de permisos | Sin alta duplicada, bajas que dejen referencias vivas ni privilegios por sesión anterior. Áreas y Campus mantienen coherencia.                                                                                          |
| Fotografías                   | Suites de imágenes, Storage y resolución de fotos, recorrido E2E de Modelos                  | Modelo, individual y marcador por prioridad. Conservar nativo, derivado y miniatura por versión. Compensar fallos de carga o retirada y proteger el ganador concurrente.                                                |
| Custodia y traslados          | Casos ACT, historial sintético y pruebas de evidencia histórica                              | Persona y lugar físico independientes de adscripción. Reintento idempotente y transferencia transaccional. Vigencia determinada por evidencia, sin inventar fechas ni provocar operaciones de alta durante una lectura. |
| Responsivas                   | Casos RESP con emuladores, PDF y Playwright                                                  | Serie, emisión, confirmación, sustitución, anulación, devolución e historial. Área de entrega y consulta personal propia. Correo simulado.                                                                              |
| Mantenimiento                 | Casos MAN y [mapa de 3.8](etapa-3-8-accesibilidad-documentacion.md)                          | Agenda, cupos, invitación, cierre, cancelación y avances. Autorización en área actual para programadas y de realización para cierres. Historial y vistas personales.                                                    |

La comprobación de efectos históricos se limita al modelo y las pruebas aisladas de 3.3 y esta regresión. Se prohíbe canalizar una futura recepción por los comandos de asignación operativa. La ausencia de escrituras inducidas en una recepción aún no ejecutada queda pendiente.

## 3.9.5 · Rendimiento, accesibilidad y coste

### Escala e integridad

[CSV con las 230 parejas](mediciones-3-9.csv). Por tamaño, cinco áreas equilibradas E o primera área con 80 % C. Misma mezcla de 60 % disponibles, 30 % asignados y 10 % archivados. Cada combinación comenzó en una instancia vacía de Firestore demo. Los signos † identifican exploración, sin compromiso de capacidad. Antes = salida final de 3.7 y después = código de f0c522f. Documentos recibidos y llamadas del SDK sumados, latencias de respuesta local por rango más próximo, memoria RSS máxima del proceso Node de prueba, incluida preparación. No se mide arranque de contenedor ni memoria exclusiva de una Function.

| Caso            | N   | Documentos      | Llamadas SDK | p50 ms        | p95 ms          | Máx. Node MiB |
| --------------- | --- | --------------- | ------------ | ------------- | --------------- | ------------- |
| 736 / 7.000     | 46  | 25434 → 25412   | 362 → 322    | 199.9 → 151.4 | 2115.1 → 1354   | 163.8 → 162.9 |
| 1.500 / 10.000  | 46  | 36198 → 36176   | 382 → 332    | 225.8 → 222.9 | 2247.7 → 2368   | 189.3 → 163.4 |
| 2.000 / 15.000  | 46  | 52669 → 52644   | 398 → 340    | 246.2 → 259.4 | 3734.7 → 4233.2 | 188.1 → 186.1 |
| 3.000 / 20.000† | 46  | 71042 → 71018   | 436 → 362    | 261.2 → 208.5 | 4057.9 → 2540.6 | 195.1 → 219.2 |
| 5.000 / 30.000† | 46  | 107762 → 107737 | 512 → 400    | 359.1 → 286.3 | 6773.5 → 2664.3 | 291 → 313.2   |
| Conjunto        | 230 | 293105 → 292987 | 2090 → 1756  | 261.2 → 211   | 3678.2 → 2464   | 291 → 313.2   |

La marca † distingue exploración. Coinciden las 230 firmas de IDs ordenados y total, los recuentos por distribución, pasos de selectores, fotos y movimientos comprobados por el analizador. Se exige además acceso ajeno vacío y repetición acotada. La búsqueda del estado documental corregida tiene su prueba propia, fuera de las firmas históricas. No se usó un flujo de migración.

- Variación conjunta: 334 llamadas menos (15,98 %), solo 118 documentos menos (0,04 %). Mediana −19,22 % y p95 −33,01 %. El pico de memoria del proceso aumenta 7,63 %. En las tres escalas principales el máximo baja o se mantiene por debajo del anterior. En las exploratorias aumenta. No usar esas dos como garantía de admisión.
- La búsqueda inicial de área pasó de 304 a 184 llamadas en diez muestras. La mediana baja de 2.247,7 a 1.932,6 ms. La repetición exacta, de 59,8 a 48,9 ms. La primera global conserva casi todo el consumo de documentos porque debe volver a autorizar y proyectar el conjunto. No se comparte con el primer operador.
- El p95 de la mezcla sube un 5,35 % con 10.000 activos y un 13,35 % con 15.000. En 3C la consulta inicial de área pasó de 3.734,7 a 4.415,3 ms y la administrativa de 3.946 a 5.181,4. En 4E también empeora la inicial administrativa. Los tiempos de selectores, ajenos al cambio de lotes de búsqueda, también oscilan mucho, especialmente en 4C y 5. No atribuir causalidad al código ni extrapolar el ahorro de tiempo. Una corrida por combinación y corte, sin selección del mejor intento. Con diez observaciones, p95 por operación es el máximo.
- Mantener las ventanas actuales y la revisión de permiso por solicitud. Una mejora mayor del primer barrido requiere estudiar un índice de texto o una proyección materializada con coste de escritura, invalidación y cobertura. Antes de decidir, fijar presupuesto por ruta y repetir con distribución acordada, sesiones independientes y recursos homogéneos. No se introduce ese cambio de arquitectura.

### Búsquedas y recorrido completo del selector en ms

| Modelos / activos | Bajo        | Habitual      | Intensivo       |
| ----------------- | ----------- | ------------- | --------------- |
| 736 / 7.000       | 0.00 → 0.00 | 6.33 → 6.33   | 149.99 → 149.93 |
| 1.500 / 10.000    | 0.00 → 0.00 | 11.53 → 11.52 | 218.37 → 218.30 |
| 2.000 / 15.000    | 0.00 → 0.00 | 18.80 → 18.79 | 315.26 → 315.18 |
| 3.000 / 20.000*   | 0.76 → 0.76 | 27.90 → 27.89 | 426.16 → 426.09 |
| 5.000 / 30.000*   | 2.40 → 2.40 | 46.21 → 46.21 | 648.00 → 647.92 |

La repetición con acento cambia a FÁRO. La exacta vuelve a la búsqueda inicial. Los tiempos de selectores incluyen recorrer los modelos para alta y edición hasta el extremo, no una pulsación. La referencia del catálogo se lee por identificador si queda fuera de la página.

### Desglose por operación

| Caso           | N   | Documentos      | Llamadas SDK | p50 ms          | p95 ms          |
| -------------- | --- | --------------- | ------------ | --------------- | --------------- |
| activoFirst    | 10  | 670 → 670       | 110 → 110    | 2016.3 → 1385.4 | 4776.2 → 2930.2 |
| activoLast     | 10  | 648 → 648       | 80 → 80      | 1462.6 → 1004   | 3161.8 → 2130.3 |
| activoMid      | 10  | 670 → 670       | 80 → 80      | 1520.3 → 1016.7 | 3359.3 → 2312.3 |
| admin          | 10  | 170218 → 170200 | 354 → 234    | 3946 → 3028.2   | 9104.7 → 6139.4 |
| adminAgain     | 10  | 446 → 428       | 80 → 70      | 173.6 → 151.4   | 299.7 → 245.8   |
| cold           | 10  | 96169 → 96159   | 304 → 184    | 2247.7 → 1932.6 | 6773.5 → 4415.3 |
| concurrent1    | 10  | 550 → 540       | 70 → 60      | 194.4 → 144.6   | 375.7 → 291.3   |
| concurrent2    | 10  | 550 → 540       | 70 → 60      | 188.3 → 138.2   | 359.1 → 286.3   |
| foreign        | 10  | 40 → 40         | 40 → 40      | 87.6 → 78.9     | 182.9 → 156.6   |
| historicoFirst | 10  | 580 → 580       | 60 → 60      | 1314.4 → 966.6  | 3027.9 → 2464   |
| historicoLast  | 10  | 570 → 570       | 60 → 60      | 1306.9 → 919.6  | 2960.2 → 2179.2 |
| historicoMid   | 10  | 580 → 580       | 60 → 60      | 1280.8 → 975.1  | 2927.9 → 2421.1 |
| history        | 10  | 19586 → 19574   | 152 → 128    | 931 → 684       | 1964.2 → 1397.8 |
| location       | 10  | 550 → 540       | 70 → 60      | 132 → 115.8     | 201.4 → 177.1   |
| model          | 10  | 110 → 100       | 70 → 60      | 135.1 → 94      | 225.9 → 194.6   |
| negative       | 10  | 90 → 90         | 40 → 40      | 149.5 → 123.4   | 279.8 → 208.5   |
| noareas        | 10  | 10 → 10         | 10 → 10      | 31.1 → 23.2     | 48.2 → 51.6     |
| plate          | 10  | 70 → 60         | 70 → 60      | 108.8 → 79.9    | 226.1 → 187.9   |
| prefix         | 10  | 50 → 50         | 100 → 100    | 553.7 → 569.2   | 1321.8 → 804.6  |
| repeat         | 10  | 194 → 194       | 30 → 30      | 59.8 → 48.9     | 65.5 → 66       |
| revokedScope   | 10  | 10 → 10         | 10 → 10      | 20.2 → 18.1     | 31.9 → 32.9     |
| scoped         | 10  | 540 → 540       | 100 → 100    | 470.5 → 344.6   | 932.7 → 595.4   |
| warm           | 10  | 204 → 194       | 70 → 60      | 137.4 → 105     | 257.7 → 164.6   |

El detalle del [instrumento](../../scripts/scale-3-7.mjs) identifica primer acceso, consultas simultáneas, global, histórico, revocación, accesos denegados y páginas. No confundir operaciones del SDK, lecturas facturables, agregados ni respuestas vacías.

### Proyección mensual en MXN

| Caso | Área inicial    | Acento        | Repetición  | Global inicial  | Global repetida | Selectores        |
| ---- | --------------- | ------------- | ----------- | --------------- | --------------- | ----------------- |
| 1E   | 1038.8 → 1001   | 123.7 → 95.3  | 59.8 → 56.8 | 2307 → 2172.3   | 145 → 151.4     | 8044.7 → 7885.9   |
| 1C   | 2115.1 → 1932.6 | 120.2 → 144.1 | 64.3 → 66   | 2177.5 → 1354   | 157.9 → 91.9    | 7892.2 → 7814.6   |
| 2E   | 1359.9 → 1325.4 | 109.5 → 105.7 | 53.7 → 45.1 | 2862.2 → 2701.2 | 168.6 → 168.1   | 13917.4 → 13267.9 |
| 2C   | 2247.7 → 2368   | 181.6 → 144   | 64.7 → 48.9 | 3135.7 → 3083.2 | 142.4 → 149.3   | 14019.3 → 13063.7 |
| 3E   | 1914.3 → 1956.1 | 87.3 → 102.2  | 56.4 → 65   | 4211.8 → 4233.2 | 199.3 → 188.3   | 18337.4 → 17901.3 |
| 3C   | 3734.7 → 4415.3 | 158.1 → 158.5 | 45 → 42.3   | 3946 → 5181.4   | 173.6 → 210.8   | 18630.4 → 17746.8 |
| 4E   | 2329 → 2540.6   | 137.4 → 105   | 62.1 → 49.9 | 5324.1 → 6139.4 | 216.5 → 245.8   | 29236.9 → 32774.2 |
| 4C   | 4057.9 → 1876.4 | 203.5 → 90    | 61.5 → 48.1 | 5022.9 → 2134.9 | 235.7 → 96.9    | 29420.8 → 21704.1 |
| 5E   | 3678.2 → 1296.2 | 153 → 68.3    | 48.5 → 44.3 | 9104.7 → 3028.2 | 299.7 → 128.9   | 55533.1 → 35201.4 |
| 5C   | 6773.5 → 2664.3 | 257.7 → 164.6 | 65.5 → 59   | 9016.9 → 4266   | 290.2 → 193.7   | 57052.6 → 35551.7 |

Se conservan [hipótesis de 3.7](etapa-3-7-rendimiento-costos.md), 22 días, 19,964 MXN/USD ilustrativos, región y franquicias supuestas, sin impuestos. Bajo, habitual e intensivo suponen 4, 12 y 35 usuarios activos diarios con 2, 6 y 16 búsquedas cada uno. Los 15 resultados de referencia coinciden con el corte final del modelo previo. En ambos lados se contabiliza la apertura ya unificada. [Estimador](../../scripts/project-cost-3-7.mjs) y fuentes de contraste de [Firestore](https://firebase.google.com/docs/firestore/pricing), [Firebase](https://firebase.google.com/pricing), [cómputo](https://cloud.google.com/run/pricing), [Storage](https://cloud.google.com/storage/pricing), [red](https://cloud.google.com/vpc/network-pricing) y [artefactos](https://cloud.google.com/artifact-registry/pricing). Se mantiene la base de precios histórica para comparar, sin consultar facturación ni aplicar una cotización nueva.

Con 7.000 activos y uso habitual, unas 98.022 lecturas diarias estimadas superan las 50.000 incluidas del supuesto. El coste estimado procede de lecturas. En el extremo intensivo de 30.000 también pesan objetos almacenados. Los mínimos de instancia se conservan en cero. Meta de incremento mensual de $0 MXN, sin garantía. El consumo previo de cuotas, originales y versiones, retención, egreso, registros, impuestos, recuperación y concurrencia reales pueden cambiar estos importes. La escasa reducción de documentos explica la diferencia de centavos.

### Reproducción

Desde la revisión base y desde la corregida, compilar Functions. Por cada caso 1E, 1C, 2E, 2C, 3E, 3C, 4E, 4C, 5E y 5C, ejecutar por separado `firebase emulators:exec --only firestore --project demo-inventario-tup "node scripts/validate-scale-3-3.mjs 1E"` sustituyendo solo el caso. Guardar los archivos before-CASO.log y final-CASO.log en un directorio externo. Cada proceso debe terminar correctamente. Aplicar `node scripts/analyze-scale-3-7.mjs DIRECTORIO`, contrastar con el CSV publicado y ejecutar `node scripts/project-cost-3-7.mjs --3-9` para la proyección de esta revisión. Validar aparte validate-catalog-bounds-3-7.mjs bajo el mismo emulador vacío. Los resultados de tiempos, memoria y costos varían por corrida.
