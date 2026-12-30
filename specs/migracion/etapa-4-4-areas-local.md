# 4.4 Áreas

## Cierre oficial del 29 de diciembre de 2026

Se cumplió la aceptación condicionada de Coordinación de Sistemas para staging. La vigencia original caducó sin escrituras. Se cotejaron las versiones del destino y las huellas. Sistemas confirmó el nuevo intervalo exclusivo y su huella. Solo cambiaron las fechas del manifiesto. Se renovó la prueba de recuperación específica y se registraron el acta y el sello antes de operar. La ventana terminó tras la verificación y no permite otra carga.

- De 35 ubicaciones, cuatro bajas permanecen históricas. Las 31 vigentes corresponden a 29 áreas tras consolidar tres referencias de una misma sede. Se mantuvieron las dos identidades previas con sus reservas, notas, estado y versiones. Las 57 excepciones sin ubicación, incluidas 14 con custodia personal, no recibieron área.
- Una transacción creó 27 áreas y sus 27 reservas. Actualizó únicamente los dos contadores de Campus y sus fechas por versión. TUP pasó de 2 a 17 y FCS de 0 a 12. Se comprobaron 29 áreas y 29 reservas. El catálogo conserva 471 plazas libres. Las dos lecturas independientes arrojaron la misma huella y la repetición propuso cero altas y cero cambios de contador.
- Las 29 filas activas coincidieron en tres páginas, al recargar y al volver desde Campus. Los filtros de ambas sedes, los homónimos y las coordinaciones independientes coincidieron con la matriz. La interfaz mostró ambos contadores correctos sin reconciliación manual.
- Se cotejaron 24 grupos protegidos. No se observaron cambios de negocio, roles, permisos ni coberturas. Las métricas registraron 54 creaciones, ocho actualizaciones y cero eliminaciones. Dos actualizaciones corresponden a Campus. Seis coinciden temporalmente con marcas automáticas de último acceso en un perfil durante la navegación. Las 13 solicitudes de aplicación observadas fueron de autorización o lectura. No se atribuye cada petición a una identidad.
- CA-19 particular quedó dentro del presupuesto estimado de 0,01 USD. Se comprobaron las protecciones del lote para CA-18, CA-23 y CA-24. La recuperación integral de CA-12 sigue pendiente. El plan de retorno quedó sin ejecutar y requiere otro mandato. El cierre de datos fue anterior a la integración en Git y no incluyó despliegues. El expediente privado y sus huellas permanecen fuera de Git. Al cierre de Áreas, Snipe-IT conservaba la operación exclusiva y 4.5 aún no se había iniciado. Véase el [estado posterior](../estado-actual.md).

## Manual del adaptador

1. Partir del SHA revisado, con Node 22, Java 25 y dependencias fijadas. Compilar los validadores con `npm run functions:build`. Los ensayos automatizados necesitan un emulador Firestore efímero vacío exclusivo de `demo-inventario-tup` en 127.0.0.1. Las pruebas reinician esa base. No compartir el puerto con otros ensayos. Desde la raíz, en PowerShell, ejecutar la regresión conjunta en un entorno sin credenciales reales.

   ```powershell
   npm.cmd exec --offline -- firebase emulators:exec --project demo-inventario-tup --only firestore "node --test --test-concurrency=1 scripts/migracion/pruebas.mjs scripts/migracion/pruebas-fabricantes.mjs scripts/migracion/pruebas-lote-fabricantes.mjs scripts/migracion/pruebas-areas.mjs scripts/migracion/pruebas-lote-areas.mjs"
   ```

2. Para un ensayo autorizado, [simulate](../../scripts/migracion/areas.mjs) concilia por sede. [prepare](../../scripts/migracion/lote-areas.mjs) recibe el estado completo, propuestas resueltas y alcance. El adaptador de este corte exige dos vínculos y 27 altas. No es un importador arbitrario. La evidencia se conserva en un directorio privado fuera del clon. El manifiesto contiene revisiones y huellas, nunca valores de credenciales.
3. Con un manifiesto sintético de la revisión actual, la acción predeterminada solo proyecta. Las variables siguientes representan rutas externas de ensayo y la huella esperada comprobada por separado.

   ```powershell
   node --no-experimental-fetch scripts/migracion/cli.mjs --module areas --dir $expediente --manifest $manifiesto --fingerprint $huella
   ```

