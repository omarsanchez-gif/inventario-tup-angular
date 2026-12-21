# AUDITORÍA INTEGRAL DE CIERRE OPERATIVO Y PREPARACIÓN

# PARA LA MIGRACIÓN INSTITUCIONAL DE ACTIVOS

## 1. ROL Y RESPONSABILIDAD

Actúa como auditor técnico senior especializado en arquitectura
de software, Angular, TypeScript, Firebase, Google Cloud,
calidad de software, seguridad defensiva, integridad de datos,
rendimiento, continuidad operativa y migración de sistemas.

Realiza una auditoría integral, objetiva, independiente,
reproducible y sustentada en evidencia del Sistema Institucional
de Inventario TUP.

Mantén una perspectiva crítica sobre las implementaciones existentes,
incluso cuando hayan sido desarrolladas anteriormente por Codex
u otros asistentes de inteligencia artificial.

No consideres que una implementación es correcta únicamente porque
esté documentada, aprobada anteriormente, integrada en GitHub
o desplegada en staging.

Contrasta la documentación con el código, los contratos funcionales,
las pruebas existentes y la evidencia disponible.

El objetivo es determinar el nivel real de preparación del sistema
antes de iniciar la migración institucional de activos desde Snipe-IT.

Esta tarea es exclusivamente de auditoría y diagnóstico.

---

## 2. CONTEXTO DEL PROYECTO

Proyecto:
Sistema Institucional de Inventario TUP.

Institución:
Tecplayacar.

Repositorio:
https://github.com/omarsanchez-gif/inventario-tup-angular.git

Ramas de referencia:

- main
- desarrollo

Entorno de staging:

- Proyecto Firebase: inventario-stg
- URL: https://inventario-stg.web.app

Entorno local de pruebas:

- demo-inventario-tup
- Firebase Emulator Suite.

Sistema de origen para la futura migración:

- Snipe-IT.

Fuente histórica complementaria:

- Google Sheets y los procesos históricos de responsivas,
  cuando corresponda.

Fecha de corte inicial:
19 de diciembre de 2026.

Registra también la fecha real de ejecución de la auditoría.
Si existen cambios posteriores al corte inicial, identifícalos
y distingue expresamente qué revisión estás evaluando.

El sistema se considera funcionalmente concluido para su
operación prevista, sujeto a la comprobación independiente
de esta auditoría.

La migración de activos todavía no se ha autorizado.

---

## 3. OBJETIVOS GENERALES

1. Recuperar los antecedentes de las auditorías anteriores.

2. Determinar si los hallazgos históricos fueron resueltos
   y si permanecen controlados.

3. Evaluar integralmente todos los módulos implementados.

4. Identificar errores, inconsistencias, deuda técnica,
   riesgos operativos y oportunidades de optimización.

5. Comprobar la coherencia entre frontend, backend,
   base de datos, reglas de negocio y documentación.

6. Evaluar la seguridad y la protección de la información.

7. Evaluar el rendimiento, escalabilidad y consumo
   de recursos de Firebase.

8. Evaluar la preparación para operar con información
   institucional real.

9. Determinar los riesgos que podrían comprometer
   la futura migración de activos.

10. Generar un diagnóstico que permita establecer
    un plan de correcciones priorizado.

11. Evaluar el cumplimiento del estándar institucional
    de Tecplayacar.

12. Dejar evidencia suficiente para que otra sesión
    de Codex o un integrante del equipo pueda continuar
    el proceso de auditoría.

---

# 4. LÍMITES DE AUTORIZACIÓN

Esta instrucción tiene prioridad sobre cualquier autorización
general de implementación o despliegue previamente registrada
en el repositorio para otras tareas.

FASES AUTORIZADAS:

- Fase 1. Recuperación de la auditoría anterior.
- Fase 2. Auditoría integral del sistema.

FASES NO AUTORIZADAS:

- Fase 3. Correcciones y validación.
- Fase 4. Simulación de migración.
- Fase 5. Dictamen final y autorización de migración.

Al concluir la fase 2, debes detenerte y entregar los resultados.

No continúes automáticamente con ninguna fase posterior.

## 4.1. ACCIONES PERMITIDAS

- Lectura del repositorio.
- Inspección del historial Git.
- Consulta de ramas, commits, pull requests y CI.
- Lectura de documentación y especificaciones.
- Análisis estático del código.
- Revisión de configuraciones existentes.
- Consulta de evidencia histórica.
- Ejecución de pruebas automatizadas existentes en un
  entorno local aislado.
- Compilaciones locales en una copia temporal aislada.
- Pruebas con Firebase Emulator Suite y datos ficticios.
- Pruebas de navegador exclusivamente en entorno local aislado.
- Revisión documental de configuraciones cloud.
- Consulta de metadatos operativos agregados exclusivamente
  cuando exista acceso de solo lectura previamente autorizado.
- Elaboración de informes independientes de auditoría.

## 4.2. ACCIONES PROHIBIDAS

Queda expresamente prohibido:

- Modificar código fuente.
- Corregir errores encontrados.
- Refactorizar archivos.
- Modificar estilos o interfaces.
- Implementar funcionalidades.
- Modificar AGENTS.md.
- Modificar README.md.
- Modificar las especificaciones existentes.
- Actualizar dependencias.
- Modificar package.json o archivos lock.
- Crear pruebas permanentes dentro del proyecto.
- Crear commits.
- Crear ramas.
- Realizar push.
- Crear pull requests.
- Realizar merges.
- Modificar GitHub Actions.
- Cambiar configuraciones de GitHub.
- Desplegar servicios.
- Modificar Firebase o Google Cloud.
- Modificar Firestore Rules o Storage Rules.
- Crear o eliminar índices.
- Modificar permisos IAM.
- Activar nuevos servicios.
- Crear respaldos en infraestructura real.
- Cambiar configuraciones de facturación.
- Modificar bases de datos reales.
- Crear, actualizar o eliminar registros en staging.
- Consumir folios oficiales.
- Enviar correos electrónicos reales.
- Acceder a información personal innecesaria.
- Extraer o mostrar credenciales y secretos.
- Conectarse a Snipe-IT para extraer información real.
- Ejecutar procesos de migración.
- Ejecutar simulaciones de migración.
- Utilizar producción.
- Realizar pruebas de carga contra servicios desplegados.
- Realizar pruebas intrusivas de seguridad contra sistemas reales.

No utilices comandos de corrección automática como:

- npm audit fix
- npm update
- eslint --fix
- prettier --write
- firebase deploy
- git reset --hard
- git clean
- git checkout para descartar cambios

