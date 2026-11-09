# Pokédex Ultimate — instrucciones para Codex

## Alcance y reglas permanentes

Estas instrucciones se aplican a todo el proyecto. Responder siempre en español.

1. Respetar la arquitectura, lógica, funcionalidades y diseño actuales. Trabajar sobre el estado real del código; no reconstruir la aplicación ni volver a implementar funciones existentes.
2. No eliminar ni romper funcionalidades. Revisar el estado de Git y preservar cambios previos del usuario y trabajo en curso; no sobrescribirlos ni revertirlos sin autorización.
3. Seleccionar y utilizar las Skills relevantes para cada tarea siguiendo el procedimiento de este archivo.
4. Mantener buenas prácticas compatibles con las versiones instaladas de Ionic, Angular, TypeScript, SCSS y Capacitor.
5. Priorizar componentes reutilizables, código limpio y rendimiento; aprovechar los servicios y componentes existentes.
6. Mantener compatibilidad con Android y con la ejecución web. Comprobar disponibilidad de plataforma, permisos y herramientas cuando corresponda.
7. Mejorar calidad visual, accesibilidad, comportamiento responsive y experiencia de usuario cuando lo requiera la tarea, conservando la identidad visual existente.
8. Revisar seguridad al trabajar con datos externos, almacenamiento o funcionalidades sensibles: validar datos, manejar errores, proteger información sensible y evitar contenido ejecutable no confiable.
9. Evitar cambios innecesarios, duplicación de código, migraciones masivas y refactorizaciones ajenas al pedido.
10. No instalar dependencias sin justificar su necesidad y solicitar autorización previa. Esto incluye herramientas descargadas mediante npx y plugins nativos. No copiar ni reinstalar Skills existentes innecesariamente.
11. Explicar los cambios importantes y sus efectos antes de realizarlos. Pedir aclaraciones solo cuando falte información necesaria que no pueda obtenerse del proyecto.
12. Mantener las respuestas y explicaciones en español; conservar identificadores técnicos y nombres de APIs cuando corresponda.

## Arquitectura que se debe conservar

- Aplicación Ionic Angular standalone: arranque con bootstrapApplication y proveedores en src/main.ts; no introducir NgModules ni trasladar la configuración sin necesidad autorizada.
- Estado con signals y flujos asíncronos RxJS/HttpClient; ejecución sin Zone.js. Conservar cancelación de solicitudes, caché, límites de concurrencia y manejo de errores existentes.
- Rutas en src/app/app.routes.ts y src/app/tabs/tabs.routes.ts, con tres pestañas y páginas cargadas mediante loadComponent.
- Modelos en src/app/models, servicios en src/app/services, componentes compartidos en src/app/shared y componentes de detalle/comparación separados.
- Conservar catálogo, búsqueda, filtros existentes, navegación por tipos, detalle, comparación y equipo persistente con su límite de seis y prevención de duplicados. Inspeccionar cualquier desarrollo en curso antes de continuarlo.
- Conservar los datos guardados y las claves de almacenamiento; cualquier cambio de formato debe contemplar compatibilidad o migración sin pérdida de datos.
- Estilos SCSS, tema en src/theme/variables.scss y estilos globales en src/global.scss.
- La salida Angular y webDir de Capacitor son www. Mantener ambos valores coherentes y conservar la identidad de la aplicación en capacitor.config.ts.
- Versiones observadas al configurar: Angular 22, Ionic 9, Capacitor 8 y TypeScript 6. Verificar package.json, el lockfile y los exports instalados antes de aplicar ejemplos de otras versiones.

## Selección automática de Skills

Antes de cada tarea:

1. Identificar el alcance y las Skills relevantes; comunicar brevemente cuáles se usarán.
2. Leer el SKILL.md correspondiente y solo las referencias necesarias para la tarea. Reutilizar instrucciones ya leídas durante la conversación mientras sigan vigentes.
3. Aplicar sus recomendaciones compatibles con este proyecto y con el pedido del usuario. No es necesario utilizar todas simultáneamente.
4. Resolver diferencias de versiones conservando la arquitectura actual. Las instrucciones explícitas del usuario prevalecen sobre las recomendaciones de una Skill, respetando las instrucciones de mayor prioridad del entorno.
5. Si una Skill o referencia no está disponible, informar la limitación; no fingir haberla utilizado ni instalar reemplazos automáticamente.

Rutas globales verificadas en este equipo:

