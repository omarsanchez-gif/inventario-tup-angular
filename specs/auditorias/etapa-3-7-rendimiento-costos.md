# Etapa 3.7 · Rendimiento, escalabilidad, paginación y costos

## 3.7.1 · Protocolo previo al cambio

Inicio local el 23 de diciembre de 2026. Base desarrollo `8eb7dca`, main `a8852f6` (PR #196), mismo árbol `a1c4c3d`. La única automatización declarada en el repositorio es CI. Sin publicación de servicios, accesos a inventarios reales, migración, tráfico institucional ni cambios de dependencias. Se conserva el cierre administrativo de 3.2 y el respaldo para v2.0.

Objetivos de ingeniería propuestos antes de implementar, sujetos a decisión de Coordinación para acreditación.

- Igualdad exacta de totales, identificadores, posición, permisos y estado. Cero omisiones y duplicaciones en el corte estable. Rechazar acceso ajeno incluso en caliente. Ningún ahorro justifica una pérdida funcional.
- Reducir al menos 80 % los documentos de la búsqueda repetida con acento en cada distribución y al menos 30 % las llamadas de lectura del conjunto de sondas. Reducir p95 conjunto y vigilar especialmente las búsquedas frías. Documentar cualquier deterioro, sin confundir una muestra local con un objetivo de producción.
- Una invocación inicial de listado con sus áreas si se abre sin filtro. Máximo 11 modelos por ventana ordinaria o 51 con búsqueda, más la referencia directa si falta. Dos miniaturas distintas y ningún original para diez filas de prueba.
- Retención adicional de proyecciones limitada por bytes y tiempo, reutilización solo con revisiones vigentes. Medir pico del proceso. Examinar viabilidad de cero pesos de excedente por separado del objetivo de latencia.

### Método y alcance

Node 22.23.5, Java 25 local, Firebase CLI 16 y proyecto `demo-inventario-tup`. Cada caso arranca un emulador de Firestore vacío. Serie en orden 1E, 1C, 2E, 2C, 3E, 3C, 4E, 4C, 5E y 5C. Por tamaño hay cinco áreas, E reparte 20 % a cada una y C concentra 80 % en la primera. Referencias obligatorias 736/7 000, 1 500/10 000 y 2 000/15 000 modelos/bienes. Exploratorias 3 000/20 000 y 5 000/30 000. Los datos de prueba se construyen directamente en local. El alta del último bien se realiza por el servicio de negocio. Se comprueban referencias, selección progresiva en alta y edición, contadores, custodia y devolución.

Por corrida, 23 sondas con permisos y transacciones reales del código sobre el emulador. Cronómetro desde la entrada de la consulta hasta obtener la página serializable. Se excluyen carga de fixtures, red pública, arranque de plataforma y pintura Angular. Se separan primera consulta de área, variante con acento, repetición idéntica, dos solicitudes simultáneas, administración, negativos, Histórico, modelo, ubicación, estado, placa, prefijo, cobertura y revocación. Primera, segunda, media y última página en ambas vistas. El cursor de salto se forma con la clave auténtica del corte sintético. Se contrasta por separado el conjunto ordenado íntegro de bienes y modelos frente al oráculo. Estas muestras complementan el recorrido secuencial A/B de 3.3.

### Diagnóstico por recorrido

| Módulo                   | Costo o riesgo observado en el código base                                                                                                                                                                              | Intervención y límite                                                                                       |
| ------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| Activos                  | Prefijo y página normal ya usan cursores por grupo de hasta 30 áreas y conteos. Texto libre recorre proyecciones, ordena todas las coincidencias y vuelve a leer los modelos. La primera apertura pide listado y áreas. | Reducir trabajo repetido y ordenación, conservar coincidencias internas por palabras y el alcance canónico. |
| Histórico                | Mismo recorrido por tipo archivado. No comparte la página activa.                                                                                                                                                       | Mantener separación por tipo, área y sesión, sin conservar una página histórica.                            |
| Modelos                  | La barrera administrativa de 500 dejó de aplicar en 3.3. Ventanas de 10 o barridos de 50 con testigo adicional.                                                                                                         | Mantener cursor por nombre e ID y revisión. Evitar la relectura del seleccionado presente.                  |
| Categorías y Fabricantes | Lista completa para orden local, referencias e inactivos. Tope 500 cada una.                                                                                                                                            | Verificar 499–501 y referencias. Conservar rechazo explícito de desborde.                                   |
| Usuarios                 | Administración y destinatarios con filtros distintos. La consulta administrativa admite 500.                                                                                                                            | Mantener verificación del perfil, permisos y topes. Ninguna caché del directorio.                           |
| Campus y Áreas           | Catálogos de 100 y 500, también usados en formularios.                                                                                                                                                                  | Probar fronteras. Reutilizar opciones autorizadas de la consulta inicial.                                   |
| Responsivas              | El listado resuelve marca aun cuando solo se pide la página sin texto. Filtros, contadores y opciones abarcan el alcance.                                                                                               | Diferir referencias de marca cuando no se usan. Mantener ficha y búsqueda completas.                        |
| Mantenimientos           | Agenda y cierres unen referencias antes de aplicar búsqueda, filtros y totales. El selector de computadoras comparte Activos.                                                                                           | Acelerar el selector. Mantener reglas de área actual y de realización, agenda, cupos e historial.           |
| Dashboard                | No hay agregado global de inventario en esta vista.                                                                                                                                                                     | Evitar un contador nuevo. Medir los agregados que ya usa el listado.                                        |

Las listas administrativas pequeñas requieren el conjunto completo para el orden institucional y la detección de exceso. Paginar después de leer sigue teniendo costo lineal en esos casos, en Responsivas y en la agenda. Un índice de prefijos no reproduce la intersección de subcadenas de campos relacionados. Se conservan los índices actuales. No se añaden búsquedas externas, conteos persistentes ni sincronizaciones de fondo.

## 3.7.2 · Búsquedas y consultas

La revisión funcional `4623de9` conserva las búsquedas por palabras con NFKD, minúsculas, acentos, placa, nombre, responsable, modelo, campus, área, estado e indicación de imagen. Se aplican el permiso canónico, la situación del bien y la visibilidad de las etiquetas de responsiva antes de formar resultados. Se mantiene la comprobación de cobertura al pasar de página, incluyendo la posición del cursor.

- La búsqueda libre lee campos concretos por área y resuelve únicamente los modelos referidos. Se solicitan hasta cuatro áreas en paralelo y ocho lotes de 100 referencias simultáneamente. Se cuentan todas las coincidencias, pero se ordenan a lo sumo (tamaño de página + 1) por área después del cursor. Firestore ordena cada partición por placaClave y desempata por ID ascendente. Solo se hidrata la página resultante. Permanecen las lecturas proporcionales del primer barrido y las posibles consultas de custodia y documentos cuando interviene la etiqueta.
- Las páginas ordinarias recuperan campos de tabla y metadatos de imagen, sin notas, precios ni historial. La ficha reaprovecha la lectura de su área. Se puede reutilizar el total de cada grupo y tipo del inventario activo entre posiciones si todas las áreas tienen marca de revisión. Los conteos de Histórico conservan su consulta propia.
- Al abrir el inventario sin área, la lista incluye las opciones en la misma transacción y comparte la lectura de campus. ACT-023 exige en Chromium una sola consulta del listado tras autorizar, incluso al regresar desde Dashboard. Con filtro explícito de área, si se necesitan todas las opciones, se solicitan por separado.
- En Ver responsivas se evitan las lecturas de modelos y fabricantes para listados sin texto. Las búsquedas de folios anteriores se restringen a las filas compatibles con área, estado, fechas y categoría. La ficha mantiene la marca. Para programar en Mantenimiento se procesan como máximo ocho grupos de 30 claves en paralelo, filtrando cada tanda antes de acumular. No se cachean cupos, historiales ni permisos.

## 3.7.3 · Capacidad de catálogos

Las consultas administrativas de Modelos y sus selectores ya tienen página real por servidor. El selector reutiliza el modelo elegido si ya está en la ventana. En otro caso lo recupera por identificador y conserva la información de la referencia anterior. Las referencias comunes se deduplican y se piden solo los campos necesarios. Los controles de capacidad de alta en cuatro catálogos proyectan únicamente las claves y mantienen la transacción. Reducir campos ahorra transferencia interna, no el número de documentos leídos. Usuarios conserva validación de unicidad y reglas de administración.

`scripts/validate-catalog-bounds-3-7.mjs` contrasta listados, inactivos y rechazo de la siguiente alta. Los tamaños que exceden el límite se preparan directamente en el emulador para verificar que no se trunquen silenciosamente. En Modelos se verifica también que cambiar el filtro invalida el cursor.

| Catálogo                 | Fronteras y consumidores                                                                                                                                  |
| ------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Campus                   | 99/100 con referencia vigente e inactiva actual en Áreas. 101 obliga a reconciliar también en el selector.                                                |
| Áreas                    | 499/500 y rechazo de 501. Los consumidores siguen limitados por área y permiso.                                                                           |
| Categorías y Fabricantes | 499/500 activos e inactivos en administración. Solo vigentes en el catálogo de alta del modelo. 501 exige reconciliación.                                 |
| Usuarios                 | 499/500 con roles e inactivos, rechazo de 501. El alta conserva las reglas de correo, rol y permisos personales.                                          |
| Modelos                  | 499/500/501 y crecimiento sin tope artificial. El protocolo existente valida además altas simultáneas, ediciones y recorrido secuencial de las fronteras. |

Para 499, 500, 501, 736 y 5 000 modelos, la primera ventana, su repetición y la siguiente leyeron 11 modelos cada una. La serialización inicial ocupó 3 719 B en el fixture de nombres de longitud fija. Las respuestas inicial y repetida tardaron respectivamente 136,9/121,1 ms, 157,9/156,0 ms, 130,9/123,0 ms, 93,0/95,2 ms y 165,4/201,9 ms. Son valores puntuales. La comprobación añade la autorización del perfil, dos consultas al control de revisión y las dos referencias padre distintas del ejemplo.

La página ordinaria muestra diez registros y trae como máximo once modelos. Una búsqueda con texto revisa hasta 51 por solicitud y avanza hasta 50. En el caso más desfavorable puede inspeccionar el catálogo completo en solicitudes sucesivas. La búsqueda del último modelo de 5 000 utilizó 100 ventanas en administración, alta y edición por separado. El número máximo de ventanas crece con el tamaño y la rareza del texto. La evidencia de saldos del origen para CA-05 y DAT-5 continúa pendiente.

## 3.7.4 · Aislamiento y reutilización

[ADR-012](../decisiones/ADR-012-proyecciones-inventario.md). Cada petición comprueba autorización, perfil vigente, áreas efectivas y cambios de revisión. La clave incorpora UID, rol, tiempo de autenticación del token, perfil con actualización completa, conjunto de áreas con sus revisiones, vista y categoría de mantenimiento. El tipo de proyección distingue bienes con y sin texto. Las filas autorizadas pueden reutilizarse entre términos. Las páginas y los totales conservan claves específicas de consulta. Las proyecciones no autorizan la respuesta.

- Bienes con revisión del área, referencias a más de 100 modelos con revisión de `control_catalogos/modelos` y huella del conjunto exacto de IDs. El cambio de fotografía común actualiza la revisión documental al publicarla o retirarla. Los antiguos catálogos sin esa marca siguen leyendo los modelos. No se presupone la presencia de dicha revisión en otro entorno.
- La capacidad compartida de 2 MiB de contenido comprimido, 128 entradas y caducidad fija de 30 s sustituye el corte de 8 000 filas. Una proyección de más de 8 MiB expandida se sirve sin almacenarla. Hay hasta 32 cargas compartibles en curso. Los errores se propagan y se retira la promesa. La caché de páginas de ACT-022 sigue limitada a 64 páginas, 128 KiB y 100 dependencias por página, con relectura de sus versiones. El límite de memoria retenida no representa el pico del proceso.
- Una primera iteración `5d5e037` duplicó trabajo al quitar el único filtro de área disponible. En 1C la búsqueda de una placa ajena leyó 5 780 documentos para entregar cero resultados. Se interrumpió esa serie de desarrollo y se reinició la matriz completa con `4623de9`. La proyección reutiliza exactamente la misma cobertura comprobada para «Todas mis áreas» y una única área coincidente. Se mantiene la separación al cambiar de usuario, sesión o área efectiva. No se mezclaron iteraciones en la comparación.
- Coste del aislamiento. La versión anterior podía reutilizar un segmento en memoria entre perfiles después de autorizar. La primera consulta administrativa de esta batería sigue a una consulta limitada y ahora inicia su propia carga. Una mayor lectura de administración en esa transición es deliberada. No conviene usar la repetición para dimensionar el primer acceso de otra sesión o instancia.

## 3.7.5 · Fotografías

Se conservan original nativo, derivado WebP, miniatura, acceso privado, control de generación, recuperación y limpieza verificable de 3.6. La página se presenta antes de cargar las miniaturas. El navegador difiere la visualización y decodifica de forma asíncrona. Esto no reduce por sí mismo las lecturas de Storage. El lote usa las claves autorizadas y versionadas de ACT-021, resolución común por modelo, verificación posterior y descarte ante cambios o revocación. Ninguna segunda vista ni cambio de retención.

La muestra de diez filas ejercita ocho bienes con foto común, uno con foto individual y uno con marcador institucional. En cada corte, dos lecturas de miniatura de 166 B sintéticos, nueve imágenes válidas, un marcador y ningún original. Es una prueba del resolvedor con lector local instrumentado, complementada por las suites de emuladores de 3.6. El tamaño de este color plano no se usa como foto representativa para facturación. La proyección económica incluye los tres objetos y margen para versiones anteriores.

## 3.7.6 · Proyección mensual

Estimación al 23 de diciembre de 2026, en USD antes de impuestos. Conversión ilustrativa al [FIX de Banco de México de 22/12/2026](https://www.banxico.org.mx/apps/dao-web/4/52/Fix48.html?fecha=22-12-2026) de 19,9640 MXN/USD. La referencia histórica de 3.2 y las declaraciones regionales del código sirven para modelar Iowa, us-central1. El cálculo presupone Firestore Standard, una base predeterminada elegible y bucket regional Standard de tipo firebasestorage.app. Se presupone toda la franquicia disponible y tarifas de lista sin compromisos. No se verificaron facturación, región efectiva, almacenes compartidos, tráfico ni otros servicios de la cuenta en esta etapa.

### Cuotas y tarifas de referencia

| Servicio y fuente oficial                                                                                                             | Supuesto de imputación                                                                                                                                                                                                                                                        |
| ------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [Firestore](https://cloud.google.com/firestore/pricing) y [operaciones e índices](https://firebase.google.com/docs/firestore/pricing) | Por día 50 000 lecturas, 20 000 escrituras y 20 000 borrados sin cargo. Excedentes a 0,03 / 0,09 / 0,01 USD por 100 000 respectivamente. 1 GiB incluido y 0,15 USD por GiB-mes adicional. Salida incluida de 10 GiB/mes. Se supone servicio en la misma región que Functions. |
| [Cloud Storage](https://cloud.google.com/storage/pricing) y [Firebase](https://firebase.google.com/pricing)                           | Se modelan 5 GiB-mes, 5 000 operaciones A y 50 000 B al mes. Luego 0,02 USD/GiB-mes, 0,005 y 0,0004 USD por millar, namespace plano. La franquicia de descarga de 100 GB no se asigna al tráfico HTTP servido por Hosting.                                                    |
| [Cloud Run](https://cloud.google.com/run/pricing) para Functions de segunda generación por solicitud                                  | 2 millones de solicitudes, 180 000 vCPU-s y 360 000 GiB-s por mes. Después 0,40 USD/millón, 0,000024 USD/vCPU-s y 0,0000025 USD/GiB-s. Mínimo cero. Duración aproximada sin descontar solapamiento de las solicitudes simultáneas.                                            |
| [Hosting](https://firebase.google.com/docs/hosting/usage-quotas-pricing) y [tabla de Firebase](https://firebase.google.com/pricing)   | 10 GB de almacenamiento y 0,026 USD/GB adicional. Para transferencia se emplea conservadoramente el menor entre 10 GB al mes y 360 MB/día por 22 días iguales, 7,92 GB. Exceso a 0,15 USD/GB. Los límites no se suman.                                                        |
| [Red](https://cloud.google.com/vpc/network-pricing) y [Artifact Registry](https://cloud.google.com/artifact-registry/pricing)         | Salida directa a Norteamérica, 1 GiB y luego 0,12 USD/GiB. Artefactos, 0,5 GiB y luego 0,10 USD/GiB-mes. Hipótesis de 0,4 GiB en el registro y 0,25 GB en versiones de Hosting.                                                                                               |

### Demanda asumida

50 cuentas de referencia y 22 días de uso idénticos. El tráfico no se distribuye entre todos los días para descontar cuotas diarias no consumidas. Cada fila define uso por persona activa y día, salvo las altas o cambios de foto que corresponden a toda la institución.

| Perfil    | Activos diarios / simultáneos | Páginas / búsquedas | Frías / globales | Lotes de miniaturas | Catálogo / documentos y agenda / mutaciones | Fotos al día |
| --------- | ----------------------------- | ------------------- | ---------------- | ------------------- | ------------------------------------------- | ------------ |
| Bajo      | 4 / 1                         | 4 / 2               | 15 % / 10 %      | 2                   | 2 / 1 / 1                                   | 1            |
| Habitual  | 12 / 4                        | 9 / 6               | 25 % / 15 %      | 5                   | 4 / 3 / 2                                   | 3            |
| Intensivo | 35 / 12                       | 24 / 16             | 40 % / 25 %      | 14                  | 8 / 7 / 5                                   | 10           |

Estos perfiles de demanda son hipótesis. Solo se ensayaron dos solicitudes simultáneas controladas en la matriz. El modelo publicado en [project-cost-3-7.mjs](../../scripts/project-cost-3-7.mjs) se calcula a partir del [CSV comparativo](mediciones-3-7.csv). Para cada corte reparte mitad de casos E y mitad C. Para listados promedia apertura, mitad y última activa y apertura histórica con 25 resultados, una reserva respecto a los diez de la pantalla. Para el texto libre pondera área, administración y frío según la tabla. En caliente promedia variante y repetición local y usa la segunda global. A la primera consulta administrativa se suma la parte de bienes omitida por una reutilización previa para estimar un arranque sin beneficio entre perfiles.

- El SDK mide documentos, llamadas, consultas sin filas y conteos. Se carga un mínimo por consulta vacía y por agregado. La reserva de índices usa lotes de mil entradas sobre la cardinalidad del conteo y un bloque por consulta ordenada acompañante. Es una aproximación conservadora para las páginas de la muestra. Una consulta con hasta un campo de rango puede estar exenta del cargo adicional. El ID de documento y el orden con otro rango pueden cambiarlo. Los conteos y los documentos no revelan las entradas examinadas, que requerirían medición autorizada en infraestructura real.
- Se imputan diariamente por usuario dos lecturas y una escritura de acceso, ocho lecturas de opciones independientes en la apertura anterior, 32 lecturas por lote de imágenes con dos validaciones, 75 por consulta de catálogo, 150 por consulta documental o agenda y 12 por mutación. Se provisionan seis escrituras y 0,1 borrados por cambio. Cada alta o sustitución fotográfica reserva diez lecturas, seis escrituras y un borrado técnico. Son hipótesis de dimensionamiento. Las sondas de lista por sí mismas efectúan cero escrituras y borrados. La creación de datos sintéticos, los cambios de cobertura y las pruebas de custodia se excluyen del consumo mensual observado.
- Firestore estima 12 KiB por bien con historial e índices, 5 KiB por modelo y 50 000 KiB de base. Una foto por modelo y una individual para 10 % de los activos. Por foto se proyecta 1 MiB nativo, 250 KiB de derivado y 32 KiB de miniatura, con 10 % adicional por versiones. Se reservan 300 documentos de 200 KiB. El margen no prescribe eliminación. Cada foto procesada consume en el modelo tres operaciones A y nueve B, cada lote tres B y hay una operación documental por diez cambios o consultas según su tipo.
- Una invocación por interacción y una por acceso, más la anterior de opciones. Se proyectan 1 vCPU y 0,5 GiB por solicitud, tiempo local de consultas, 0,6 s por lote o consulta documental, 0,3 s por trámite restante y 2 s por generación de foto. Se estima tráfico de Hosting con rutas reescritas, 1,5 MB por acceso, JSON de páginas, 40 kB por catálogo, 16 kB por consulta documental y tres miniaturas de 32 KiB en base64 por lote. Documentos y mutaciones se dimensionan aparte en salida directa. No se duplica el mismo byte como descarga pública de Storage. Quedan por confirmar la asignación entre servicios, redondeos, picos, logs, compilaciones, correo, secretos, respaldos, otros proyectos y precios efectivos.

### Proyección y umbral de gasto

Cada fila compara el excedente mensual si esas cuotas se encuentran libres. Las operaciones se redondean para la presentación y el cálculo conserva las fracciones de uso esperado.

| Escenario | Perfil    | USD antes → después | MXN antes → después | Ahorro % |
| --------- | --------- | ------------------- | ------------------- | -------- |
| 1         | bajo      | 0.000 → 0.000       | 0.00 → 0.00         | 0 %      |
| 1         | habitual  | 0.583 → 0.317       | 11.64 → 6.33        | 45.6 %   |
| 1         | intensivo | 9.172 → 7.513       | 183.10 → 149.99     | 18.1 %   |
| 2         | bajo      | 0.000 → 0.000       | 0.00 → 0.00         | 0 %      |
| 2         | habitual  | 1.304 → 0.577       | 26.04 → 11.53       | 55.7 %   |
| 2         | intensivo | 16.464 → 10.938     | 328.69 → 218.37     | 33.6 %   |
| 3         | bajo      | 0.104 → 0.000       | 2.08 → 0.00         | 100.0 %  |
| 3         | habitual  | 3.731 → 0.942       | 74.49 → 18.80       | 74.8 %   |
| 3         | intensivo | 34.055 → 15.791     | 679.87 → 315.26     | 53.6 %   |
| 4         | bajo      | 0.297 → 0.038       | 5.93 → 0.76         | 87.2 %   |
| 4         | habitual  | 5.223 → 1.398       | 104.28 → 27.90      | 73.2 %   |
| 4         | intensivo | 46.357 → 21.347     | 925.48 → 426.16     | 54.0 %   |
| 5         | bajo      | 0.700 → 0.120       | 13.98 → 2.40        | 82.8 %   |
| 5         | habitual  | 8.357 → 2.315       | 166.84 → 46.21      | 72.3 %   |
| 5         | intensivo | 72.463 → 32.458     | 1446.65 → 648.00    | 55.2 %   |

| Perfil    | Escrituras/mes | Borrados/mes | Storage A / B mes | Invocaciones antes → después |
| --------- | -------------- | ------------ | ----------------- | ---------------------------- |
| bajo      | 748            | 31           | 75 / 735          | 1254 → 1166                  |
| habitual  | 3828           | 119          | 251 / 4633        | 8250 → 7986                  |
| intensivo | 25190          | 605          | 1045 / 34859      | 58740 → 57970                |

| Caso y perfil | Lecturas/día incl. reserva | De índices/día | Lecturas/mes | Firestore GiB | Objetos GiB | GB Hosting | GiB salida directa | CPU-s / GiB-s mes |
| ------------- | -------------------------- | -------------- | ------------ | ------------- | ----------- | ---------- | ------------------ | ----------------- |
| 1 bajo        | 7765                       | 40             | 170825       | 0.13          | 2.02        | 0.17       | 0.00               | 642 / 321         |
| 1 habitual    | 98077                      | 270            | 2157692      | 0.13          | 2.02        | 0.64       | 0.02               | 4599 / 2299       |
| 1 intensivo   | 1188350                    | 2100           | 26143700     | 0.13          | 2.02        | 3.04       | 0.11               | 37231 / 18616     |
| 2 bajo        | 10328                      | 48             | 227219       | 0.17          | 3.48        | 0.17       | 0.00               | 774 / 387         |
| 2 habitual    | 137480                     | 324            | 3024565      | 0.17          | 3.48        | 0.64       | 0.02               | 5561 / 2781       |
| 2 intensivo   | 1707274                    | 2520           | 37560028     | 0.17          | 3.48        | 3.05       | 0.11               | 45526 / 22763     |
| 3 bajo        | 13900                      | 72             | 305803       | 0.23          | 4.85        | 0.17       | 0.00               | 975 / 487         |
| 3 habitual    | 192686                     | 486            | 4239098      | 0.23          | 4.85        | 0.64       | 0.02               | 7144 / 3572       |
| 3 intensivo   | 2442624                    | 3780           | 53737728     | 0.23          | 4.85        | 3.06       | 0.11               | 59817 / 29908     |
| 4 bajo        | 18010                      | 88             | 396223       | 0.29          | 6.91        | 0.17       | 0.00               | 1194 / 597        |
| 4 habitual    | 255983                     | 594            | 5631631      | 0.29          | 6.91        | 0.64       | 0.02               | 8738 / 4369       |
| 4 intensivo   | 3278564                    | 4620           | 72128408     | 0.29          | 6.91        | 3.06       | 0.11               | 73408 / 36704     |
| 5 bajo        | 26224                      | 128            | 576922       | 0.41          | 11.02       | 0.17       | 0.00               | 1696 / 848        |
| 5 habitual    | 382500                     | 864            | 8414997      | 0.41          | 11.02       | 0.65       | 0.02               | 12656 / 6328      |
| 5 intensivo   | 4949674                    | 6720           | 108892828    | 0.41          | 11.02       | 3.08       | 0.11               | 109058 / 54529    |

Lecturas diarias por recorrido, en el orden inventario / conteos e índices / otros módulos y operaciones. La imputación de los demás módulos se desglosa por tipo de consulta en el script. Sin telemetría real no es posible atribuir un precio efectivo a cada módulo.

| Caso | Bajo               | Habitual             | Intensivo              |
| ---- | ------------------ | -------------------- | ---------------------- |
| 1    | 6187 / 56 / 1522   | 86437 / 378 / 11262  | 1109710 / 2940 / 75700 |
| 2    | 8742 / 64 / 1522   | 125786 / 432 / 11262 | 1628214 / 3360 / 75700 |
| 3    | 12290 / 88 / 1522  | 180830 / 594 / 11262 | 2362304 / 4620 / 75700 |
| 4    | 16384 / 104 / 1522 | 244019 / 702 / 11262 | 3197404 / 5460 / 75700 |
| 5    | 24558 / 144 / 1522 | 370266 / 972 / 11262 | 4866414 / 7560 / 75700 |

| Escenario | USD lecturas bajo / habitual / intensivo | USD objetos | USD Hosting intensivo | USD demás servicios intensivo |
| --------- | ---------------------------------------- | ----------- | --------------------- | ----------------------------- |
| 1         | 0.000 / 0.317 / 7.513                    | 0.000       | 0.000                 | 0.000                         |
| 2         | 0.000 / 0.577 / 10.938                   | 0.000       | 0.000                 | 0.000                         |
| 3         | 0.000 / 0.942 / 15.791                   | 0.000       | 0.000                 | 0.000                         |
| 4         | 0.000 / 1.359 / 21.309                   | 0.038       | 0.000                 | 0.000                         |
| 5         | 0.000 / 2.194 / 32.338                   | 0.120       | 0.000                 | 0.000                         |

Con el perfil habitual de 7 000 bienes se calculan unas 98 077 lecturas diarias frente a las 50 000 incluidas. En las mismas proporciones el cupo diario alcanza unas seis personas activas con esa mezcla, antes de que la séptima cree un excedente. Son órdenes de magnitud. Una sola persona que acumule búsquedas globales en instancias frías puede superarlo antes. Con 7 000 bienes y una proyección global sin reutilización de unos 7 063 documentos, ocho barridos completos al día ya rebasarían la franquicia aun sin otro tráfico.

Con uso bajo el modelo permite cero pesos adicionales en los tres primeros tamaños. El tercero deja poco margen en fotografías. En los dos tamaños mayores se exceden los 5 GiB estimados de objetos incluso con actividad baja. Con las hipótesis de archivos, alrededor de 3607 fotografías con sus derivados y versiones caben junto con los 300 documentos. Duplicar fotos individuales, conservar más versiones o compartir cuotas cambia ese resultado. No se recomienda retirar originales ni rebajar los controles para ajustar el presupuesto. El gasto real y la aceptación de presupuesto siguen pendientes.

## 3.7.7 · Lectura de la evidencia

Para cada tamaño se compara el mismo conjunto de solicitudes. Las cifras se leen como base → revisión final. El porcentaje es (base − final) / base. Un valor negativo representa aumento. Los percentiles se calculan por rango más próximo, sin interpolación. Los 23 casos de cada combinación tienen cargas diferentes. Un p95 de caso es su segunda observación más lenta. El p99 solo se informa para grupos con al menos cien observaciones. No es un percentil de producción ni de una ruta homogénea.

Los documentos incluyen snapshots de get/getAll, incluso ausencias por ID. Las llamadas SDK son operaciones de lectura dentro de la transacción y pueden agrupar muchas lecturas. Las filas de los agregados se muestran aparte. No se infieren costos directamente a partir de llamadas. Se miden bytes de JSON del resultado sin envoltura HTTP, no las tramas RPC internas. La memoria es el máximo RSS de Node del proceso completo por caso, incluidos fixtures, SDK, oráculo y mediciones. No incluye la JVM del emulador ni equivale a memoria facturada por instancia.

[CSV, una fila por pareja de observaciones](mediciones-3-7.csv). Los campos de duración de corrida, selector y RSS se repiten por escenario, se toman una vez. Los nombres de operación remiten a [las sondas](../../scripts/scale-3-7.mjs). El informe registra como ahorros de servidor los de lectura. Las invocaciones externas del arnés permanecen idénticas por diseño. El cambio de invocaciones Angular se comprueba por separado.

| Muestra      | Documentos                | Llamadas SDK         | p50 ms                  | p95 ms                   | p99 ms                  | Bytes JSON              |
| ------------ | ------------------------- | -------------------- | ----------------------- | ------------------------ | ----------------------- | ----------------------- |
| Obligatoria  | 317443 → 114301 (64.0 %)  | 1942 → 1142 (41.2 %) | 397.3 → 225.8 (43.2 %)  | 2816.7 → 2247.7 (20.2 %) | 4861.7 → 3946 (18.8 %)  | 479805 → 479805 (0.0 %) |
| Exploratoria | 747556 → 178804 (76.1 %)  | 2410 → 948 (60.7 %)  | 2622.7 → 299.7 (88.6 %) | 6400.6 → 5022.9 (21.5 %) | n/d (92 muestras)       | 366547 → 366547 (0.0 %) |
| Completa     | 1064999 → 293105 (72.5 %) | 4352 → 2090 (52.0 %) | 829 → 261.2 (68.5 %)    | 5831.3 → 3678.2 (36.9 %) | 7018.1 → 6773.5 (3.5 %) | 846352 → 846352 (0.0 %) |

### Diez distribuciones

| Caso | Alcance activo del área | Documentos en 23 consultas | Llamadas SDK       | Conteos          | Filas recorridas por conteos |
| ---- | ----------------------- | -------------------------- | ------------------ | ---------------- | ---------------------------- |
| 1E   | 1260                    | 16839 → 10807 (35.8 %)     | 257 → 181 (29.6 %) | 18 → 12 (33.3 %) | 22261 → 9661 (56.6 %)        |
| 1C   | 5040                    | 16935 → 14627 (13.6 %)     | 257 → 181 (29.6 %) | 18 → 12 (33.3 %) | 26041 → 13441 (48.4 %)       |
| 2E   | 1800                    | 30668 → 15380 (49.9 %)     | 329 → 191 (41.9 %) | 18 → 12 (33.3 %) | 31801 → 13801 (56.6 %)       |
| 2C   | 7200                    | 42856 → 20818 (51.4 %)     | 332 → 191 (42.5 %) | 18 → 12 (33.3 %) | 37201 → 19201 (48.4 %)       |
| 3E   | 2700                    | 53747 → 22259 (58.6 %)     | 381 → 199 (47.8 %) | 18 → 12 (33.3 %) | 47701 → 20701 (56.6 %)       |
| 3C   | 10800                   | 156398 → 30410 (80.6 %)    | 386 → 199 (48.4 %) | 18 → 12 (33.3 %) | 55801 → 28801 (48.4 %)       |
| 4E   | 3600                    | 78674 → 30086 (61.8 %)     | 491 → 218 (55.6 %) | 18 → 12 (33.3 %) | 63601 → 27601 (56.6 %)       |
| 4C   | 14400                   | 211944 → 40956 (80.7 %)    | 495 → 218 (56.0 %) | 18 → 12 (33.3 %) | 74401 → 38401 (48.4 %)       |
| 5E   | 5400                    | 133920 → 45732 (65.9 %)    | 711 → 256 (64.0 %) | 18 → 12 (33.3 %) | 95401 → 41401 (56.6 %)       |
| 5C   | 21600                   | 323018 → 62030 (80.8 %)    | 713 → 256 (64.1 %) | 18 → 12 (33.3 %) | 111601 → 57601 (48.4 %)      |

| Caso | p50 ms                  | p95 ms                    | Pico Node MiB           | Suma respuestas B       | Validación interna ms        |
| ---- | ----------------------- | ------------------------- | ----------------------- | ----------------------- | ---------------------------- |
| 1E   | 248.7 → 168.6 (32.2 %)  | 862.8 → 1296.2 (-50.2 %)  | 159.6 → 157.1 (1.6 %)   | 74339 → 74339 (0.0 %)   | 26711 → 32479.2 (-21.6 %)    |
| 1C   | 323.3 → 209.3 (35.3 %)  | 820.9 → 2115.1 (-157.7 %) | 164 → 163.8 (0.1 %)     | 80379 → 80379 (0.0 %)   | 25528.8 → 32723.3 (-28.2 %)  |
| 2E   | 395.9 → 168.6 (57.4 %)  | 1110.2 → 1570.1 (-41.4 %) | 156.9 → 189.3 (-20.7 %) | 76239 → 76239 (0.0 %)   | 39734.4 → 44007.1 (-10.8 %)  |
| 2C   | 397.3 → 235.4 (40.8 %)  | 1231.2 → 2247.7 (-82.6 %) | 167.4 → 156.5 (6.5 %)   | 82063 → 82063 (0.0 %)   | 37648.4 → 45199.9 (-20.1 %)  |
| 3E   | 379.9 → 199.3 (47.5 %)  | 1708.1 → 2016.3 (-18.0 %) | 216.3 → 158.6 (26.7 %)  | 79716 → 79716 (0.0 %)   | 41459.4 → 57798.9 (-39.4 %)  |
| 3C   | 1832.4 → 256.3 (86.0 %) | 4861.7 → 3734.7 (23.2 %)  | 265.8 → 188.1 (29.2 %)  | 87069 → 87069 (0.0 %)   | 84105.6 → 61236.2 (27.2 %)   |
| 4E   | 867.9 → 216.5 (75.1 %)  | 3275.8 → 2765.6 (15.6 %)  | 245.9 → 172.3 (29.9 %)  | 82962 → 82962 (0.0 %)   | 89941.4 → 77583.8 (13.7 %)   |
| 4C   | 3418.8 → 277.9 (91.9 %) | 4825.4 → 4057.9 (15.9 %)  | 261 → 195.1 (25.2 %)    | 92737 → 92737 (0.0 %)   | 118064.6 → 80539.6 (31.8 %)  |
| 5E   | 1673.7 → 299.7 (82.1 %) | 6007 → 4508.4 (24.9 %)    | 250.1 → 220 (12.0 %)    | 88736 → 88736 (0.0 %)   | 147070.4 → 127536.3 (13.3 %) |
| 5C   | 5096.5 → 375.7 (92.6 %) | 10129.6 → 6773.5 (33.1 %) | 328 → 291 (11.3 %)      | 102112 → 102112 (0.0 %) | 191331.8 → 134711.8 (29.6 %) |

### Búsqueda de texto por área

La variante cambia «faro» por «FÁRO» y fuerza otra clave de página. La repetición vuelve al original. Se mide reutilización por el trabajo evitado. No se presume tasa de acierto real en el servicio.

| Caso | Documentos frío | Variante            | Repetición          | ms frío                   | ms variante             | ms repetición          |
| ---- | --------------- | ------------------- | ------------------- | ------------------------- | ----------------------- | ---------------------- |
| 1E   | 1995 → 1996     | 735 → 7 (99.0 %)    | 735 → 6 (99.2 %)    | 797.9 → 1038.8 (-30.2 %)  | 169.5 → 123.7 (27.0 %)  | 156.5 → 59.8 (61.8 %)  |
| 1C   | 5790 → 5791     | 750 → 15 (98.0 %)   | 750 → 14 (98.1 %)   | 1284 → 2115.1 (-64.7 %)   | 193.3 → 120.2 (37.8 %)  | 145.7 → 64.3 (55.9 %)  |
| 2E   | 3158 → 3159     | 1358 → 9 (99.3 %)   | 1358 → 8 (99.4 %)   | 979.2 → 1359.9 (-38.9 %)  | 252.7 → 109.5 (56.7 %)  | 227.2 → 53.7 (76.4 %)  |
| 2C   | 8570 → 8571     | 1370 → 21 (98.5 %)  | 1370 → 20 (98.5 %)  | 1551.1 → 2247.7 (-44.9 %) | 233.1 → 181.6 (22.1 %)  | 251.8 → 64.7 (74.3 %)  |
| 3E   | 4510 → 4511     | 1810 → 11 (99.4 %)  | 1810 → 10 (99.4 %)  | 741.8 → 1914.3 (-158.1 %) | 222.8 → 87.3 (60.8 %)   | 147.1 → 56.4 (61.7 %)  |
| 3C   | 12626 → 12627   | 12626 → 27 (99.8 %) | 12626 → 26 (99.8 %) | 3570.9 → 3734.7 (-4.6 %)  | 2962 → 158.1 (94.7 %)   | 2821.8 → 45 (98.4 %)   |
| 4E   | 6312 → 6313     | 2712 → 13 (99.5 %)  | 2712 → 12 (99.6 %)  | 2427.6 → 2329 (4.1 %)     | 525.4 → 137.4 (73.8 %)  | 477.4 → 62.1 (87.0 %)  |
| 4C   | 17134 → 17135   | 17134 → 35 (99.8 %) | 17134 → 34 (99.8 %) | 4752.8 → 4057.9 (14.6 %)  | 3965.5 → 203.5 (94.9 %) | 3418.8 → 61.5 (98.2 %) |
| 5E   | 9916 → 9917     | 4516 → 17 (99.6 %)  | 4516 → 16 (99.6 %)  | 3893 → 3678.2 (5.5 %)     | 873.6 → 153 (82.5 %)    | 843.8 → 48.5 (94.3 %)  |
| 5C   | 26148 → 26149   | 26148 → 49 (99.8 %) | 26148 → 48 (99.8 %) | 6986.1 → 6773.5 (3.0 %)   | 6272.6 → 257.7 (95.9 %) | 3718.4 → 65.5 (98.2 %) |

### Tiempo hasta la respuesta de la página y del recorrido de selección

| Caso | Apertura activa ms | Mitad ms        | Final ms        | Apertura Histórico ms | Primera global de texto ms | Alta + edición y controles ms |
| ---- | ------------------ | --------------- | --------------- | --------------------- | -------------------------- | ----------------------------- |
| 1E   | 717.7 → 1296.2     | 862.8 → 785.5   | 678.1 → 666.7   | 612 → 599.7           | 1037.7 → 2307              | 6354.9 → 8044.7 (-26.6 %)     |
| 1C   | 766.1 → 934.3      | 820.9 → 737.6   | 808.6 → 648.4   | 560 → 597.7           | 655.2 → 2177.5             | 6352.3 → 7892.2 (-24.2 %)     |
| 2E   | 1050 → 1570.1      | 997.1 → 971     | 1110.2 → 1028.7 | 816.2 → 892.9         | 1831.7 → 2862.2            | 12098.3 → 13917.4 (-15.0 %)   |
| 2C   | 948.6 → 1715.4     | 914.8 → 992.1   | 1075.2 → 951.5  | 677.3 → 940.5         | 954.9 → 3135.7             | 11093.6 → 14019.3 (-26.4 %)   |
| 3E   | 1816.9 → 2016.3    | 1708.1 → 1632.6 | 1519.5 → 1488.6 | 1019 → 1314.4         | 1207.4 → 4211.8            | 12387.5 → 18337.4 (-48.0 %)   |
| 3C   | 1193 → 2210        | 1775.9 → 1520.3 | 2324.3 → 1462.6 | 1507.8 → 1407.5       | 3434.7 → 3946              | 18608.4 → 18630.4 (-0.1 %)    |
| 4E   | 2622.7 → 2765.6    | 3275.8 → 2146.8 | 3000.2 → 1952.8 | 2031.8 → 1841.6       | 3974.2 → 5324.1            | 29546.4 → 29236.9 (1.0 %)     |
| 4C   | 3039.2 → 2781.9    | 3277.3 → 1996.8 | 3422.3 → 2198.7 | 2014.6 → 1975.3       | 4838.3 → 5022.9            | 29802.2 → 29420.8 (1.3 %)     |
| 5E   | 4547.6 → 4508.4    | 4140.1 → 3005.2 | 4180.9 → 2947.7 | 2796.3 → 3027.9       | 4543.1 → 9104.7            | 56982.9 → 55533.1 (2.5 %)     |
| 5C   | 5096.5 → 4776.2    | 4506 → 3359.3   | 4450.6 → 3161.8 | 3002.7 → 2889.5       | 7018.1 → 9016.9            | 56945.8 → 57052.6 (-0.2 %)    |

### Cada operación en los diez casos

| Sonda en diez casos | Documentos                | Llamadas SDK       | Media ms                  | Mediana ms                |
| ------------------- | ------------------------- | ------------------ | ------------------------- | ------------------------- |
| cold                | 96159 → 96169 (+10 docs)  | 294 → 304 (-3.4 %) | 2698.4 → 2924.9 (-8.4 %)  | 1551.1 → 2247.7 (-44.9 %) |
| warm                | 69159 → 204 (99.7 %)      | 287 → 70 (75.6 %)  | 1567 → 153.2 (90.2 %)     | 252.7 → 137.4 (45.6 %)    |
| repeat              | 69159 → 194 (99.7 %)      | 287 → 30 (89.5 %)  | 1220.8 → 58.1 (95.2 %)    | 251.8 → 59.8 (76.3 %)     |
| concurrent2         | 69505 → 550 (99.2 %)      | 287 → 70 (75.6 %)  | 2398.7 → 212.7 (91.1 %)   | 397.3 → 188.3 (52.6 %)    |
| concurrent1         | 69505 → 550 (99.2 %)      | 287 → 70 (75.6 %)  | 2401.8 → 213.5 (91.1 %)   | 395.9 → 194.4 (50.9 %)    |
| admin               | 143208 → 170218 (-18.9 %) | 337 → 354 (-5.0 %) | 2949.5 → 4710.9 (-59.7 %) | 1831.7 → 3946 (-115.4 %)  |
| adminAgain          | 118908 → 446 (99.6 %)     | 309 → 80 (74.1 %)  | 2451.3 → 202.9 (91.7 %)   | 1220.5 → 173.6 (85.8 %)   |
| negative            | 112702 → 90 (99.9 %)      | 271 → 40 (85.2 %)  | 2193.5 → 161.8 (92.6 %)   | 1000.3 → 149.5 (85.1 %)   |
| history             | 19576 → 19586 (-0.1 %)    | 142 → 152 (-7.0 %) | 667 → 1071 (-60.6 %)      | 428.5 → 931 (-117.3 %)    |
| model               | 85265 → 110 (99.9 %)      | 290 → 70 (75.9 %)  | 1984 → 140.9 (92.9 %)     | 1231.2 → 135.1 (89.0 %)   |
| location            | 69505 → 550 (99.2 %)      | 287 → 70 (75.6 %)  | 1463 → 137 (90.6 %)       | 234.4 → 132 (43.7 %)      |
| foreign             | 68995 → 40 (99.9 %)       | 257 → 40 (84.4 %)  | 1419.1 → 103.5 (92.7 %)   | 205.2 → 87.6 (57.3 %)     |
| plate               | 69025 → 70 (99.9 %)       | 287 → 70 (75.6 %)  | 1362.2 → 130.9 (90.4 %)   | 223.2 → 108.8 (51.3 %)    |
| prefix              | 50 → 50 (0.0 %)           | 100 → 100 (0.0 %)  | 574.4 → 685.2 (-19.3 %)   | 439.8 → 553.7 (-25.9 %)   |
| scoped              | 540 → 540 (0.0 %)         | 100 → 100 (0.0 %)  | 490 → 547.9 (-11.8 %)     | 379.1 → 470.5 (-24.1 %)   |
| noareas             | 10 → 10 (0.0 %)           | 10 → 10 (0.0 %)    | 22 → 32.2 (-46.4 %)       | 16.6 → 31.1 (-87.3 %)     |
| revokedScope        | 10 → 10 (0.0 %)           | 10 → 10 (0.0 %)    | 21.1 → 21.1 (0.0 %)       | 17.6 → 20.2 (-14.8 %)     |
| activoFirst         | 670 → 670 (0.0 %)         | 110 → 110 (0.0 %)  | 2179.8 → 2457.4 (-12.7 %) | 1193 → 2016.3 (-69.0 %)   |
| activoMid           | 670 → 670 (0.0 %)         | 110 → 80 (27.3 %)  | 2227.9 → 1714.7 (23.0 %)  | 1708.1 → 1520.3 (11.0 %)  |
| activoLast          | 648 → 648 (0.0 %)         | 110 → 80 (27.3 %)  | 2257 → 1650.8 (26.9 %)    | 1519.5 → 1462.6 (3.7 %)   |
| historicoFirst      | 580 → 580 (0.0 %)         | 60 → 60 (0.0 %)    | 1503.8 → 1548.7 (-3.0 %)  | 1019 → 1314.4 (-29.0 %)   |
| historicoMid        | 580 → 580 (0.0 %)         | 60 → 60 (0.0 %)    | 1344.7 → 1493.6 (-11.1 %) | 920 → 1280.8 (-39.2 %)    |
| historicoLast       | 570 → 570 (0.0 %)         | 60 → 60 (0.0 %)    | 1336.5 → 1473.2 (-10.2 %) | 910.3 → 1306.9 (-43.6 %)  |

La aplicación reduce de dos a una las solicitudes de datos necesarias para abrir sin filtro (50 %). Contando la autorización inicial, pasa de tres a dos (33,3 %). El lote de imágenes es posterior y depende de las filas. El ahorro del conjunto de lecturas internas es distinto del ahorro de solicitudes desde el navegador.

### Evaluación de los objetivos

- Mismos resultados y totales en los 230 pares. La lista de referencia controla orden e identidad y la comprobación exhaustiva de pertenencia controla el corte. Ni la huella ni las cuatro posiciones sustituyen un recorrido navegable de todas las páginas. Se observaron 60 % disponibles, 30 % asignados y 10 % archivados al completar el alta. Tras la edición se verificaron contadores. Se registraron tres movimientos históricos y cuatro operaciones de custodia con transferencias, reintentos y devolución final a versión cinco.
- Se superó el ahorro objetivo del 80 % en la búsqueda con acento y del 30 % de llamadas SDK en el conjunto. El p95 conjunto bajó 36,9 %. Los conteos bajaron de 180 a 120 y la suma de los valores contados de 565 810 a 270 610. El pico máximo del proceso fue de 328 a 291 MiB (11,3 % menos). No se atribuye ahorro de tráfico del JSON de las páginas equivalentes. El protocolo no mide la red entre Firestore y Functions.
- El p95 de la mezcla empeoró en 1E, 1C, 2E, 2C y 3E. Se ven especialmente la primera búsqueda y el aislamiento entre perfiles. La primera global después del operador leyó 18,9 % más documentos en total. La apertura normal activa tardó de media 2 179,8 → 2 457,4 ms con igual número de documentos. La mitad y última página activas mejoraron 23,0 % y 26,9 %. El texto de Histórico no recibe una página previamente cacheada y tiene un viaje de control adicional y paralelismo limitado. En consultas con igual número de lecturas se observó también variación local, incluso en la consulta sin áreas. No hay evidencia de mejora universal en frío. La lectura de una revisión adicional a cambio de evitar la recarga de modelos se concentra en las búsquedas con más de cien referencias.
- El tiempo total del arnés interno de los diez casos, con preparación, comprobaciones y oráculo, bajó de 802 a 694 s. El total con arranque y apagado de emuladores fue de 981,0 s para la base y 892.4 s para la serie final, sin incluir compilación. Se mantienen reservas por referencias más grandes, múltiples sesiones y áreas, red externa y concurrencia real.

### Contraste adicional del primer barrido

Para aislar el efecto de la variabilidad se compararon las implementaciones de inventory-query e inventory-search de `8eb7dca` y `4623de9` en un mismo proceso por tamaño, con el mismo SDK, emulador y datos sintéticos concentrados. Se prepararon los fixtures hasta el paso anterior al alta del último bien de la segunda área, fuera del alcance consultado. Se usó la búsqueda «faro» del perfil limitado en la primera área, con 5 040 y 10 800 bienes activos visibles. Cada ronda actualizó la revisión de esa área antes de las dos consultas y comprobó los IDs y el total contra la lista esperada. Las consultas se alternaron en orden inverso cada ronda.

| Caso | Vuelta inicial base / final ms | Seis rondas siguientes base ms                      | Seis rondas siguientes final ms                     | Media de las seis y variación |
| ---- | ------------------------------ | --------------------------------------------------- | --------------------------------------------------- | ----------------------------- |
| 1C   | 1900,7 / 3477,0                | 1792,2 · 1232,5 · 1240,1 · 1083,6 · 1034,2 · 1014,3 | 1738,3 · 1503,0 · 1155,3 · 1064,1 · 1051,6 · 1164,3 | 1232,8 → 1279,4 ms, +3,8 %    |
| 3C   | 3375,3 / 5566,4                | 2488,5 · 2446,8 · 2490,2 · 2308,6 · 2214,1 · 2239,3 | 2666,0 · 2647,9 · 2414,6 · 2300,0 · 2250,6 · 2281,4 | 2364,6 → 2426,8 ms, +2,6 %    |

En la vuelta inicial el proceso y el emulador recibieron primero la versión final. Se conserva la muestra por separado para no atribuir al código toda la penalización de inicialización. Las seis rondas posteriores quedaron balanceadas en orden y siempre con caché de datos fría. La consulta adicional de control y la compresión introducen trabajo. Esta prueba acota su efecto sin acreditar un SLA. No se restan las muestras iniciales de la batería principal.

### Controles de migración y riesgos residuales

| Elemento                  | Evidencia de esta revisión                                                                                                          | Pendiente                                                                                                                     |
| ------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| CA-05, AUD-DAT-001, DAT-5 | Límites, verificación de exceso y referencias locales.                                                                              | Seis saldos y equivalencias de origen, incluidos inactivos.                                                                   |
| CA-08 y CA-21             | Áreas permitidas, múltiples y vacías, cobertura revocada, cambio de titular, detalle directo, ficha, permisos, totales y agregados. | Revalidar la evidencia institucional para el corte autorizado. No hay exportación ni KPI nuevo.                               |
| CA-09 y CA-16             | Prioridad, claves, tamaño del lote, recuperación, integridad, permisos territoriales y descarte de datos tardíos en regresión.      | Manifiesto de origen, retención, objetos reales y recuperación integral no ensayada. Consulta secundaria fuera de alcance.    |
| CA-19                     | Modelos con cursores, referencias, progresión y concurrencia.                                                                       | Presupuesto por ruta y contraste con saldos de origen.                                                                        |
| AUD-REN-001 y REN-4       | Se midieron búsquedas y se acotó la retención. La primera consulta libre continúa siendo proporcional al alcance.                   | Sin umbrales aprobados de primera fila, frío, percentil, bytes o lecturas. Sin medición institucional hasta la pintura.       |
| AUD-COS-001 y COS-3       | Menos lecturas repetidas, proyecciones y modelo de costos por operación. Persisten filtros posteriores a lecturas por alcance.      | Aprobar presupuesto, contrastar tamaños, tráfico, índices, atribución por módulo y consumo agregado con evidencia autorizada. |
| COS-5                     | Capacidad y GB-mes proyectados por objeto, derivados, operaciones y margen de versiones.                                            | Inventario agregado, política y costo habitual de retención, limpieza y recuperación.                                         |

Los dos P2 continúan abiertos y los tres controles de rendimiento y costos siguen pendientes. Se conserva el total de 13 hallazgos abiertos (5 P1, 5 P2 y 3 P3), cinco cierres técnicos históricos y diez controles por acreditar. No hay autorización para usar otra infraestructura, consultar facturación o resolverlos mediante un cambio de umbral. Las decisiones de Sistemas son fijar objetivos por ruta y perfil, presupuesto y tolerancia a picos, política de retención y fuentes futuras de medición. Si el primer barrido no cumple la meta aprobada, evaluar índices materializados solo con un nuevo contrato de escritura, consistencia, costo y reversión. La etapa 3.8 necesita autorización independiente.

### Reproducción local

Con Node 22, npm 11.13, Java 25 y dependencias de `npm ci`, compilar cada corte con `npm run functions:build`. El primer corte fue `8eb7dca` con una copia externa del arnés nuevo, ajustando exclusivamente rutas de importación. Para repetirlo se pueden incorporar en un directorio de trabajo aislado de esa revisión solo los dos scripts de medición de `4e6c6ea` y compilar las Functions de la base. Repetir en `4623de9` con el mismo equipo, en serie y sin carga deliberada en paralelo. No reutilizar emuladores ni exportaciones. Los casos A y B del procedimiento anterior se conservan, con la comprobación de reutilización reforzada para áreas mayores de 8 000.

```powershell
# Ejecutar con $corte = 'before' en la base y 'final' en la versión optimizada.
$directorio = Join-Path (Split-Path -Parent (Get-Location).Path) 'mediciones-locales'
New-Item -ItemType Directory -Path $directorio -Force | Out-Null
foreach ($caso in '1E','1C','2E','2C','3E','3C','4E','4C','5E','5C') {
  $ruta = Join-Path $directorio "$corte-$caso.log"
  node node_modules/firebase-tools/lib/bin/firebase.js emulators:exec --only firestore --project demo-inventario-tup "node scripts/validate-scale-3-3.mjs $caso" *> $ruta
  if ($LASTEXITCODE) { throw "Revisar $ruta" }
}
# Una vez obtenidos los dos cortes, desde la versión con los analizadores.
node node_modules/firebase-tools/lib/bin/firebase.js emulators:exec --only firestore --project demo-inventario-tup "node scripts/validate-catalog-bounds-3-7.mjs"
node scripts/analyze-scale-3-7.mjs $directorio
node scripts/project-cost-3-7.mjs
```

El analizador valida los finales de las corridas, identidades de página, totales, contadores y resultados de custodia e imágenes. Emite un CSV comparable con el incluido. El pronóstico lee el CSV versionado. Los datos sintéticos cambian el ID del alta en cada corrida. Para la huella se usa el mismo marcador lógico para esa alta. Los tiempos varían con la máquina. Las pruebas masivas son independientes de CI para evitar materializar cientos de miles de registros en cada PR.

### Reversión

Ante discrepancias de alcance, integridad o versiones, detener la promoción. Preparar en una rama nueva la reversión de los incrementos funcionales por orden inverso, comprobar el contrato Angular y Functions, ejecutar la regresión y validar los dos contenidos en GitHub. En una publicación futura autorizada, retirar primero la solicitud integrada del cliente para que un servidor antiguo no reciba el nuevo parámetro. Restaurar consulta y límites anteriores de memoria sin borrar datos ni modificar índices. El campo adicional de revisión es compatible con las lecturas antiguas. Nunca revertir el original ni su generación como parte de un retroceso de código. En esta etapa no hay despliegue que revertir.

## Validación integral y trazabilidad

El corte `4623de9` corresponde a la matriz y al contraste de consultas. El incremento posterior `c613c88` conserva ese código y separa el arranque de bootstrapAuthorization, listAuthorizedUsers y setAuthorizedUserPermissions. El descubrimiento mantiene las 50 funciones. Se conserva el control canónico en el servidor y el mínimo de cero instancias. Tres pruebas abren procesos distintos para comprobar destino, límites y ausencia de servicios pesados. Se ejecutan en paralelo solo comprobaciones independientes de una misma concesión. Se espera cada cambio antes de probar el nuevo permiso.

### Bitácora de incidencias locales

| Corte y alcance en Windows                             | Resultado y tratamiento                                                                                                                                                                                                                                 |
| ------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Primera integración completa, 836,0 s                  | 110/115. Excedieron sus límites el acceso canónico, dos inspecciones de proceso y AUT-017. Una conexión se reinició.                                                                                                                                    |
| Repetición aislada, 737 s                              | 113/115. Persistieron las dos pruebas de autorización. Se investigó antes de continuar.                                                                                                                                                                 |
| Solapamiento de comprobaciones independientes, 713,8 s | 114/115. Continuó el exceso de 15 s en el caso de administrador. Se aisló la carga de los tres destinos.                                                                                                                                                |
| Control focal de procesos nuevos, 50,7 s               | Tres inspecciones aprobadas en 1,67–1,70 s cada una. Los dos recorridos en emuladores recién iniciados aún sobrepasaron 15 y 20 s. Los 49 casos fuera del filtro no cuentan como aprobados.                                                             |
| Nueve archivos con los nuevos destinos, 424,3 s        | 117/118. Autorización aprobada. ECONNRESET en la primera llamada anónima de Categorías después de varias inspecciones síncronas. Se reemplazó la espera bloqueante por procesos asíncronos para permitir el manejo de conexiones durante la inspección. |
| Nueve archivos sobre emuladores en ejecución, 354,4 s  | 118/118 en la revisión final. Se usó el comando Vitest de test:emulators con los mismos nueve archivos, sin paralelismo de archivos y con `--retry=0`. No se reenvían solicitudes fallidas ni se aumentaron los tiempos de espera.                      |

La carga inicial de los procesos de Functions en esta laptop llegó a 9–11 s por trabajador. El pase local con servicios ya iniciados no acredita un arranque nuevo reproducible en Windows. Queda como riesgo de entorno. Para distinguirlo de los efectos del cambio funcional se exige además la suite sobre un entorno nuevo de Actions, sin omisiones, reintentos ni fallos ocultos.

### Resultado local por control

- Instalación con `npm ci --prefer-offline --no-audit` en la raíz con workspace, 187,0 s. Auditorías separadas, 35,2 s en conjunto. Seis combinaciones con `npm audit --json --audit-level=high`, incluidas las variantes `--omit=dev` de raíz, workspace y Functions independiente. Cero altas o críticas y cero avisos de ejecución. El árbol completo de raíz conserva siete moderadas y una baja de herramientas. No se modificaron dependencias ni archivos de bloqueo.
- Lint de Angular y Functions y control visual, 79,8 s y 42,8 s tras el aislamiento. Angular 239/239 en 75,4 s. Functions 112/112 en 21,2 s y 4,5 s en la revisión final. Los 118 casos separados por diseño en la ejecución unitaria se acreditan únicamente en integración. Compilaciones Angular ordinaria y staging en 36,8 y 41,3 s, sin publicar. Functions se recompiló en 11,0 s.
- Chromium con `--retries=0`, 43/43 tanto en la primera pasada (481,1 s) como en la revisión con los nuevos destinos (240,8 s). ACT-023, revocación, asignación y devolución, agenda, Responsivas y CAL-002 E1605 R4-15 en intento cero. En la segunda pasada el clic hasta la primera fila inicial/repetida tomó 215/88 ms en Categorías, 256/86 en Fabricantes, 395/200 en Modelos y 325/150 en Campus. Muestras puntuales de navegador con servicios locales ya levantados. No permiten atribuir la diferencia de duración de Playwright a un solo cambio.
- El control inicial de formato, clasificador, enlaces y trazabilidad llevó 108,1 s. Se repitió sobre la documentación consolidada. El clasificador aporta ocho pruebas y los contratos y permisos otras ocho. La traza exige 258 de 258 obligatorios dentro de 449 inventariados. Se verificó también `git diff --check` contra la base de la rama.
- El total verificado en la ruta completa es de 528 casos distintos frente a 520. Se agregan tres de límites, expiración y concurrencia de caché, uno Angular de listado y áreas, uno de integración de sesiones, cobertura y revisiones de modelos y tres de aislamiento por destino. El refuerzo de ACT-023 en navegador no se cuenta como un caso adicional. Las pruebas masivas y el contraste de fronteras se ejecutan fuera de CI y quedan excluidos del total.

## Cierre técnico del incremento · 23 de diciembre de 2026

Se completaron las siete subetapas de ingeniería con evidencia local y cuatro ejecuciones integrales de GitHub Actions. El cierre se limita al incremento de código, medición y documentación. Quedan pendientes las acreditaciones y decisiones de la tabla de controles. La instalación en Firebase no forma parte de este corte.

| Paso                                                                                       | SHA validado                             | GitHub Actions                                                                                    | Duración aprox. de la bitácora | Resultado          |
| ------------------------------------------------------------------------------------------ | ---------------------------------------- | ------------------------------------------------------------------------------------------------- | ------------------------------ | ------------------ |
| [PR #197](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/197) a desarrollo | 4ce1aac50c14041e4f25183512d15d18bd55c2c6 | [51413326081](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/51413326081) | 508 s                          | 528/528, intento 1 |
| Push de desarrollo                                                                         | 8962be4ebf26ea33b23d282380f6ce1858b29ce4 | [51415220711](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/51415220711) | 477 s                          | 528/528, intento 1 |
| [PR #198](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/198) a main       | 8962be4ebf26ea33b23d282380f6ce1858b29ce4 | [51417089498](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/51417089498) | 482 s                          | 528/528, intento 1 |
| Push de main                                                                               | dfd37fb5d5c374aec1928f393d2a55c276d1dd01 | [51418848754](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/51418848754) | 502 s                          | 528/528, intento 1 |

Las duraciones se calcularon desde la primera hasta la última marca de cada bitácora, sin la espera de asignación. Las cuatro ejecuciones completas aprobaron 528 casos distintos cada una, incluyendo los 118 de integración con emuladores nuevos y los 43 de Chromium. Se verificaron recuperación, colas vacías, generaciones, originales, operación individual y concurrencia en Storage, emisión única e historia de custodia de CAL-002. No hubo reejecuciones ni pruebas inestables. La validación local final de formato, clasificación, enlaces y traza tomó 34,1 s con 712 enlaces y 258 de 258 criterios obligatorios verificados. GitHub advierte de la obsolescencia de setup-java v4 y de acciones v4 que declaran Node 20 y se ejecutan con Node 24. No se cambió el workflow ni la versión de Node del proyecto.

En la integración técnica los 74 archivos coinciden con la rama revisada y los dos commits integrados comparten el árbol `3951c460fee3f14b4e83d8a4dce20f9133ed1ec5`. Se sincronizaron las ramas por avance rápido. Se verificaron las diferencias con la base, integridad de ambos lockfiles y ausencia de cambios de infraestructura o automatizaciones. El único workflow activo es Validación continua.

Se mantienen la reserva de arranque local en Windows y los aumentos de latencia fría documentados. El ahorro en la repetición no garantiza el tiempo de primera fila ni costo cero. AUD-REN-001 y AUD-COS-001 conservan prioridad P2 y siguen abiertos. Se mantiene 3.2 cerrada administrativamente y el módulo de respaldos para la versión 2.0. La etapa 3.8 y las posteriores requieren autorización independiente.