4. Registrar el saldo y repetir sin cambios. Las operaciones reales exigen el [procedimiento incremental](procedimiento-incremental.md), mandato distinto, proyecto y base explícitos, identidad, consentimiento exacto, sello independiente y ventana vigente. El acta anterior caducó. La aplicación o reanudación coteja versiones y detiene cualquier divergencia. La verificación es de lectura y la propuesta de retorno requiere su recibo. No ejecuta eliminaciones.
5. La [regresión de integración](../modulo-areas/pruebas.md) emplea datos ficticios. El expediente de cierre conserva en privado la equivalencia de la sala, las dos identidades originales y los resultados por ubicación. La publicación solo incorpora resultados agregados.

## Mandato puntual posterior al ensayo · 28 de diciembre de 2026

Sistemas definió siete equivalencias vinculantes para esta intervención. Mantener las dos identidades existentes y sus reservas sin alias, cambios de permisos ni cambio de nombre. La equivalencia semántica se conserva solo en la matriz privada. Las ubicaciones pendientes del ensayo ya tienen sede y se ratificaron los homónimos y divisiones independientes. El alcance de la propuesta definitiva es de 27 áreas y 27 claves, con dos actualizaciones parciales de Campus. El saldo esperado asciende a 29 sobre 500. No se alteran relaciones de bienes o usuarios ni las excepciones territoriales.

La autorización de carga requiere verificar previamente la huella exacta con Sistemas, el acta y el sello independiente. La nueva excepción solo difiere CA-12 integral para este lote en staging. Exige copia cifrada, restauración aislada y prueba de retorno de los dos contadores. El tope para CA-19 es 0,01 USD. CA-18/23/24 exigen protección de preexistentes, aislamiento y verificación antes y después. La ventana caduca al completar o suspender. Ningún control general se declara satisfecho por esta intervención.

El ejecutor local simula por defecto. En la única transacción autorizable se releen los cuatro conjuntos completos, se valida la cuenta de áreas incluidas inactivas y se crean los pares con condición de inexistencia. Solo se actualizan cantidadAreas y la fecha de actualización de cada Campus por versión. Ante pérdida de respuesta, conciliar primero. Un estado posterior íntegro debe producir cero cambios. Cualquier diferencia detiene el proceso. Retorno real con autorización aparte. Sin despliegue ni publicación.

## Antecedente · Simulación inicial

### Autorización y límites

El 28 de diciembre de 2026, tras ambas integraciones verificadas de 4.3, Sistemas autorizó esta excepción autónoma para la proyección mínima del respaldo, cotejo directo de solo lectura y simulación aislada. Se difirieron CA-12 y CA-19 exclusivamente para este ensayo. Ambos siguen abiertos y deben revisarse antes de cualquier propuesta de escritura. La excepción termina con la entrega o al cambiar el origen, alcance o destino. No extiende permisos anteriores ni sustituye el [procedimiento incremental](procedimiento-incremental.md) o ADR-013.

Sin intervención sobre el destino. El retorno consiste en descartar la proyección local. No se abrió la aplicación. No se modifican usuarios, custodias, reservas, contadores, historial ni coberturas. Las copias, huellas, equivalencias por identidad, nombres e informe se conservan en el expediente privado fuera de Git. La operación permanece en origen. Quedan fuera la carga, el cierre de Áreas y Modelos.

### Contrato y resultado

[DEC-MIG-004/005](decisiones-pendientes.md), [CA-15](criterios-aceptacion.md) y [equivalencias](matriz-equivalencias.md) exigen validar por identidad y sede. Las raíces de Campus equivalentes aportan referencias a una sola general por sede acreditada. Nunca completar adscripción a partir del custodio o de la ubicación física. Conservar por separado la predeterminada, la actual, el destino y los eventos. No trasladar permisos al resolver una equivalencia.

El [adaptador en memoria](../../scripts/migracion/areas.mjs) usa el núcleo integrado, el validador compilado y la clave normalizada por Campus. Comprueba ambos catálogos y sus reservas, las referencias de Campus y los contadores antes y después. El catálogo cuenta activas e inactivas, excluye bajas y aplica el límite de Functions. Los homónimos de Campus distintos se conservan. Una reserva ajena o un contador inconsistente detienen el ensayo. No se habilita ninguna operación remota.

Se conciliaron 35 ubicaciones, 31 vigentes y cuatro bajas. Cuatro referencias de Campus representan dos sedes. El ensayo propone 25 altas, una con sede a ratificar, y un vínculo, con tres ubicaciones pendientes. Se preservan dos áreas previas. Saldo proyectado de 27 sobre 500, repetición sin altas. Las 57 excepciones sin ubicación permanecen restringidas. La revisión territorial y la autorización de cualquier cambio siguen en manos de Sistemas.
