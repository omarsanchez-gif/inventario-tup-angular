# Uso local del mecanismo de Categorías · 4.2

[Seguimiento y condiciones de carga](etapa-4-2-categorias-local.md) · [Especificación](../modulo-categorias/spec.md) · [Pruebas](../modulo-categorias/pruebas.md)

## Límites

La incorporación del lote A ya terminó y su permiso venció. Este manual documenta el procedimiento histórico y las pruebas locales. La versión integrada tiene otra base Git. No reutilizar el acta, el manifiesto o las huellas históricas para una nueva operación. El proyecto no invoca esta CLI en instalación, compilación ni CI. Solo las pruebas sintéticas usan el emulador.

El núcleo local valida huellas, revisión, identidad, vigencia y comprobantes. El único adaptador implementado es Categorías para el lote A. No es un servicio desplegable. El flujo operativo de altas sigue usando su callable. La herramienta trabaja con archivos privados externos y usa la sesión técnica local únicamente en los modos remotos. El único proyecto remoto admitido es `inventario-stg`, con base `(default)` y alias staging comprobado. Simular no importa el cliente de destino.

La decisión institucional y las pruebas de recuperación se revisan fuera de la herramienta. Comprobar hashes detecta cambios respecto de las referencias custodiadas. No certifica la autenticidad del aprobador ni prueba por sí mismo la validez de los documentos. El operador no debe generar su propia aprobación a partir de la simulación.

## Preparación y lectura

Usar Node 22 desde la raíz y el entorno de herramientas del proyecto. Compilar Functions localmente para disponer del normalizador vigente. Mantener el corte SQL, la proyección, la matriz, las evidencias y los registros fuera de Git y CI. El laboratorio separado entrega únicamente la proyección de categorías y conteos mínimos. No pasarle credenciales. La CLI no interpreta SQL.

En PowerShell, definir `$privado` como directorio privado preexistente, `$matriz` y `$origen` como archivos de la conciliación y la proyección verificada, y `$original` como huella de la versión aprobada de la propuesta. Fuera de producción, bajo el alcance vigente, preparar una vez y conservar la salida. Nunca reconstruir ID a partir de cantidades.

```powershell
npm.cmd run functions:build
$cli = 'scripts/migracion/cli.mjs'
$plan = node $cli prepare --module categorias --dir $privado --matrix $matriz --source $origen --original $original | ConvertFrom-Json
$entrada = @('--module','categorias','--dir',$privado,'--manifest',$plan.file,'--fingerprint',$plan.fingerprint)
node $cli @entrada
$destino = @('--project','inventario-stg','--database','(default)')
node $cli verify @entrada @destino
```

Para reanudar se reutilizan el archivo y la huella custodiada sin volver a preparar. La matriz conserva versión, huella, destino y las 165 filas. La proyección conserva el SHA-256 anterior y posterior del ZIP y la lista de categorías de la sesión privada. Validar cada literal, nota, ID, normalización y exclusión. El mandato posterior fija la política desactivada en todas las altas. `prepare` genera una asignación determinista de ID y se niega a sustituir un archivo. La clave de reserva es el SHA-256 del nombre normalizado por Functions.

El modo predeterminado `simulate` construye el saldo en memoria y vuelve a cotejarlo. `verify` comprueba identidad y servicios, lee ambas colecciones y guarda la lectura, el dictamen y la simulación sobre ella. Las huellas de la proyección inicial y de una lectura completa tienen campos diferentes. El cotejo usa ID, datos y revisión de cada documento previo. Las bitácoras anexan archivos nuevos. No se imprimen tokens ni documentos completos.

## Aplicación, pérdida de respuesta y retorno

Los modos `apply` y `resume` requieren los mismos argumentos del cotejo, junto con `--confirm` igual a la huella del manifiesto, `--approval` con la ruta del acta privada vigente y `--seal` con su huella custodiada independientemente. Este instructivo no habilita una escritura. Antes de continuar, exigir [todos los controles](procedimiento-incremental.md), incluida la ventana de exclusión de operaciones ajenas. La transacción no bloquea otras herramientas antes o después de su ejecución.

- El acta incluye `project`, `database`, `module`, `fingerprint`, `responsible`, `identity` (SHA-256 del correo verificado), `from`, `until` en ISO 8601, `recoveryPoint` y `controls`. La vigencia no puede superar la del lote ni la intervención autorizada.
- En `controls` son obligatorios `CA-12`, `CA-19`, `CA-18`, `CA-23`, `CA-24`, `aislamiento`, `retorno` y `autorizacion`. Cada uno consigna aceptación expresa en `accepted`, referencia en `reference`, nombre de archivo en la misma carpeta en `file` y huella de bytes en `sha256`. El sello del acta y la huella del cuerpo del manifiesto usan JSON UTF-8 compacto con propiedades ordenadas recursivamente y listas en su orden original.
- La revisión incluye HEAD y huellas de los archivos del ejecutor, validador compilado, fuentes de validación y persistencia y lockfile. Se exige el mismo código. El manifiesto fija también Hosting, revisión de consulta y categoría protegida.
- La unidad de incorporación consta de 115 pares en una sola transacción con lecturas previas y 230 creaciones condicionadas a inexistencia. No hay ruta de actualización o borrado. Si el saldo se aparta del inicial o del resultado íntegro, detener. Si se pierde la respuesta, leer de nuevo. Si la lectura falla, ejecutar `verify` antes de valorar `resume`. Con saldo final íntegro se omite toda escritura. Una edición posterior, par ausente o reserva diferente bloquea el intento.
- Tras el resultado, usar `verify` en proceso independiente, cotejar el listado y conservar la bitácora de verificación. `return-plan` requiere además `--receipt` con el registro posterior verificado del mismo lote. Solo prepara ID y precondiciones de revisión. Se deben revisar dependencias y obtener autorización de retorno separada antes de cualquier reversión real. Las eliminaciones de prueba solo existen en el archivo de pruebas para el emulador de demostración.

## Validación aislada

Usar el perfil local aislado, Java 25 y Emulator Suite con datos sintéticos. No apuntar a un emulador compartido. La prueba reinicia exclusivamente la base local de demostración.

```powershell
node_modules/.bin/firebase.cmd emulators:exec --only firestore --project demo-inventario-tup 'node --test scripts/migracion/pruebas.mjs && node node_modules/vitest/vitest.mjs run functions/src/categories-firestore.spec.ts'
```