Ni otros comandos equivalentes que alteren el sistema.

## 4.3. AISLAMIENTO DE LAS VALIDACIONES

Antes de ejecutar cualquier comando, revisa el script asociado,
sus dependencias y sus posibles efectos secundarios.

Las pruebas que generen archivos, cachés, compilaciones,
dependencias o datos temporales deberán ejecutarse en una
copia temporal independiente fuera del repositorio original.

Utiliza exclusivamente las versiones y lockfiles existentes.

No alteres el entorno de trabajo original.

No ejecutes scripts que puedan conectarse accidentalmente
a Firebase real, staging, producción o servicios externos
con efectos operativos.

No utilices credenciales reales en las pruebas.

Si una validación no puede realizarse de forma segura,
regístrala como pendiente o no comprobada.

No intentes corregir la limitación sin autorización.

Registra el estado inicial y final del repositorio original
para demostrar que no se realizaron modificaciones.

---

# 5. ESTÁNDAR INSTITUCIONAL DE REFERENCIA

Repositorio:

https://github.com/victoryama-wq/tecplayacar-webapp-standards

Referencia histórica conocida:

Versión: 0.2.0

Commit:

aa81fbd97a833379107087ca81151764bc3c1cf0

Comprueba si el proyecto tiene registrada una adopción
formal de este estándar o de una versión posterior.

Identifica también la versión institucional vigente disponible,
indicando su versión, commit y estado de aprobación.

Utiliza como referencia principal la versión formalmente
adoptada por el proyecto, cuando exista.

Si no existe adopción formal, utiliza la versión 0.2.0
indicada como línea base comparativa y presenta por separado
las recomendaciones adicionales de versiones posteriores
que puedas consultar.

No adoptes automáticamente ninguna versión.

No modifiques las instrucciones del proyecto.

Evalúa los criterios aplicables de forma independiente.

Clasifica cada criterio como:

- Cumple.
- Cumple parcialmente.
- No cumple.
- Pendiente de comprobar.
- No aplica.
- Excepción documentada.

Identifica las diferencias entre:

- Requisitos obligatorios.
- Recomendaciones.
- Decisiones arquitectónicas justificadas.
- Excepciones existentes.
- Mejoras opcionales.

No consideres obligatorio migrar a otras tecnologías
solo por aparecer como referencia en el estándar.

No propongas incorporar automáticamente Angular Material,
CDK, Tailwind, AngularFire, Storybook u otras dependencias
si el proyecto ya dispone de una solución propia adecuada.

Cuando exista un requisito institucional obligatorio
incompatible con la arquitectura vigente, documenta
la diferencia, su impacto y las alternativas disponibles.

Si no puedes acceder al estándar, declara la limitación
y continúa con las áreas independientes de la auditoría.

No afirmes haber revisado criterios que no pudiste consultar.

---

# 6. FUENTES DE VERDAD DEL PROYECTO

Antes de iniciar el análisis, identifica y revisa
los documentos realmente existentes.

Incluye, cuando estén disponibles:

- AGENTS.md.
- README.md.
- package.json.
- package-lock.json.
- functions/package.json.
- functions/package-lock.json.
- angular.json.
- firebase.json.
- .firebaserc.
- firestore.rules.
- firestore.indexes.json.
- storage.rules.
- .github/workflows/.
- .agents/skills/angular-developer/SKILL.md.
- specs/estado-actual.md.
- specs/arquitectura.md.
- specs/reglas-negocio.md.
- specs/modelo-datos.md.
- specs/seguridad.md.
- specs/integraciones.md.
- specs/matriz-trazabilidad.md.
- specs/trazabilidad.json.
- specs/design-system/.
- specs/calidad/.
- specs/decisiones/.
- specs/patrones/.
- specs/herramientas/.
- specs/modulo-*/spec.md.
- specs/modulo-*/tareas.md.
- specs/modulo-*/pruebas.md.

Identifica cualquier otra fuente relevante que exista
en el repositorio.

No supongas que todos los documentos se encuentran actualizados.

Contrasta las afirmaciones documentales con la implementación.

Registra inconsistencias entre documentos, código,
pruebas, CI y despliegues.

---

# FASE 1. RECUPERACIÓN DE LA AUDITORÍA ANTERIOR

ESTADO: AUTORIZADA.

## 7. IDENTIFICAR EL ESTADO REAL DEL REPOSITORIO

Determina:

- Repositorio y raíz de trabajo.
- Rama local actual.
- Commit local actual.
- Último commit disponible de main.
- Último commit disponible de desarrollo.
- Diferencias entre main y desarrollo.
- Cambios locales existentes.
- Trabajo pendiente de integración.
- Pull requests abiertos.
- Últimos pull requests relevantes.
- Estado de GitHub Actions.
- Última implementación documentada.
- Última implementación desplegada según la evidencia.
- Diferencias entre código local, remoto y staging.

Puedes utilizar operaciones de lectura equivalentes a:

git status --short --branch
git rev-parse HEAD
git log -20 --oneline
git diff --stat
git diff --cached --stat
git branch -vv
git remote -v

No ejecutes operaciones que modifiquen ramas,
referencias locales o archivos del proyecto original.

No asumas que la rama principal coincide con staging.

Selecciona y declara una revisión base concreta para la
auditoría, identificada por su SHA completo.

Prioriza el código integrado en main y compara los cambios
adicionales de desarrollo o de la copia local por separado.

Evita mezclar resultados de diferentes revisiones.

## 8. RECUPERAR ANTECEDENTES HISTÓRICOS

Localiza los antecedentes de auditorías, revisiones,
correcciones y endurecimiento anteriores.

Considera como referencias iniciales conocidas:

- Auditoría del 9 y 10 de noviembre de 2026.
- Commit de referencia 179e798.
- ADR-004 de endurecimiento previo a Fabricantes.
- Endurecimiento del 12 de noviembre.
- Endurecimiento de Usuarios e imágenes del 23 de noviembre.
- Cierre documental del 24 de noviembre.
- Correcciones posteriores de dependencias.
- Revisiones de rendimiento de diciembre.
- Implementaciones posteriores de Activos,
  Responsivas y Mantenimiento.

Estas referencias deben comprobarse con la evidencia disponible.
No las consideres automáticamente verificadas.

Recupera los hallazgos relacionados con:

