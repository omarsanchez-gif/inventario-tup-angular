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

Se aplicó el procedimiento de [3.8](etapa-3-8-accesibilidad-documentacion.md), incluyendo compilación con estadísticas y `node scripts/inventario-atribuciones.mjs --check`. El [inventario por ruta](atribuciones-3-8.csv) se regenera en su ruta canónica, con quince referencias de artefactos Angular actualizadas. [Versión histórica](https://github.com/omarsanchez-gif/inventario-tup-angular/blob/4a89969b0d24aee802146854c2c8ef246768a917/specs/auditorias/atribuciones-3-8.csv). Total 1.564 rutas, 15 avisos Angular y 82 de Functions sin cambios de texto. Integridad del inventario SHA-256 `df7fb82f4aa4d1642b925fa96e624134ee96165c2aa38575a980d2c83904d2da`. No se acreditan derechos de recursos institucionales ni excepciones de plataforma con esa lista.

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

| Modelos / activos | Bajo        | Habitual      | Intensivo       |
| ----------------- | ----------- | ------------- | --------------- |
| 736 / 7.000       | 0.00 → 0.00 | 6.33 → 6.33   | 149.99 → 149.93 |
| 1.500 / 10.000    | 0.00 → 0.00 | 11.53 → 11.52 | 218.37 → 218.30 |
| 2.000 / 15.000    | 0.00 → 0.00 | 18.80 → 18.79 | 315.26 → 315.18 |
| 3.000 / 20.000†   | 0.76 → 0.76 | 27.90 → 27.89 | 426.16 → 426.09 |
| 5.000 / 30.000†   | 2.40 → 2.40 | 46.21 → 46.21 | 648.00 → 647.92 |

Se conservan [hipótesis de 3.7](etapa-3-7-rendimiento-costos.md), 22 días, 19,964 MXN/USD ilustrativos, región y franquicias supuestas, sin impuestos. Bajo, habitual e intensivo suponen 4, 12 y 35 usuarios activos diarios con 2, 6 y 16 búsquedas cada uno. Los 15 resultados de referencia coinciden con el corte final del modelo previo. En ambos lados se contabiliza la apertura ya unificada. [Estimador](../../scripts/project-cost-3-7.mjs) y fuentes de contraste de [Firestore](https://firebase.google.com/docs/firestore/pricing), [Firebase](https://firebase.google.com/pricing), [cómputo](https://cloud.google.com/run/pricing), [Storage](https://cloud.google.com/storage/pricing), [red](https://cloud.google.com/vpc/network-pricing) y [artefactos](https://cloud.google.com/artifact-registry/pricing). Se mantiene la base de precios histórica para comparar, sin consultar facturación ni aplicar una cotización nueva.

Con 7.000 activos y uso habitual, unas 98.022 lecturas diarias estimadas superan las 50.000 incluidas del supuesto. El coste estimado procede de lecturas. En el extremo intensivo de 30.000 también pesan objetos almacenados. Los mínimos de instancia se conservan en cero. Meta de incremento mensual de $0 MXN, sin garantía. El consumo previo de cuotas, originales y versiones, retención, egreso, registros, impuestos, recuperación y concurrencia reales pueden cambiar estos importes. La escasa reducción de documentos explica la diferencia de centavos.

### Reproducción

Desde la revisión base y desde la corregida, compilar Functions. Por cada caso 1E, 1C, 2E, 2C, 3E, 3C, 4E, 4C, 5E y 5C, ejecutar por separado `firebase emulators:exec --only firestore --project demo-inventario-tup "node scripts/validate-scale-3-3.mjs 1E"` sustituyendo solo el caso. Guardar los archivos before-CASO.log y final-CASO.log en un directorio externo. Cada proceso debe terminar correctamente. Aplicar `node scripts/analyze-scale-3-7.mjs DIRECTORIO`, contrastar con el CSV publicado y ejecutar `node scripts/project-cost-3-7.mjs --3-9` para la proyección de esta revisión. Validar aparte validate-catalog-bounds-3-7.mjs bajo el mismo emulador vacío. Los resultados de tiempos, memoria y costos varían por corrida.

### Interrupción material de accesibilidad y resolución

La primera pasada de 45 recorridos de Chromium (220,25 s) y la matriz de 171 vistas dieron resultado favorable. Una comprobación adicional al abrir el menú con Enter y movimiento reducido dejó el foco en body. Se conservó el fallo inicial. Una sonda instrumentada en la laptop reprodujo la pérdida con Enter y espacio. La barra estaba visible, pero el enlace seguía con visibility hidden en el instante de focus. Con movimiento normal sí recibía el foco. El origen era la duración global de 0,01 ms para propiedades que habitualmente no animaban. Se desactivó la propiedad de transición para esa preferencia. No se añadieron demoras. Se incorporó el caso a Playwright y se conservó el recorrido anterior sin movimiento reducido.

En la captura de Categorías se detectó la frase obsoleta que anunciaba una integración futura. El formulario ahora explica que activar «Requiere responsiva» genera una pendiente en nuevas entregas a personas, sin efecto retroactivo. CAT-018 comprueba el vínculo descriptivo y el texto. No cambia la decisión de custodia en servidor.

Con la corrección, cuatro aperturas y cuatro retornos de foco correctos (Enter y espacio, con y sin movimiento reducido). En Activos a 320 × 640 se interceptó únicamente la consulta sintética de un término ausente en Chromium. Se verificó el estado de carga, una respuesta 503 deliberada, alerta, reintento por teclado, estado vacío y ausencia de desbordamiento horizontal. Prueba local adicional sin tocar la aplicación para introducir el fallo.

Matriz final con Chromium 158.0.8127.18 y axe-core 4.14.1 externo. 18 rutas y un diálogo por nueve configuraciones. Anchos de 320, 375, 768, 1024, 1366, 1440 y 1920, texto al 200 % y reflujo de 320 × 256. Cero infracciones automáticas o recortes según el script y 11 verificaciones incompletas de contraste, nueve de acceso y dos de diálogo, igual que en 3.8. Capturas sintéticas revisadas de escritorio, menú móvil, diálogo y estados de Activos. No se acredita lector humano ni todos los perfiles y contenidos.

Reproducir con los servidores demo y Angular en loopback, semilla de emulador con modelo y el [programa de accesibilidad](../../scripts/check-accessibility-3-8.mjs) con ruta local a axe.min.js, directorio de salida y modo final. Mantener fuera del repositorio las capturas y los registros de ejecución.

La primera suite ampliada falló en RESP-001. La interfaz ya decía «cada nueva entrega» y la aserción anterior exigía el fragmento «nuevas entregas». Se conservó el mensaje correcto y se sustituyó la coincidencia parcial por la descripción accesible completa, incluida la ausencia de retroactividad. Se mantiene el límite de espera anterior y se repite la suite tras la corrección. No es un reintento para aceptar un fallo aleatorio.

### Resultado de la regresión local

Se verificaron los cambios de 6f737c8, f0c522f y 2fc9b66. El asiento e381108 agrega las tablas, las mediciones y el inventario de atribuciones. Sobre b1fa0c3 y 177ac2e se volvieron a verificar las suites de interfaz, las compilaciones, las atribuciones y el lint. La ejecución final de navegador tomó 207,01 s. No hubo cambios de servidor después de la matriz de crecimiento ni de los nueve grupos de integración. Al apagar la suite se detuvo el proceso de Firestore demo que había quedado huérfano, previa verificación de PID, padre, hora y proyecto. Sin servicios de prueba en escucha. Los controles de documentación se repiten tras completar el expediente.

| Grupo                   | Base | Revisión | Evidencia                                                                                                     |
| ----------------------- | ---: | -------: | ------------------------------------------------------------------------------------------------------------- |
| Clasificación           |    8 |        8 | node --test scripts/ci-mode.test.mjs                                                                          |
| Trazabilidad y permisos |    8 |        8 | 449 criterios inventariados, 258 obligatorios trazados y verificados                                          |
| Angular                 |  240 |      241 | 35 archivos, nuevo CAL-013 de ruta activa y expansión de grupo. CAT-018 amplía su aserción de ayuda           |
| Functions unitarias     |  112 |      112 | 21 archivos. Las 119 integraciones se excluyen de esta ejecución y se cuentan aparte                          |
| Integración             |  118 |      119 | Nueve archivos secuenciales en demo, 385,82 s. Nuevo CAL-013 de etiquetas, área de entrega y permiso revocado |
| Chromium                |   45 |       46 | Playwright con un trabajador y cero reintentos, CAL-013 añade movimiento reducido                             |
| Total de pruebas únicas |  531 |      534 | Ningún caso original retirado ni plazo ampliado                                                               |

Lint Angular, Functions y guardia visual aprobados. Ambos lockfiles y workflow sin cambios. Se normalizaron a LF los finales del CSV generados por PowerShell antes de incorporarlo. Vuelta a comprobar con git diff --check. Se verificó igualdad de las 230 filas de referencia con las columnas finales de mediciones-3-7.csv. Escala, fronteras y accesibilidad son evidencia complementaria, excluida del total.

## 3.9.6 · Preparación para migrar

[Contrato](../migracion/contrato-migracion.md), [criterios](../migracion/criterios-aceptacion.md) y [decisiones](../migracion/decisiones-pendientes.md). Se evalúa la acreditación de cada CA completo para el futuro proceso, no solo el camino de software. «Parcial» identifica evidencia de diseño o laboratorio con una obligación pendiente. Los dos CA señalados como bloqueantes tienen una exigencia expresa previa al ensayo. Los controles de apertura y conversión se exigen en su propio hito.

| ID    | Situación  | Prueba disponible y brecha                                                                                                                                                        |
| ----- | ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| CA-01 | Parcial    | 3.1, reglas y excepciones definidas. Falta diccionario de corte trazado por clave y aprobación de las disposiciones restantes.                                                    |
| CA-02 | Pendiente  | Identidad estable y una sola resolución por fila especificadas. Verificar origen, colisiones y vínculos solo con permiso.                                                         |
| CA-03 | Parcial    | Unicidad y contador transaccional locales, incluida otra vista. Falta última emisión conciliada y excepciones, nunca inferirla por máximo aislado.                                |
| CA-04 | Parcial    | Independencia de estado, asignación, área y archivo en pruebas. Cotejar equivalencias, nulos y ceros al recibir.                                                                  |
| CA-05 | Parcial    | Seis fronteras locales y Modelos con cursor. Saldos, holgura DEC-MIG-018 y calidad de las claves de origen pendientes.                                                            |
| CA-06 | Parcial    | 3.3 conserva vigencia sin inventar fechas. Cotejar devolución acreditada sin fecha y visibilidad personal del corte.                                                              |
| CA-07 | Parcial    | Ruta histórica separada de comandos ordinarios. Falta verificar reintentos, consumidores y ausencia de efectos de una recepción autorizada.                                       |
| CA-08 | Parcial    | Cobertura actual e histórica, separación personal y revocación en laboratorio. Verificar matriz de perfiles institucionales.                                                      |
| CA-09 | Parcial    | Propiedad y generaciones de imágenes, compensación y acceso local. Falta manifiesto real por objeto.                                                                              |
| CA-10 | Pendiente  | Idempotencia de comandos probada. No hay demostración de repetición por lote ni conciliación con ediciones humanas.                                                               |
| CA-11 | Pendiente  | Requiere balance bidireccional por fila e identidad del ensayo autorizado.                                                                                                        |
| CA-12 | Bloqueante | Sin RPO/RTO aprobados ni restauración independiente demostrada, ADR-010.                                                                                                          |
| CA-13 | Pendiente  | Autoridad, ventana, acta de aceptación o retorno del corte definitivo.                                                                                                            |
| CA-14 | Parcial    | Movimientos por persona y ubicación, devolución y vigencia sintéticas. Verificar todos los hechos y separar referencias sin acceso.                                               |
| CA-15 | Parcial    | Adscripción y destino independientes en pruebas. Sistemas debe resolver equivalencias y homónimos.                                                                                |
| CA-16 | Parcial    | Modelo válido antes de individual y marcador, conservación de originales locales. Cotejar acervo y excepciones.                                                                   |
| CA-17 | Parcial    | Importe desconocido y cero se distinguen en emisión. Conciliar moneda, precisión y centavos sin conversiones por bien.                                                            |
| CA-18 | Pendiente  | Sin saneamiento. Requiere autorización distinta, respaldo, manifiesto y protección de UID y datos preexistentes.                                                                  |
| CA-19 | Bloqueante | Ventanas y cursores probados por volumen. Falta aceptar crecimiento, presupuestos de lectura y latencia y evidencia de identificación del corte cuando haya recepción autorizada. |
| CA-20 | Parcial    | Ocho transiciones y expedientes cubiertos por 3.3, 3.5 y regresión. Verificar movimientos y discrepancias heredadas.                                                              |
| CA-21 | Parcial    | Perfil canónico e intersección de áreas en los recorridos actuales. Total institucional reservado a administración. Verificar asignaciones efectivas antes de operar.             |
| CA-22 | Pendiente  | Nueve clases especificadas. Resolver y acreditar la decisión de cada excepción de la recepción.                                                                                   |
| CA-23 | Pendiente  | Despliegue suspendido en esta intervención, CI sin publicación. Acreditar retiro definitivo de permisos y rutas en la transición.                                                 |
| CA-24 | Pendiente  | Exige matriz vigente de servicios, controles, dominios, perfiles, avisos y observabilidad del futuro entorno.                                                                     |
| CA-25 | Pendiente  | Política de separación futura y evidencia de imposibilidad de escribir tras la conversión. No se ejecutó transición.                                                              |

### Condiciones previas al ensayo

1. Revisar este dictamen y los riesgos de 3.9 en Sistemas. Concretar DEC-MIG-002, 006, 008, 009, 011 y 016 sobre entradas sin uso, placas disputadas, etiquetas excluidas, identidades, destinos sin correspondencia y descripción faltante. Precisar margen por catálogo en 018, autoridad y ventana en 021 y tolerancias por servicio en 022. Conservar prueba y protección de cualquier copia antes de obtenerla.
2. Acreditar CA-12 de manera independiente. El cierre administrativo de 3.2 y aplazar el módulo de respaldo a 2.0 no dispensan este requisito.
3. Aceptar la parte previa de CA-19, incluidos crecimiento requerido, ventanas, cursor ante cambios, presupuesto y latencia. Verificar el saldo sobre agregados autorizados cuando estén disponibles. El cotejo de cada ID real requiere acceso separado, no es un resultado de estas pruebas.
4. Demostrar aislamiento de la futura ejecución, sin cuentas ni credenciales con escritura al destino, con separación de proyectos, denegación verificable de salida operativa y transporte de correo exclusivamente simulado. Revisar procesos diferidos, registros depurados y control de acceso, retención y retirada de soportes. Controles locales de demo y simulación de avisos no prueban ese entorno.
5. Obtener permiso específico para la extracción de origen y otro para fase 4 sin escritura en destino. Ninguno se deduce del otro. MIG-5 se acredita durante el ensayo autorizado, no por anticipado. Mantener CA-18 y CA-23 a CA-25 en sus hitos posteriores, sin sanear ni convertir para hacer el ensayo.

### Alternativa de recuperación de coste mínimo, sin ejecutar

Propuesta para Sistemas y el responsable independiente de restauración. Reutilizar capacidad institucional cifrada ya disponible y una segunda ubicación independiente bajo control distinto. Inventariar primero volumen, disponibilidad de herramientas, licencias, cuotas de lecturas, operaciones, egreso y tiempo humano. Objetivo adicional de cero pesos sin garantía. Si el soporte o el método disponible no preserva todas las dependencias o genera gasto fuera de presupuesto, detenerse y elevar una alternativa autorizada. Una descarga de tablas e imágenes por sí sola es insuficiente.

- Someter a aprobación un punto recuperable cada 24 h y adicional antes del cambio, con 7 cortes diarios y 4 semanales si hay capacidad y plazo legal. Proponer RPO conjunto de 24 h en operación y cero movimientos perdidos en el corte controlado. RTO orientativo de 4 h para identidad, configuración y datos y 8 h para objetos, documentos y reconciliación completa. Son hipótesis de dimensionamiento sin SLA, a medir antes de aceptar.
- Acordar una ventana coherente con escritura y consumidores en pausa o con un mecanismo de punto de corte común verificable. Manifestar versión, fecha UTC, responsables, sumas y referencias. Conservar Firestore con tipos, rutas y subcolecciones, usuarios y UID de Auth y proveedores, roles, permisos y coberturas, referencias de secretos bajo custodia separada, reglas, índices, plantillas, contadores, series, folios, citas y operaciones idempotentes.
- Preservar todas las variantes de Storage, PDF y metadatos por propietario y generación. Verificar integridad por hash y correspondencia con el manifiesto. Documentar traducción verificada de generaciones si la restauración crea otras. Restringir lectura, cifrar copias, separar las llaves y registrar acceso, rotación y destrucción autorizada.
- Otra persona restaura en un entorno vacío aislado, sin escritura en destino, disparadores vivos ni correo real. Reconstruir primero identidades y configuración, después datos y objetos, revalidar permisos positivos y negativos, conteos por entidad, objetos y huellas, cero huérfanos o duplicados, custodias, documentos y secuencia sin emitir. No sustituir la demostración de compatibilidad de Auth y Storage por una carga parcial al emulador.
- Medir pérdida y tiempos desde el incidente hasta la reapertura comprobada. Ante discrepancia, bloquear apertura, conservar evidencias, recuperar el último conjunto íntegro y conciliar por lote los cambios posteriores sin pisar trabajo humano. Repetir verificación y exigir acta con firmas de ejecutor, testigo y autoridad de retorno. La propuesta no autoriza copias ni operaciones.

## 3.9.7 · Dictamen técnico

| Etapa                                                     | Resultado conservado                                              | Límite                                                                     |
| --------------------------------------------------------- | ----------------------------------------------------------------- | -------------------------------------------------------------------------- |
| [3.1](../migracion/contrato-migracion.md)                 | Definición funcional cerrada e integrada                          | Las decisiones sobre excepciones del corte requieren datos y autoridad.    |
| [3.2](../decisiones/ADR-010-cierre-administrativo-3-2.md) | Cierre administrativo, diagnóstico conservado                     | Recuperación efectiva pendiente, módulo de respaldo diferido a 2.0.        |
| [3.3](../migracion/etapa-3-3.md)                          | Aceptación técnica acotada de custodias, transferencias y Modelos | Sin importación ni saldos reales.                                          |
| [3.4](etapa-3-4-dependencias.md)                          | Sin críticas ni altas, ejecución sin avisos                       | Revisar herramientas y sus dependencias.                                   |
| [3.5](etapa-3-5-integridad.md)                            | Integridad territorial y liberación de reserva con trazabilidad   | Sin certificar coberturas institucionales efectivas.                       |
| [3.6](etapa-3-6-estabilidad-imagenes.md)                  | Fotografías por versión y dos cierres de estabilidad              | Sin inventario real de originales.                                         |
| [3.7](etapa-3-7-rendimiento-costos.md)                    | Control de consultas y cinco escalas                              | Persisten primera lectura, memoria exploratoria y presupuesto.             |
| [3.8](etapa-3-8-accesibilidad-documentacion.md)           | Teclado, trazabilidad y mapa técnico                              | Lector humano, licencias de recursos y adopción institucional pendientes.  |
| 3.9                                                       | Búsqueda, menú y contraste de regresión                           | Recuperación, aceptación de capacidad y aislamiento del ensayo pendientes. |

[Sesenta controles por área](controles-3-9.md), [dieciocho hallazgos y diez pendientes](seguimiento-hallazgos.md). El seguimiento es la fuente de estados individuales. No se duplica el hallazgo de rendimiento por la memoria exploratoria. Se registra aparte la omisión de etiquetas en búsqueda, con corrección y prueba propia CAL-013. El presupuesto del shell forma parte de la reserva ya existente. No se declara acreditación integral de Tecplayacar ni se reinicia la adopción de la misma referencia.

**Fase 3.** Dictamen técnico con reservas para el alcance de software de 1.0. El dictamen no levanta el cierre exclusivamente administrativo de 3.2 ni sustituye aceptación institucional, publicación de servicios o liberación operativa.

**Fase 4. Bloqueada.** Rigen las cinco condiciones previas de 3.9.6. Resolver primero RPO/RTO y protocolo de prueba independiente, seguido de presupuesto de CA-19 y acreditación del aislamiento. No se propone ejecutar la migración como prueba de recuperación.

**Reversión.** Si divergen las firmas, se pierde una comprobación territorial o el menú impide navegar, detener la promoción. Aislar la revisión por SHA, preparar en rama nueva la reversión del cambio afectado y sus pruebas dependientes, conservar el expediente y repetir controles. Al retirar la optimización de lotes conservar el arreglo de estados documentales. No hay esquema, recursos ni datos que revertir aquí. Sin despliegues ni cambios de IAM, facturación o configuración de Firebase.

## Acta de integración técnica del incremento · 26 de diciembre de 2026

**Fase 3 cerrada técnicamente con reservas. Fase 4 bloqueada.** Se acredita el incremento de software y documentación con el mismo árbol `fcd6def1e6da4bfb966bb30140d86c90aeb283ce` en desarrollo y main. No se ha desplegado ni aceptado institucionalmente esta entrega.

| Cambio                                                                                     | SHA                                                                                                                                                   | Actions                                                                                           | Modo     | Duración de bitácora | Resultado |
| ------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- | -------- | -------------------- | --------- |
| [PR #205](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/205) → desarrollo | [9ef01ae367e3bb72f5137740a6b9cb8f6e9f85f5](https://github.com/omarsanchez-gif/inventario-tup-angular/commit/9ef01ae367e3bb72f5137740a6b9cb8f6e9f85f5) | [51981613553](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/51981613553) | integral | 356 s                | 534/534   |
| Push de desarrollo                                                                         | [b3edb130f5e26fe658e7294b7d3bfe4a95cbbc34](https://github.com/omarsanchez-gif/inventario-tup-angular/commit/b3edb130f5e26fe658e7294b7d3bfe4a95cbbc34) | [51982454297](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/51982454297) | integral | 453 s                | 534/534   |
| [PR #206](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/206) → main       | [b3edb130f5e26fe658e7294b7d3bfe4a95cbbc34](https://github.com/omarsanchez-gif/inventario-tup-angular/commit/b3edb130f5e26fe658e7294b7d3bfe4a95cbbc34) | [51983471816](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/51983471816) | integral | 410 s                | 534/534   |
| Push de main                                                                               | [1a6f3c6eb9541be01c1d8c29433568f85774da0c](https://github.com/omarsanchez-gif/inventario-tup-angular/commit/1a6f3c6eb9541be01c1d8c29433568f85774da0c) | [51984375924](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/51984375924) | integral | 356 s                | 534/534   |

Validación continua, workflow 410476754, intento 1 en los cuatro casos. Comprobaciones al publicar y fusionar sobre SHA exactos. En cada ejecución integral se contrastaron 845 enlaces, 258 criterios obligatorios y 534 casos distintos. Sin reintentos de Playwright. Las 119 integraciones se ejecutaron en su paso propio. Duración aproximada del primer al último sello de la bitácora, sin incluir cola. No se suman de nuevo casos por repetición de CI.

GitHub emitió avisos sobre setup-java v4 y el uso de Node 24 por el ejecutor para checkout, setup-java y setup-node v4 preparados para Node 20. El proyecto sigue con Node 22. Proponer una revisión separada de esas acciones y su compatibilidad antes de la siguiente renovación. No se modificaron el workflow, las versiones o las protecciones de ramas. La creación de PR por conector carecía de permiso de colaboración. Se usó la sesión autorizada de GitHub CLI, con verificación del estado y de los checks antes de integrar.

Este asiento se tramita por separado como documentación de los resultados ya obtenidos. La evidencia posterior del propio asiento se conserva en GitHub y el informe externo, sin introducir una cadena de commits de autoacreditación.

### Verificación del cierre documental

[PR #207](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/207) y [PR #208](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/208) integraron el acta en `dd2047e` y `7826ac0`, árbol `8ebd336255002671edbb3a9d586ca18ea56f0800`. Pasaron las comprobaciones [del primer PR](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/51985504085), [de desarrollo](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/51985659284), [del segundo PR](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/51985774691) y [de main](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/51985957502). El último ejecutó la suite integral de 534 casos. En la lectura posterior se detectaron las tablas de latencia y coste bajo encabezados intercambiados. Se reubicaron y se cotejaron encabezados, unidades y filas con el CSV y el modelo por perfil. Se conservan las cifras y el dictamen.
