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