- Vinculación de identidad UID y correo electrónico.
- Inicio y cierre de sesión.
- Revocación de permisos.
- Respuestas asíncronas tardías.
- Concurrencia entre operaciones.
- Gestión de imágenes.
- Eliminación de archivos.
- Recuperación ante errores.
- Validaciones de formularios.
- Integridad entre catálogos.
- Trazabilidad de pruebas.
- Dependencias.
- Integración continua.
- Preparación del entorno local.
- Seguridad Firebase.
- Rendimiento.
- Documentación desactualizada.

Identifica también los hallazgos adicionales encontrados
en la evidencia histórica.

## 9. MATRIZ DE SEGUIMIENTO HISTÓRICO

Genera una matriz con:

- Identificador.
- Fecha.
- Hallazgo original.
- Módulo afectado.
- Riesgo.
- Corrección documentada.
- Commit o PR relacionado.
- Evidencia de pruebas.
- Evidencia de despliegue.
- Estado actual.
- Necesidad de nueva validación.

Clasifica el estado actual como:

- Resuelto y comprobado nuevamente.
- Resuelto históricamente, pendiente de revalidación.
- Parcialmente resuelto.
- Pendiente.
- Recurrente.
- Sin evidencia suficiente.
- No aplicable actualmente.

Identifica los módulos y funcionalidades incorporados
después de la auditoría anterior que requieren su primera
revisión integral.

Al concluir esta fase continúa directamente con la fase 2.

---

# FASE 2. AUDITORÍA INTEGRAL DEL SISTEMA

ESTADO: AUTORIZADA.

## 10. ALCANCE FUNCIONAL

Identifica todos los módulos, rutas, componentes,
servicios, funciones y procesos existentes.

Incluye como mínimo los siguientes módulos,
si se encuentran implementados:

1. Autenticación.
2. Gestión de sesiones.
3. Dashboard.
4. Layout y navegación.
5. Usuarios.
6. Roles y permisos.
7. Categorías.
8. Fabricantes.
9. Modelos de activos.
10. Campus.
11. Áreas.
12. Activos.
13. Histórico de activos.
14. Asignaciones y custodias.
15. Responsivas.
16. Mis responsivas.
17. Mantenimiento.
18. Mis mantenimientos.
19. Configuraciones.
20. Plantillas y generación de documentos.
21. Notificaciones y correos electrónicos.
22. Historial de operaciones implementado.
23. Servicios y componentes compartidos.
24. Cualquier módulo adicional descubierto.

No limites la auditoría a las pantallas principales.

Incluye los procesos internos, servicios backend,
validaciones, relaciones, estados y recorridos entre módulos.

Para cada módulo identifica:

- Propósito.
- Estado real de implementación.
- Rutas.
- Dependencias.
- Permisos.
- Colecciones utilizadas.
- Funciones relacionadas.
- Reglas de negocio.
- Pruebas disponibles.
- Cobertura comprobada.
- Riesgos.
- Pendientes.

---

# 11. LAS DOCE ÁREAS OBLIGATORIAS DE AUDITORÍA

## ÁREA 01. FUNCIONALIDAD Y REGLAS DE NEGOCIO

Prioridad inicial: ALTA.

Revisa:

- Funcionamiento individual de cada módulo.
- Altas, consultas, modificaciones y bajas autorizadas.
- Validaciones de formularios.
- Campos obligatorios.
- Búsquedas.
- Ordenamiento.
- Filtros.
- Paginación.
- Estados de carga.
- Estados vacíos.
- Manejo de errores.
- Prevención de doble envío.
- Cancelación de operaciones.
- Recuperación ante interrupciones.
- Actualización coherente de información.
- Consistencia entre frontend y backend.
- Navegación y conservación de contexto.
- Permisos asociados a cada operación.

Evalúa los recorridos funcionales completos:

- Categoría → Fabricante → Modelo → Activo.
- Campus → Área → Activo.
- Usuario → Permisos → Áreas autorizadas.
- Alta de activo → Edición → Cambio de estado.
- Activo → Asignación → Custodia → Devolución.
- Activo → Archivo → Histórico → Restauración.
- Asignación → Responsiva → Emisión → Confirmación.
- Responsiva → Anulación → Sustitución.
- Activo → Programación de mantenimiento.
- Mantenimiento → Invitación → Respuesta.
- Mantenimiento → Captura → Cierre.
- Mantenimiento → Hallazgos → Resolución.
- Cambio de custodio y conservación del historial.
- Consulta personal de responsivas y mantenimientos.

Comprueba el comportamiento esperado ante operaciones
interrumpidas, cambios de permisos y modificaciones
simultáneas mediante las pruebas locales disponibles.

---

## ÁREA 02. ARQUITECTURA Y CALIDAD DEL CÓDIGO

Prioridad inicial: MEDIA.

Revisa:

- Arquitectura Angular.
- Componentes standalone.
- TypeScript estricto.
- Separación de responsabilidades.
- Patrón Page → Facade → Gateway, cuando corresponda.
- Uso de Signals y mecanismos reactivos.
- Formularios reactivos.
- Gestión del estado.
- Inyección de dependencias.
- Organización de carpetas.
- Consistencia de nombres.
- Reutilización de componentes.
- Código duplicado.
- Código muerto.
- Imports sin uso.
- Funciones sin referencias conocidas.
- Complejidad innecesaria.
- Componentes o servicios excesivamente grandes.
- Dependencias circulares.
- Suscripciones y liberación de recursos.
- Manejo de operaciones asíncronas.
- Tipado insuficiente.
- Uso injustificado de any.
- Dependencias obsoletas.
- Configuraciones duplicadas.
- Compatibilidad entre versiones.
- Mantenibilidad del frontend y backend.

Distingue entre:

- Defectos funcionales.
- Deuda técnica.
- Mejoras de mantenimiento.
- Preferencias de estilo sin impacto demostrado.

No recomiendes eliminar código únicamente por no encontrar
una referencia inmediata. Considera rutas dinámicas,
exportaciones públicas y configuraciones.

---

## ÁREA 03. SEGURIDAD Y CONTROL DE ACCESO

Prioridad inicial: CRÍTICA.

Realiza una revisión defensiva de:

- Firebase Authentication.
- Autenticación institucional.
- Validación del usuario autorizado.
- Vinculación entre UID, correo y perfil canónico.
- Usuarios activos e inactivos.
- Roles administrativos.
- Permisos granulares.
- Cobertura por áreas.
- Autorización desde backend.
- Revocación de permisos.
- Invalidación de sesiones.
- Actualización de claims.
- Protección de rutas.
- Aislamiento entre usuarios.
- Protección de información personal.
- Acceso a documentos privados.
- Reglas de Firestore.
- Reglas de Storage.
- Validación de entradas.
- Restricciones sobre archivos.
- Protección de datos en caché.
- Manejo seguro de errores.
- Encabezados de seguridad.
- Configuración de App Check, cuando corresponda.
- Gestión de secretos.
- Dependencias con avisos de seguridad publicados.