| Skill | Cuándo utilizarla | Archivo de instrucciones |
| --- | --- | --- |
| ionic-angular | Componentes Ionic integrados con Angular, pestañas, navegación, modales y ciclo de vida de páginas. | C:/Users/Lenovo/.agents/skills/ionic-angular/SKILL.md |
| angular-developer | Lógica, arquitectura Angular, TypeScript, componentes, servicios, HTTP, estado reactivo y pruebas. | C:/Users/Lenovo/.agents/skills/angular-developer/SKILL.md |
| capacitor-angular | Integración Angular con Capacitor, servicios de plugins, eventos nativos y comportamiento en Android. | C:/Users/Lenovo/.agents/skills/capacitor-angular/SKILL.md |
| frontend-design | Crear o mejorar interfaces y diseño visual dentro de la identidad de Pokédex Ultimate. | C:/Users/Lenovo/.agents/skills/frontend-design/SKILL.md |
| web-design-guidelines | Revisiones de interfaz, accesibilidad, responsive y experiencia de usuario. | C:/Users/Lenovo/.agents/skills/web-design-guidelines/SKILL.md |
| security-best-practices | Revisiones de seguridad y desarrollo seguro de datos externos, almacenamiento y funciones sensibles solicitado por estas reglas. | C:/Users/Lenovo/.codex/skills/security-best-practices/SKILL.md |
| find-skills | Descubrir capacidades adicionales cuando exista una necesidad concreta no cubierta o el usuario lo solicite. | C:/Users/Lenovo/.agents/skills/find-skills/SKILL.md |

Estas rutas apuntan a las instalaciones globales; no copiar sus contenidos al repositorio. En otro equipo, resolver las ubicaciones desde el catálogo de Skills disponible.

## Adaptaciones y límites de las Skills

- ionic-angular describe Ionic 7/8 y propone imports desde @ionic/angular/standalone. En este proyecto Ionic 9 exporta los componentes standalone desde @ionic/angular: conservar los imports actuales y verificar los exports instalados. No aplicar mecánicamente ejemplos antiguos ni cambiar de versión.
- angular-developer incluye instrucciones para proyectos nuevos, migraciones y otras tecnologías. No recrear este proyecto, migrar formularios ni añadir SSR, Tailwind u otras herramientas por el solo hecho de aparecer en la Skill. Conservar las convenciones existentes.
- capacitor-angular incluye ejemplos basados en NgZone. Adaptarlos al estado con signals y al funcionamiento sin Zone.js; no añadir Zone.js automáticamente. Limpiar listeners, controlar disponibilidad nativa y mantener alternativas web. Esta Skill no sustituye instrucciones específicas para instalar plugins o actualizar Capacitor.
- No asumir que Android Studio, SDK, emulador o dispositivo conectado están disponibles. Distinguir pruebas web en Android de una compilación o ejecución nativa; informar únicamente lo verificado.
- frontend-design debe mejorar la interfaz existente, no imponer un rediseño, una paleta o tipografía nuevas sin que la tarea lo justifique.
- web-design-guidelines requiere consultar su fuente actual antes de cada revisión. Si no hay acceso, explicar la limitación y no afirmar cumplimiento de reglas que no se pudieron consultar. Limitar la revisión a los archivos pertinentes al pedido.
- security-best-practices se activa para trabajo explícitamente relacionado con seguridad; estas reglas solicitan desarrollo seguro al modificar datos externos, almacenamiento y funcionalidades sensibles. No convertir tareas generales en auditorías completas ni crear informes sin necesidad. La instalación no incluye una referencia específica de Angular: utilizar la referencia general de seguridad frontend JavaScript y documentación oficial pertinente, sin trasladar reglas de React o Next.js como si fueran de Angular.
- find-skills sirve para cubrir necesidades concretas, no para buscar o instalar herramientas en cada tarea. Evaluar la fuente y utilidad de cualquier propuesta y solicitar autorización antes de instalarla.

## Verificación y entrega

- Revisar primero los scripts y pruebas existentes. Tras generar o modificar código Angular, ejecutar npm.cmd run build; ejecutar npm.cmd run lint y las pruebas pertinentes, con npm.cmd test -- --watch=false cuando corresponda.
- Usar el entorno de pruebas existente (Vitest); no sustituirlo por Jasmine, Karma u otro framework a partir de ejemplos de Skills.
- Para cambios visuales o de navegación, comprobar estados de carga, vacío y error, teclado, foco, tamaños móviles y flujos afectados. Usar las comprobaciones de navegador existentes cuando resulten pertinentes.
- Sincronizar o compilar Android únicamente cuando la tarea lo requiera y estén disponibles las herramientas y plataformas necesarias. No instalar requisitos automáticamente.
- Para cambios exclusivamente documentales, revisar contenido, rutas y diff; no ejecutar compilaciones ni modificar código sin motivo.
- Al terminar, explicar qué cambió, cómo se verificó y qué limitaciones permanecen. No afirmar que una prueba pasó si no se ejecutó.