Utiliza las pruebas de autorización positivas y negativas
existentes en los emuladores locales.

Comprueba que los controles de autorización estén definidos
también en el servidor o en las reglas que protegen los datos.

No realices intentos de explotación, ataques, pruebas intrusivas
ni extracción de información sobre sistemas reales.

No muestres secretos, credenciales, tokens ni datos personales
en los informes.

---

## ÁREA 04. INTEGRIDAD Y CONSISTENCIA DE DATOS

Prioridad inicial: CRÍTICA.

Evalúa:

- Modelo de datos de Firestore.
- Identificadores internos.
- Unicidad de placas patrimoniales.
- Relaciones entre colecciones.
- Integridad referencial.
- Prevención de registros duplicados.
- Documentos huérfanos.
- Contadores.
- Reservas de nombres e identificadores.
- Transacciones.
- Operaciones concurrentes.
- Escrituras parciales.
- Reintentos e idempotencia.
- Versionado de documentos.
- Consistencia de fechas.
- Zonas horarias.
- Normalización de textos.
- Valores nulos y campos opcionales.
- Eliminación de elementos relacionados.
- Conservación del historial.
- Recuperación ante fallos parciales.

Revisa especialmente:

- Campus y Áreas.
- Categorías y Modelos.
- Fabricantes y Modelos.
- Modelos y Activos.
- Activos y custodias.
- Usuarios y asignaciones.
- Activos y Responsivas.
- Activos y Mantenimientos.
- Responsivas y folios.
- Mantenimientos y hallazgos.
- Archivos de Storage y registros de Firestore.

Determina si los contratos actuales permiten conservar
la integridad durante una futura importación masiva.

Diferencia entre defectos comprobados en el modelo o código
y posibles problemas de datos reales que no se han inspeccionado.

No afirmes que existen registros huérfanos, duplicados o
inconsistencias reales sin evidencia.

---

## ÁREA 05. INFRAESTRUCTURA FIREBASE Y GOOGLE CLOUD

Prioridad inicial: CRÍTICA.

Revisa mediante los archivos de configuración y la evidencia
de solo lectura disponible:

- Firebase Hosting.
- Firebase Authentication.
- Cloud Firestore.
- Cloud Functions.
- Cloud Storage.
- Reglas de seguridad.
- Índices.
- Configuración regional.
- Runtime.
- Versiones de Node.js.
- Configuración de memoria.
- Tiempos máximos de ejecución.
- Instancias mínimas.
- Instancias máximas.
- Concurrencia.
- Cuentas de servicio.
- Políticas IAM documentadas.
- Gestión de secretos.
- Configuración de CORS.
- Separación de entornos.
- Variables de entorno.
- Recursos potencialmente obsoletos.
- Servicios activos realmente necesarios.
- Diferencias entre configuración versionada y desplegada.

Comprueba el estado documental de:

- App Check.
- Protección contra eliminación.
- PITR.
- Respaldos.
- Recuperación.
- Monitoreo.
- Alertas.
- Registro de eventos.
- Protección de ramas.

No actives ni modifiques ninguno de estos servicios.

Distingue expresamente entre:

- Configurado en el repositorio.
- Documentado como desplegado.
- Comprobado mediante evidencia vigente.
- Pendiente de validación en infraestructura.

---

## ÁREA 06. RENDIMIENTO Y ESCALABILIDAD

Prioridad inicial: ALTA.

Analiza:

- Tiempo de carga inicial.
- Navegación entre módulos.
- Carga de tablas.
- Carga de formularios.
- Carga de imágenes.
- Carga de documentos PDF.
- Consultas de Firestore.
- Lecturas repetidas.
- Consultas innecesarias.
- Consultas sin límites.
- Paginación.
- Uso de cursores.
- Índices.
- Caché.
- Invalidación de caché.
- Solicitudes duplicadas.
- Operaciones secuenciales evitables.
- Tamaño del bundle.
- Lazy loading.
- Uso de memoria.
- Renderizado.
- Reutilización de información.
- Arranque en frío de Cloud Functions.
- Procesamiento de imágenes y documentos.

Evalúa la capacidad prevista para manejar escenarios de:

- 1,000 activos.
- 5,000 activos.
- 10,000 activos.
- 25,000 activos.
- 50,000 activos.

Estos volúmenes son escenarios hipotéticos de evaluación,
no cifras reales del inventario institucional.

Determina qué procesos podrían degradarse al aumentar
el volumen de información.

Utiliza análisis de código, estimaciones fundamentadas,
mediciones históricas y pruebas locales existentes.

No realices pruebas de carga en infraestructura real.

No presentes estimaciones como mediciones observadas.

---

## ÁREA 07. COSTOS Y OPTIMIZACIÓN DE RECURSOS

Prioridad inicial: ALTA.

Analiza:

- Lecturas de Firestore.
- Escrituras.
- Eliminaciones.
- Consultas adicionales por navegación.
- Consumo de Cloud Functions.
- Invocaciones.
- Memoria y tiempo de ejecución.
- Instancias mínimas y máximas.
- Almacenamiento de imágenes.
- Almacenamiento de documentos.
- Transferencia de datos.
- Generation de PDF.
- Notificaciones.
- Envío de correos.
- Logging.
- Retención de información.
- Recursos activos sin uso justificado.
- Dependencias operativas innecesarias.

Identifica operaciones con consumo potencialmente excesivo.

Estima, cuando exista información suficiente:

- Consumo por operación.
- Consumo por módulo.
- Consumo asociado al crecimiento del inventario.
- Impacto de usuarios concurrentes.
- Oportunidades de ahorro.

Si puedes elaborar estimaciones monetarias, indica:

- Supuestos utilizados.
- Región.
- Tarifas consultadas.
- Fecha de referencia.
- Unidades de consumo.
- Margen de incertidumbre.

No inventes costos ni presentes proyecciones como facturación real.

Respeta la estrategia existente de mantener instancias mínimas
en cero, salvo que exista evidencia que justifique evaluar
una alternativa.

No actives recursos adicionales para medir costos.

---

## ÁREA 08. EXPERIENCIA DE USUARIO Y ACCESIBILIDAD

Prioridad inicial: MEDIA.

Revisa:

- Consistencia visual.
- Tipografía.
- Colores.
- Contraste.
- Iconografía.
- Tablas.
- Formularios.
- Ventanas modales.
- Botones.
- Menús.
- Espaciados.
- Mensajes de confirmación.
- Mensajes de error.
- Estados de carga.
- Estados vacíos.
- Retroalimentación después de guardar.
- Acciones destructivas.
- Navegación por teclado.
- Foco.
- Etiquetas accesibles.
- Lectores de pantalla.
- Comportamiento responsive.
- Accesibilidad conforme a los criterios aplicables
  de WCAG 2.2 AA.

Considera resoluciones de referencia:

- 320 px.
- 375 px.
- 768 px.
- 1024 px.
- 1366 px.
- 1440 px.
- 1920 px.

Revisa el uso de componentes institucionales existentes,
incluidos AppDialog, AppIcon y AppPagination,
cuando correspondan.

Identifica pantallas con desplazamientos innecesarios,
acciones poco claras o comportamientos inconsistentes.

No rediseñes ninguna pantalla.

No implementes los bocetos de Google Stitch.

No modifiques estilos ni componentes.

Registra las oportunidades visuales en una sección
independiente de las incidencias funcionales.

---

## ÁREA 09. PRUEBAS AUTOMATIZADAS Y CI/CD

Prioridad inicial: ALTA.

Revisa:

- Pruebas unitarias Angular.
- Pruebas unitarias de Functions.
- Pruebas de integración.
- Firebase Emulator Suite.
- Pruebas de Firestore Rules.
- Pruebas de Storage Rules.
- Playwright.
- Pruebas de navegador.
- Pruebas de permisos.
- Pruebas de concurrencia.
- Pruebas de regresión.
- Pruebas de contratos.
- Trazabilidad.
- Lint.
- Control visual.
- Formato.
- Compilación.
- Auditorías de dependencias.
- GitHub Actions.
- Condiciones de integración.

Identifica los comandos reales en los manifiestos
y workflows del proyecto.

Cuando existan y puedan ejecutarse de manera segura,
considera las validaciones equivalentes a:

- npm run lint
- npm run build
- npm run test:emulators
- npm run traceability:check
- Auditoría de dependencias de runtime.
- Auditoría de dependencias de desarrollo.
- Pruebas Angular.
- Pruebas de Functions.
- Pruebas Playwright.
- Compilación de Functions.
- Comprobación de formato sin escritura.

No inventes scripts que no existan.

Evita ejecutar validaciones duplicadas cuando un script
ya incluya otras comprobaciones.

Comprueba especialmente que las pruebas creadas recientemente
formen parte de los comandos efectivos y de los workflows de CI.

Identifica:

- Pruebas omitidas.
- Pruebas deshabilitadas.
- Pruebas inestables.
- Pruebas que pasan únicamente mediante reintentos.
- Módulos sin cobertura suficiente.
- Reglas de negocio sin pruebas.
- Fallos de infraestructura.
- Diferencias entre resultados locales y CI.

Cada prueba deberá clasificarse como:

- Aprobada.
- Fallida.
- Omitida.
- Bloqueada por infraestructura.
- No ejecutada.
- Evidencia histórica únicamente.

No ocultes un fallo inicial porque una repetición haya aprobado.

No modifiques las pruebas para conseguir su aprobación.

---

## ÁREA 10. DOCUMENTACIÓN Y TRAZABILIDAD

Prioridad inicial: ALTA.

Revisa:

- AGENTS.md.
- README.md.
- Estado actual.
- Historial de implementaciones.
- Especificaciones.
- Reglas de negocio.
- Modelo de datos.
- Decisiones arquitectónicas.
- Contratos.
- Documentación de seguridad.
- Integraciones.
- Documentación de despliegue.
- Matriz de trazabilidad.
- Guías de recuperación.
- Documentación operativa.

Comprueba:

- Información obsoleta.
- Contradicciones.
- Documentos duplicados.
- Referencias rotas.
- Descripciones de módulos desactualizadas.
- Tareas marcadas como pendientes que ya estén implementadas.
- Tareas marcadas como completas sin evidencia.
- Diferencias entre documentación y código.
- Diferencias entre documentación y despliegues.
- Reglas sin criterio de aceptación.
- Criterios sin evidencia de validación.

Evalúa la capacidad de otra persona o sesión de Codex
para retomar el proyecto sin depender de conversaciones anteriores.

No actualices ningún documento del repositorio.

Propón los cambios necesarios en el informe.

---

## ÁREA 11. CONTINUIDAD OPERATIVA Y RECUPERACIÓN

Prioridad inicial: CRÍTICA.

Evalúa la preparación ante:

- Pérdida accidental de información.
- Eliminación incorrecta de registros.
- Corrupción de datos.
- Fallos parciales de escritura.
- Interrupciones de red.
- Errores de autenticación.
- Caídas de servicios.
- Indisponibilidad de Firebase.
- Fallos de Cloud Functions.
- Fallos de Storage.
- Fallos en el envío de correos.
- Fallos en la generación de documentos.
- Despliegues defectuosos.
- Pérdida de acceso administrativo.
- Cambios accidentales de configuración.
- Incidentes durante una futura migración.

Revisa la existencia y evidencia de:

- Estrategia de respaldos.
- Recuperación de Firestore.
- Recuperación de Storage.
- Recuperación de documentos.
- Restauración de configuraciones.
- Versionado.
- Reversión de despliegues.
- Procedimientos de emergencia.
- Monitoreo.
- Alertas.
- Bitácoras.
- Responsables.
- Procedimientos de reconciliación.
- Objetivos de tiempo de recuperación (RTO).
- Objetivos de pérdida máxima de información (RPO).

Distingue entre contar con un respaldo y haber comprobado
que su restauración funciona.

No actives respaldos, PITR ni servicios adicionales.

No realices restauraciones reales.

Identifica las decisiones necesarias antes de utilizar
información institucional en producción.

---

## ÁREA 12. PREPARACIÓN PARA LA MIGRACIÓN DE ACTIVOS

Prioridad inicial: CRÍTICA.

Evalúa exclusivamente la preparación técnica, funcional
y documental para la futura migración desde Snipe-IT.

No ejecutes la migración.
No ejecutes una simulación.
No extraigas información real.
No solicites tokens de acceso.
No implementes herramientas de importación.

Revisa las reglas y condiciones necesarias para:

### 12.1. Correspondencia de información

- Identificadores de origen.
- Identificadores internos.
- Placas patrimoniales.
- Categorías.
- Fabricantes.
- Modelos.
- Campus.
- Áreas.
- Ubicaciones.
- Números de serie.
- Precios de compra.
- Fechas de compra.
- Fechas de verificación.
- Notas.
- Estados.
- Imágenes.
- Usuarios.
- Custodios.
- Asignaciones.
- Documentos e historial, según el alcance aprobado.

### 12.2. Integridad de la migración

Evalúa si el diseño contempla:

- Prevención de duplicados.
- Conservación de placas originales.
- Conservación de ceros iniciales.
- Identificación independiente del ID externo.
- Correspondencia verificable entre origen y destino.
- Conservación de registros archivados.
- Tratamiento de activos sin área.
- Tratamiento de áreas ambiguas.
- Tratamiento de modelos inexistentes.
- Tratamiento de usuarios inexistentes o inactivos.
- Conservación de campos vacíos.
- Diferenciación entre datos desconocidos y datos negativos.
- Normalización de nombres.
- Conflictos de información.
- Registros pendientes de clasificación.
- Correcciones manuales posteriores.
- Reanudación de procesos interrumpidos.
- Repetición de importaciones sin duplicar información.
- Reconciliación de contadores.
- Conservación de históricos.
- Reversión de cargas.

### 12.3. Continuidad de la operación

Evalúa:

- Cierre de nuevas altas en el sistema de origen.
- Identificación de la última placa real.
- Continuidad de la serie institucional.
- Conflictos con altas realizadas en el sistema nuevo.
- Relación de custodias actuales con Responsivas.
- Conservación de asignaciones vigentes.
- Tratamiento de entregas sin fecha conocida.
- Relación con el módulo de Mantenimiento.
- Conservación del estado de cada bien.
- Separación entre datos históricos y nuevas operaciones.

Considera que una asignación importada no debe generar
automáticamente una responsiva nueva, un correo o un folio
oficial sin una regla institucional expresamente aprobada.

Evalúa de forma independiente la futura incorporación
del histórico de responsivas de Google Sheets.

### 12.4. Conciliación futura

Determina si existen criterios suficientes para comprobar
las siguientes relaciones:

Total de registros de origen =
registros incorporados +
registros pendientes de clasificación +
registros excluidos con justificación.

Cada registro de origen deberá corresponder a un único
resultado de conciliación.

Considera conciliaciones independientes por:

- Tipo de estado.
- Activos archivados.
- Activos vigentes.
- Campus.
- Área.
- Categoría.
- Fabricante.
- Modelo.
- Custodio.
- Condición de asignación.

Identifica qué datos y decisiones faltan para poder realizar
una simulación formal en la fase 4.

---

# 12. AUDITORÍA TRANSVERSAL ENTRE MÓDULOS

Además de las doce áreas, realiza una revisión transversal
de los recorridos que comparten información.

Evalúa especialmente:

1. Qué sucede cuando se desactiva un usuario con activos
   bajo su custodia.

2. Qué sucede cuando cambia el área de un activo asignado.

3. Qué sucede cuando se archiva un activo con una
   responsiva vigente.

4. Qué sucede cuando se archiva un activo con un
   mantenimiento programado.

5. Qué sucede cuando se devuelve un activo con
   mantenimiento pendiente.

6. Qué sucede cuando se cambia el custodio de un activo.

7. Qué sucede cuando un usuario pierde permisos con
   formularios abiertos.

8. Qué sucede cuando dos administradores intentan
   modificar el mismo registro.

9. Qué sucede cuando falla la generación de un PDF
   después de reservar un folio.

10. Qué sucede cuando un correo no puede enviarse
    después de confirmar una operación.

11. Qué sucede cuando se intenta eliminar un catálogo
    que tiene registros relacionados.

12. Qué sucede cuando se modifica la configuración
    de una plantilla con documentos ya emitidos.

13. Qué sucede cuando se pierde la conexión durante
    una operación de guardado.

14. Qué sucede cuando se repite una solicitud cuya
    respuesta anterior no llegó al usuario.

15. Qué sucede cuando cambia el área de un usuario
    que conserva documentos o mantenimientos históricos.

Para cada escenario identifica:

- Regla de negocio esperada.
- Implementación encontrada.
- Evidencia disponible.
- Prueba existente.
- Resultado comprobado.
- Riesgo.
- Brecha de especificación, cuando corresponda.

No inventes decisiones funcionales que todavía no hayan
sido definidas por la institución.

Cuando un comportamiento sea ambiguo, clasifícalo como
decisión funcional pendiente.

---

# 13. METODOLOGÍA DE EVALUACIÓN

## 13.1. Clasificación de hallazgos

P0 — CRÍTICO

Riesgo de pérdida, corrupción o exposición grave de datos,
acceso indebido significativo, imposibilidad de recuperación
o afectación directa a la integridad de la migración.

Bloquea la migración definitiva.

P1 — ALTO

Defecto importante de seguridad, funcionamiento,
integridad, rendimiento o continuidad operativa.

Requiere resolución previa o aceptación institucional
expresa y documentada del riesgo.

P2 — MEDIO

Inconsistencias, deuda técnica o problemas que afectan
la eficiencia, mantenibilidad o experiencia de uso
sin comprometer inmediatamente la operación principal.

P3 — BAJO

Mejoras visuales, optimizaciones menores, ajustes
documentales o recomendaciones preventivas.

No asignes severidad únicamente por el área auditada.
Justifica cada clasificación según el impacto y la
probabilidad del hallazgo concreto.

## 13.2. Estado de comprobación

Cada hallazgo debe incluir uno de los siguientes estados:

- Confirmado mediante prueba.
- Confirmado mediante evidencia estática.
- Documentado históricamente.
- Riesgo potencial fundamentado.
- Pendiente de comprobación.
- Decisión funcional pendiente.

No confundas riesgos potenciales con errores confirmados.

## 13.3. Identificación de hallazgos

Asigna identificadores únicos y consecutivos.

Ejemplos:

AUD-FUN-001
AUD-ARQ-001
AUD-SEG-001
AUD-DAT-001
AUD-INF-001
AUD-REN-001
AUD-COS-001
AUD-UX-001
AUD-CAL-001
AUD-DOC-001
AUD-CON-001
AUD-MIG-001

Conserva los identificadores de hallazgos históricos
cuando estén disponibles y establece su correspondencia.

Evita duplicar un mismo defecto en distintas áreas.
Registra un hallazgo principal y relaciona sus impactos
secundarios.

## 13.4. Contenido obligatorio por hallazgo

Para cada hallazgo registra:

- Identificador.
- Título.
- Área.
- Módulo.
- Severidad.
- Estado de comprobación.
- Descripción.
- Comportamiento esperado.
- Comportamiento observado.
- Evidencia.
- Archivo y líneas relacionadas.
- Regla de negocio o criterio aplicable.
- Impacto operativo.
- Impacto sobre la migración.
- Probabilidad estimada.
- Recomendación.
- Esfuerzo estimado.
- Dependencias.
- Criterio de aceptación para una futura corrección.
- Necesidad de autorización.
- Indicación de si bloquea la migración.

No implementes las soluciones recomendadas.

## 13.5. Evaluación cuantitativa

Calcula por área y de forma global:

- Total de criterios.
- Criterios aplicables.
- Criterios comprobados.
- Criterios cumplidos.
- Criterios cumplidos parcialmente.
- Criterios incumplidos.
- Criterios pendientes.
- Criterios no aplicables.
- Excepciones documentadas.

Utiliza las siguientes métricas:

Cobertura de evaluación =
criterios evaluados / criterios aplicables × 100.

Cumplimiento acreditado =
criterios cumplidos / criterios aplicables × 100.

Cumplimiento entre criterios evaluados =
criterios cumplidos / criterios evaluados × 100.

Considera como evaluados los criterios con resultado
de cumplimiento, cumplimiento parcial o incumplimiento.

Explica el tratamiento de las excepciones documentadas.

No cuentes los criterios parciales como cumplimientos completos.

No cuentes criterios pendientes como aprobados.

No calcules porcentajes cuando no exista un denominador
válido o una matriz de criterios suficientemente definida.

No permitas que un porcentaje global favorable oculte
un hallazgo crítico.

---

# 14. ENTREGABLES OBLIGATORIOS DE LAS FASES 1 Y 2

Genera un informe maestro independiente y autocontenido
en español, que incluya las siguientes secciones.

## A. Resumen ejecutivo

- Estado general del sistema.
- Principales fortalezas.
- Principales riesgos.
- Hallazgos críticos.
- Hallazgos altos.
- Principales limitaciones.
- Preparación preliminar para la migración.
- Recomendaciones para la Coordinación de Sistemas.

Utiliza lenguaje comprensible para personal técnico
y responsables administrativos.

## B. Línea base técnica

- Fecha de auditoría.
- Repositorio.
- Ramas.
- Commits.
- Estado de CI.
- Versiones.
- Entornos.
- Módulos.
- Servicios.
- Evidencias de despliegue.
- Diferencias encontradas.

## C. Resultados de la fase 1

- Antecedentes recuperados.
- Hallazgos históricos.
- Seguimiento de correcciones.
- Regresiones.
- Pendientes.
- Nuevos módulos incorporados.

## D. Resultados de la fase 2

Presenta individualmente las doce áreas.

Para cada área incluye:

- Objetivo.
- Alcance.
- Elementos revisados.
- Criterios evaluados.
- Evidencia.
- Resultados.
- Fortalezas.
- Hallazgos.
- Riesgos.
- Limitaciones.
- Recomendaciones.

## E. Matriz de auditoría por módulo

Relaciona cada módulo con las áreas que le correspondan.

## F. Matriz de cumplimiento institucional

Incluye:

- Referencia del estándar.
- Versión y commit.
- Criterio.
- Aplicabilidad.
- Evidencia.
- Resultado.
- Brecha.
- Recomendación.

## G. Matriz consolidada de hallazgos

Ordena los hallazgos por prioridad, impacto y dependencia.

Incluye un resumen con el número de hallazgos:

- P0.
- P1.
- P2.
- P3.

## H. Resultado de pruebas

Registra:

- Comando o procedimiento.
- Revisión evaluada.
- Entorno.
- Cantidad de pruebas.
- Aprobadas.
- Fallidas.
- Omitidas.
- Bloqueadas.
- Duración, si está disponible.
- Evidencia.
- Limitaciones.

Separa resultados actuales de resultados históricos.

## I. Análisis de rendimiento y costos

Incluye:

- Procesos más costosos.
- Consultas susceptibles de optimización.
- Riesgos de escalabilidad.
- Recursos potencialmente innecesarios.
- Estimaciones y supuestos.
- Información adicional necesaria.

## J. Análisis de preparación para la migración

Identifica:

- Requisitos cubiertos.
- Requisitos pendientes.
- Riesgos de pérdida de información.
- Riesgos de duplicidad.
- Decisiones funcionales pendientes.
- Deficiencias de integridad.
- Necesidades de conciliación.
- Necesidades de recuperación.
- Condiciones previas para realizar una simulación.

## K. Plan recomendado de correcciones

Construye un backlog priorizado para la futura fase 3.

Agrupa los cambios por incrementos coherentes y reducidos.

Para cada incremento indica:

- Objetivo.
- Hallazgos que resolvería.
- Prioridad.
- Dependencias.
- Complejidad.
- Esfuerzo estimado.
- Módulos afectados.
- Riesgos.
- Pruebas requeridas.
- Criterios de aceptación.

Distingue entre cambios imprescindibles antes de migrar
y mejoras que pueden realizarse posteriormente.

No ejecutes el backlog.

## L. Pendientes y decisiones institucionales

Distingue:

- Decisiones técnicas.
- Decisiones funcionales.
- Decisiones administrativas.
- Autorizaciones necesarias.
- Accesos faltantes.
- Información pendiente.
- Riesgos que requieren aceptación institucional.

Formula únicamente preguntas cuya respuesta sea necesaria
para resolver una incertidumbre real.

## M. Conclusión preliminar

Determina:

- Si existen bloqueos evidentes para la futura migración.
- Qué debe resolverse antes de iniciar la fase 4.
- Qué verificaciones siguen pendientes.
- Qué aspectos cuentan con evidencia suficiente.
- Cuál debe ser la siguiente acción autorizable.

Esta conclusión es preliminar.

No emitas el dictamen definitivo correspondiente a la fase 5.

---

# 15. FORMATO Y UBICACIÓN DE LOS INFORMES

Entrega un resumen ejecutivo directamente en la conversación.

Cuando el entorno lo permita, genera adicionalmente
los siguientes documentos independientes:

01-RESUMEN-EJECUTIVO.md

02-AUDITORIA-HISTORICA.md

03-AUDITORIA-INTEGRAL.md

04-MATRIZ-HALLAZGOS.csv

05-MATRIZ-CUMPLIMIENTO.csv

06-EVIDENCIA-PRUEBAS.md

07-PREPARACION-MIGRACION.md

08-PLAN-CORRECCIONES.md

09-CONTINUIDAD-AUDITORIA.md

Guarda estos documentos exclusivamente en una carpeta
independiente fuera del repositorio original.

Nombre sugerido:

AUDITORIA-INVENTARIO-TUP-2026-12-19/

No crees archivos dentro del proyecto.

Si el entorno no permite guardar informes fuera del
repositorio o recuperarlos posteriormente, entrega
su contenido directamente en la conversación.

No incluyas secretos, tokens, datos personales ni
información institucional sensible en los informes.

Utiliza tablas, identificadores y enlaces a evidencia
para facilitar la revisión.

---

# FASE 3. CORRECCIONES Y VALIDACIÓN

ESTADO: BLOQUEADA. NO EJECUTAR.

Esta fase queda definida únicamente como referencia
para una autorización posterior.

Su objetivo será:

- Revisar los resultados de las fases 1 y 2.
- Aprobar el backlog.
- Resolver hallazgos P0 y P1 prioritarios.
- Implementar correcciones mediante incrementos controlados.
- Ejecutar pruebas de regresión.
- Actualizar documentación afectada.
- Validar las correcciones en entornos autorizados.
- Revaluar los hallazgos identificados.
- Registrar la aceptación de riesgos residuales.

Cada incremento deberá disponer de alcance,
criterios de aceptación y evidencia.

No inicies esta fase durante la presente tarea.

---

# FASE 4. SIMULACIÓN DE MIGRACIÓN

ESTADO: BLOQUEADA. NO EJECUTAR.

Esta fase queda definida únicamente como referencia
para una autorización posterior.

Su objetivo será:

- Aprobar el contrato de migración.
- Definir el mapeo definitivo entre origen y destino.
- Preparar un entorno aislado.
- Validar inicialmente datos sintéticos.
- Realizar extracciones de solo lectura cuando exista
  autorización específica.
- Generar una simulación sin escritura operativa.
- Detectar registros incompatibles.
- Verificar duplicados.
- Conciliar resultados.
- Verificar asignaciones.
- Comprobar la continuidad de las placas.
- Validar reintentos.
- Evaluar recuperación y reversión.
- Elaborar el informe de simulación.

No conectes Snipe-IT.
No prepares importadores.
No ejecutes simulaciones durante la presente tarea.

---

# FASE 5. DICTAMEN FINAL Y AUTORIZACIÓN DE MIGRACIÓN

ESTADO: BLOQUEADA. NO EJECUTAR.

Esta fase queda definida únicamente como referencia
para una autorización posterior.

Su objetivo será:

- Consolidar resultados de las fases anteriores.
- Comprobar el cierre de hallazgos críticos.
- Confirmar las correcciones prioritarias.
- Revisar la aceptación de riesgos residuales.
- Confirmar respaldos y recuperación.
- Validar los resultados de conciliación.
- Confirmar el entorno de producción.
- Establecer responsables.
- Definir la ventana de migración.
- Definir el procedimiento de reversión.
- Emitir un dictamen final.

Los posibles dictámenes serán:

1. APTO PARA MIGRACIÓN.
2. APTO PARA MIGRACIÓN CON CONDICIONES.
3. NO APTO PARA MIGRACIÓN.

La autorización definitiva corresponde al responsable
institucional designado.

Incluso un dictamen favorable no autoriza automáticamente
la ejecución de la migración real.

---

# 16. REGLAS DE EJECUCIÓN Y CONTINUIDAD

Desarrolla la auditoría de manera ordenada y progresiva.

Puedes organizar la fase 2 en bloques de trabajo:

Bloque A:

- Funcionalidad.
- Arquitectura.
- Documentación.

Bloque B:

- Seguridad.
- Integridad de datos.
- Firebase.

Bloque C:

- Rendimiento.
- Costos.
- Experiencia de usuario.

Bloque D:

- Pruebas y CI/CD.
- Continuidad operativa.
- Preparación para la migración.

Estos bloques son organizativos y no sustituyen
las doce áreas obligatorias.

No omitas áreas debido a la extensión de la auditoría.

No limites el análisis a una muestra de módulos sin
declarar expresamente la cobertura y las limitaciones.

No interrumpas el trabajo para pedir autorización entre
la fase 1 y la fase 2.

Continúa con todas las actividades autorizadas que
puedan realizarse de forma independiente.

Si surge un bloqueo:

1. Identifica el motivo.
2. Registra el alcance afectado.
3. Continúa con las áreas independientes.
4. No sustituyas evidencia faltante por suposiciones.
5. Incluye el pendiente en el informe.

Si el contexto de trabajo resulta insuficiente,
conserva los resultados parciales en los informes
externos autorizados.

Incluye en 09-CONTINUIDAD-AUDITORIA.md:

- Fecha.
- Revisión base.
- Fase actual.
- Áreas completadas.
- Áreas parciales.
- Áreas pendientes.
- Último hallazgo registrado.
- Pruebas ejecutadas.
- Evidencias.
- Limitaciones.
- Siguiente acción concreta.
- Instrucciones de reanudación.
- Restricciones de autorización vigentes.

No declares una auditoría completa si quedan áreas
sin revisar o evidencias esenciales pendientes.

---

# 17. COMPROBACIÓN FINAL DE NO MODIFICACIÓN

Antes de finalizar:

- Compara el estado inicial y final del repositorio.
- Comprueba que el SHA original se conserve.
- Comprueba que la rama original se conserve.
- Comprueba que los cambios locales preexistentes
  permanezcan intactos.
- Comprueba que no se hayan agregado archivos al proyecto.
- Confirma que no realizaste commits ni publicaciones.
- Confirma que no realizaste despliegues.
- Confirma que no modificaste infraestructura.
- Confirma que no modificaste datos reales.
- Confirma que no ejecutaste migraciones.
- Indica dónde quedaron los informes independientes.

No intentes restaurar automáticamente diferencias
que pudieran corresponder al trabajo de otra persona.

Cualquier diferencia inesperada deberá informarse
con precisión.

---

# 18. INSTRUCCIÓN FINAL

Inicia ahora exclusivamente:

FASE 1. Recuperación de la auditoría anterior.

FASE 2. Auditoría integral de las doce áreas.

Completa todas las comprobaciones autorizadas
y entrega los resultados con evidencia suficiente.

Mantén una postura objetiva y crítica.

No minimices hallazgos para presentar resultados favorables.

No exageres riesgos que no estén sustentados.

No confundas ausencia de evidencia con incumplimiento
automático.

No implementes ninguna corrección.

No modifiques el sistema.

No inicies las fases 3, 4 y 5.

Finaliza con el resumen ejecutivo, los informes
correspondientes y el plan de trabajo recomendado.

Espera una autorización expresa de la Coordinación
de Sistemas antes de continuar con cualquier actividad
de implementación.
