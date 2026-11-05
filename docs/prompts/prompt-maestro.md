# PROMPT MAESTRO — PROYECTO FINAL POKÉDEX ULTIMATE

## 1. ROL Y OBJETIVO

Actuá como un desarrollador senior especializado en Ionic Framework, Angular, TypeScript, HTML, SCSS, consumo de APIs REST y desarrollo de aplicaciones móviles Android.

Necesito que desarrolles un proyecto universitario completo llamado **Pokédex Ultimate**, utilizando Ionic + Angular.

El proyecto corresponde a la materia Programación de la Universidad del Norte, Paraguay.

**Fecha de entrega:** 2 de diciembre de 2026.

**Puntaje máximo:** 20 puntos.

El objetivo es desarrollar una aplicación Pokédex moderna, atractiva, responsive, estable y completamente funcional, que cumpla rigurosamente con todos los requisitos académicos.

Tené presente que el proyecto será evaluado por un profesor y que debo poder comprender y explicar cada parte del código.

No quiero solamente una demostración visual. Necesito una aplicación real que consuma datos JSON, permita interactuar con Pokémon y funcione correctamente.

## 2. INSTRUCCIONES IMPORTANTES PARA CODEX

Antes de modificar cualquier archivo:

1. Inspeccioná el proyecto actual en Visual Studio Code.
2. Identificá las versiones instaladas de Angular, Ionic, TypeScript y Node.js.
3. Verificá si ya existe una aplicación Ionic con la plantilla tabs.
4. Si existe, aprovechá su estructura y adaptala, sin destruir configuraciones funcionales.
5. Si no existe, inicializá el proyecto mediante Ionic CLI usando la plantilla tabs y Angular Standalone.
6. Utilizá patrones compatibles con las versiones realmente instaladas.
7. No agregues dependencias innecesarias.
8. No utilices React, Vue ni otro framework.
9. No implementes un backend propio: los datos deben provenir de PokéAPI.
10. Evitá complejidad innecesaria y priorizá código mantenible y fácil de explicar.
11. No dejes componentes de ejemplo, funcionalidades falsas ni botones sin acción.
12. No inventes datos que supuestamente provengan de la API.

Podés crear, editar, organizar y corregir los archivos necesarios dentro del proyecto.

Trabajá por etapas, pero continuá automáticamente con la implementación de todas las funcionalidades hasta completar el proyecto, salvo que exista un error que requiera intervención del usuario.

Al finalizar, informá qué implementaste, qué verificaste y qué problemas quedaron pendientes.

## 3. TECNOLOGÍAS OBLIGATORIAS

Utilizá:

- Ionic Framework.
- Angular con arquitectura Standalone.
- TypeScript.
- HTML.
- SCSS.
- Angular HttpClient.
- RxJS cuando corresponda.
- Ionicons.
- PokéAPI como fuente de datos JSON.
- localStorage para persistencia del equipo.
- Angular Router para navegación.
- Git y GitHub para control de versiones.

No utilizar Angular Material, Tailwind CSS ni bibliotecas de interfaces adicionales.

Los componentes visuales deben ser principalmente componentes nativos de Ionic.

## 4. IDENTIDAD DE LA APLICACIÓN

**Nombre:** Pokédex Ultimate.

**Concepto:** Una Pokédex moderna en la que el usuario puede explorar Pokémon, consultar sus estadísticas, descubrir tipos y construir su propio equipo.

La interfaz debe tener identidad propia y no copiar literalmente otra aplicación existente.

### Diseño general

Quiero una interfaz premium y moderna, inspirada en aplicaciones móviles profesionales de Pokémon.

Características visuales:

- Diseño limpio y minimalista.
- Tarjetas modernas con bordes redondeados.
- Sombras suaves.
- Animaciones discretas.
- Excelente jerarquía visual.
- Tipografía consistente.
- Uso equilibrado del espacio.
- Navegación inferior elegante.
- Imágenes oficiales disponibles mediante PokéAPI.
- Diseño adaptable a dispositivos Android.
- Compatibilidad con pantallas pequeñas.
- Soporte correcto para áreas seguras del dispositivo.

### Paleta de colores

Utilizá como base:

- Rojo principal: #EF4444.
- Rojo oscuro: #DC2626.
- Fondo claro: #F8FAFC.
- Superficies blancas: #FFFFFF.
- Texto principal: #1E293B.
- Texto secundario: #64748B.

Los colores de los tipos Pokémon deben utilizar una paleta coherente con cada tipo.

Ejemplos:

- Fire: naranja o rojo cálido.
- Water: azul.
- Grass: verde.
- Electric: amarillo.
- Psychic: rosado.
- Ice: celeste.
- Dragon: violeta.
- Dark: gris oscuro.

Centralizá los estilos compartidos cuando corresponda. Evitá duplicar estilos.

## 5. NAVEGACIÓN — TRES PESTAÑAS OBLIGATORIAS

La aplicación debe utilizar la plantilla tabs con exactamente tres pestañas principales:

### TAB 1 — POKÉMON

Ícono propio relacionado con exploración o búsqueda.

Nombre visible: **Pokémon**.

### TAB 2 — TIPOS

Ícono propio relacionado con categorías o elementos.

Nombre visible: **Tipos**.

### TAB 3 — MI EQUIPO

Ícono propio relacionado con equipos, escudos o favoritos.

Nombre visible: **Mi equipo**.

Requisitos:

- Navegación funcional.
- Íconos de Ionicons correctamente registrados.
- Ícono activo visualmente diferenciado.
- Etiquetas legibles.
- Sin rutas rotas.
- Sin referencias visibles a Tab 1, Tab 2 o Tab 3.
- Mantener la estructura tabs oficial de Ionic.

## 6. PRIMERA PESTAÑA — CATÁLOGO POKÉMON

Esta será la pantalla principal.

### Encabezado

Mostrar:

**Pokédex Ultimate**

Subtítulo:

"Descubrí, explorá y armá tu equipo Pokémon".

Agregar una pequeña identidad visual relacionada con una Pokébola, utilizando CSS o un recurso adecuado.

### Listado

Consumir datos reales desde:

https://pokeapi.co/api/v2/

Mostrar tarjetas con:

- Imagen del Pokémon.
- Nombre.
- Número de Pokédex formateado, por ejemplo #0001.
- Tipo o tipos.
- Color visual relacionado con el tipo principal.
- Botón o interacción para consultar detalles.
- Indicador para reconocer si está agregado al equipo.

La primera carga puede mostrar 24 Pokémon.

Implementar carga progresiva de resultados mediante ion-infinite-scroll para evitar descargar todos los Pokémon al iniciar.

No ejecutar cientos de solicitudes HTTP simultáneas. Utilizar una estrategia eficiente para obtener los detalles necesarios.

### Buscador

Agregar ion-searchbar.

Debe permitir buscar por:

- Nombre.
- Número de Pokédex.

El usuario debe poder encontrar Pokémon que todavía no hayan sido cargados mediante el scroll.

La búsqueda debe consultar la API cuando corresponda, evitando limitarse únicamente a los Pokémon visibles.

Implementar debounce o una técnica equivalente para evitar solicitudes por cada tecla presionada.

Mostrar mensajes adecuados cuando:

- No existan resultados.
- Se esté buscando.
- Exista un error de conexión.

### Detalles del Pokémon

Al seleccionar un Pokémon, abrir una pantalla o modal de detalles.

Debe mostrar:

- Nombre.
- Número.
- Imagen.
- Tipo o tipos.
- Altura.
- Peso.
- Habilidades.
- Estadísticas oficiales.

Estadísticas:

- HP.
- Attack.
- Defense.
- Special Attack.
- Special Defense.
- Speed.

Visualizar las estadísticas utilizando ion-progress-bar o una representación integrada con componentes Ionic.

Para altura, peso y otros datos, convertir correctamente las unidades proporcionadas por PokéAPI cuando sea necesario.

### Agregar al equipo

Cada Pokémon debe permitir:

- Agregar al equipo.
- Quitar del equipo si ya está incluido.

Reglas:

- Máximo seis Pokémon.
- No permitir duplicados.
- Mostrar confirmación visual al agregar.
- Si el equipo está completo, mostrar un ion-alert o ion-toast explicativo.

## 7. SEGUNDA PESTAÑA — TIPOS POKÉMON

Desarrollar una pantalla destinada a explorar los tipos.

### Contenido

Mostrar los tipos Pokémon disponibles utilizando la API.

Ejemplos:

- Normal.
- Fire.
- Water.
- Grass.
- Electric.
- Ice.
- Fighting.
- Poison.
- Ground.
- Flying.
- Psychic.
- Bug.
- Rock.
- Ghost.
- Dragon.
- Dark.
- Steel.
- Fairy.

No codificar manualmente la fuente de verdad de la lista; obtenerla desde PokéAPI.

Podés utilizar un archivo de configuración para traducir nombres y asociar colores.

### Interacciones

Utilizar ion-chip, ion-grid, ion-card o componentes similares.

Al seleccionar un tipo:

1. Resaltar visualmente el tipo seleccionado.
2. Consultar los Pokémon correspondientes.
3. Mostrar un listado de Pokémon de ese tipo.
4. Permitir abrir sus detalles.
5. Permitir incorporarlos al equipo desde esta sección.

Agregar indicador de carga y tratamiento de errores.

No intentar descargar los detalles de todos los Pokémon de un tipo simultáneamente.

Implementar paginación visual o un límite inicial de resultados que pueda ampliarse.

## 8. TERCERA PESTAÑA — MI EQUIPO

Esta pestaña debe permitir construir un equipo Pokémon.

### Regla principal

El usuario puede seleccionar un máximo de seis Pokémon.

Cada integrante del equipo debe mostrar:

- Imagen.
- Nombre.
- Número.
- Tipo.
- Botón para eliminarlo.

### Funcionalidades

Implementar:

1. Agregar Pokémon desde el catálogo.
2. Agregar Pokémon desde la sección Tipos.
3. Eliminar un Pokémon individual.
4. Vaciar completamente el equipo, con confirmación.
5. Mostrar la cantidad de integrantes.
6. Actualizar automáticamente los datos al agregar o eliminar.
7. Evitar duplicados.
8. Mantener el equipo guardado al recargar la aplicación.

### Persistencia

Utilizar localStorage para guardar el equipo.

Crear un servicio independiente:

team.service.ts

Este servicio debe gestionar el estado y la persistencia del equipo.

No mezclar la lógica de almacenamiento con los componentes visuales.

### Estado vacío

Si no existen Pokémon seleccionados, mostrar:

"Todavía no tenés Pokémon en tu equipo".

Agregar un botón:

"Explorar Pokémon".

Al pulsarlo, navegar a la primera pestaña.

### Estado completo

Cuando existan seis integrantes:

- Mostrar "Equipo completo".
- Deshabilitar correctamente nuevas incorporaciones.
- Permitir eliminar integrantes para liberar espacios.

### Funcionalidad extra

Mostrar un pequeño resumen de la composición del equipo, por ejemplo, los tipos presentes.

Debe ser calculado a partir de los Pokémon seleccionados, no de información ficticia.

## 9. CONSUMO DE API JSON — OBLIGATORIO

La fuente de datos será:

https://pokeapi.co/api/v2/

Endpoints de referencia:

- /pokemon
- /pokemon/{id}
- /pokemon/{name}
- /type
- /type/{name}

Crear un servicio:

src/app/services/pokemon.service.ts

Requisitos académicos obligatorios:

- Decorador @Injectable.
- providedIn: 'root'.
- Utilizar HttpClient.
- Inyectar dependencias mediante constructor.
- Métodos correctamente tipados.
- Interfaces TypeScript para representar las respuestas JSON.
- Retornar Observables cuando corresponda.
- Manejar errores.
- Evitar código HTTP directamente en las páginas.
- Ejecutar las cargas iniciales desde ngOnInit.

Crear las interfaces necesarias dentro de una carpeta models.

No utilizar tipos any de forma indiscriminada.

### Environments

Crear o adaptar:

src/environments/environment.ts

src/environments/environment.prod.ts

Ambos deben incluir la URL base de PokéAPI.

Ejemplo de propiedad:

pokeApiBaseUrl: 'https://pokeapi.co/api/v2'

Configurar correctamente los reemplazos de archivos en angular.json si corresponde a la versión del proyecto.

Toda URL utilizada por PokemonService debe construirse a partir del environment correspondiente.

No colocar URLs de endpoints repetidas directamente en los componentes.

### Configuración HTTP

Verificar la configuración de provideHttpClient() en la aplicación Angular Standalone.

Respetar la configuración existente de app.config.ts o su equivalente.

### Robustez

Implementar:

- Indicadores de carga.
- Mensajes de error claros.
- Botones para reintentar.
- Estados vacíos.
- Tratamiento de respuestas inesperadas.
- Protección frente a errores HTTP.
- Prevención de solicitudes duplicadas innecesarias.

No ocultar errores utilizando bloques catch vacíos.

## 10. COMPONENTES IONIC OBLIGATORIOS

El profesor exige como mínimo cinco componentes diferentes, sin contar ion-header, ion-toolbar, ion-content ni ion-tabs.

Quiero implementar al menos diez componentes funcionales:

1. ion-searchbar: búsqueda de Pokémon.
2. ion-card: tarjetas de Pokémon.
3. ion-grid: distribución responsive.
4. ion-badge: números o tipos.
5. ion-chip: selección de tipos.
6. ion-spinner: indicadores de carga.
7. ion-progress-bar: estadísticas.
8. ion-alert: confirmaciones.
9. ion-toast: notificaciones.
10. ion-infinite-scroll: carga progresiva.
11. ion-button: acciones.
12. ion-modal: detalles.

Podés utilizar otros componentes si mejoran la experiencia.

Es importante que sean funcionales y estén relacionados con datos reales.

No agregues componentes únicamente para aparentar que cumplen los requisitos.

Utilizá bindings, eventos Angular, directivas como *ngFor y *ngIf, o equivalentes modernos compatibles, correctamente integrados con la información.

## 11. ARQUITECTURA Y ORGANIZACIÓN

Quiero una estructura organizada y comprensible.

Estructura orientativa:

src/
  app/
    models/
      pokemon.model.ts
      pokemon-type.model.ts

    services/
      pokemon.service.ts
      team.service.ts

    shared/
      componentes reutilizables cuando sean necesarios

    tabs/
      navegación principal

    tab1/
      catálogo Pokémon

    tab2/
      tipos Pokémon

    tab3/
      mi equipo

    pokemon-detail/
      componente o página de detalles, según la arquitectura elegida

  environments/
    environment.ts
    environment.prod.ts

  theme/
    variables.scss

  global.scss

Podés modificar esta estructura si existe una alternativa más compatible con las versiones actuales de Angular y Ionic.

No dupliques componentes o lógica.

Utilizá nombres de archivos coherentes.

Separá las responsabilidades:

- Services: comunicación HTTP y estado compartido.
- Models: tipado de datos.
- Pages: interacción y presentación.
- Shared: componentes reutilizables.
- Environments: configuración de URLs.

## 12. EXPERIENCIA DE USUARIO

La aplicación debe sentirse profesional.

Implementar:

- Navegación fluida.
- Carga visual sin saltos bruscos.
- Tarjetas consistentes.
- Estados vacíos atractivos.
- Buscador cómodo.
- Modal de detalles legible.
- Buen contraste.
- Botones de tamaño adecuado.
- Buen comportamiento en celulares.
- Imágenes correctamente proporcionadas.
- Transiciones suaves.
- Indicadores visuales cuando el usuario interactúa.

No utilizar animaciones exageradas.

Si falla la conexión, la aplicación no debe mostrar una pantalla blanca.

Si alguna imagen no está disponible, mostrar un placeholder adecuado.

## 13. ORIGINALIDAD — INDICADOR DEL PROFESOR

El profesor evaluará que el trabajo sea original.

Por lo tanto:

- Diseñá una identidad visual propia.
- No copies interfaces completas de internet.
- Personalizá la presentación de los Pokémon.
- Implementá un equipo persistente.
- Agregá detalles visuales personalizados.
- Incluí funcionalidades interactivas reales.
- Mantené el código suficientemente sencillo para explicarlo en una defensa oral.

Como el tema Pokédex figura entre las ideas sugeridas, las funcionalidades adicionales y el diseño deben ayudar a diferenciar nuestro trabajo.

No agregues código innecesariamente avanzado solamente para impresionar.

## 14. DOCUMENTACIÓN README.md

Crear un README.md profesional en español.

Debe incluir:

1. Nombre del proyecto.
2. Descripción general.
3. Objetivo académico.
4. Universidad y materia.
5. Integrantes del grupo.
6. Tecnologías utilizadas.
7. Fuente de datos.
8. Funcionalidades principales.
9. Requisitos para ejecutar.
10. Instalación de dependencias.
11. Ejecución mediante Ionic.
12. Compilación.
13. Estructura de carpetas.
14. Capturas de pantalla.
15. Información de entrega.

En integrantes, utilizar provisionalmente:

Rodrigo Cardozo

Dejar un espacio para incorporar otros integrantes si corresponde.

Incluir los comandos:

npm install

ionic serve

npm run build

Agregar instrucciones de Android únicamente si están correctamente configuradas y verificadas.

Crear la carpeta de capturas si corresponde, pero no inventar capturas reales. Explicar cuáles debo tomar antes de entregar.

## 15. DOCUMENTACIÓN DE INTELIGENCIA ARTIFICIAL

El profesor exige documentar el uso de IA.

Crear obligatoriamente:

IA.md

Debe contener:

**Herramientas utilizadas:**

- ChatGPT de OpenAI.
- Codex de OpenAI.

**Objetivo del uso:**

- Planificación del proyecto.
- Generación y organización de código.
- Implementación de componentes.
- Integración de PokéAPI.
- Asistencia para detectar y corregir errores.
- Documentación técnica.

**Prompts principales:**

Registrar este prompt maestro y los prompts adicionales relevantes utilizados durante el desarrollo.

**Partes asistidas por IA:**

Describir verazmente los archivos y funcionalidades generados o modificados con ayuda de IA.

**Modificaciones humanas:**

Agregar una sección donde pueda registrar las modificaciones, personalizaciones y correcciones que efectivamente realice.

No inventar modificaciones manuales ni afirmar que el usuario hizo pruebas que todavía no realizó.

La documentación debe ser transparente, completa y cumplir el requisito académico.

## 16. REPOSITORIO GITHUB

Preparar el proyecto para GitHub.

Requisitos:

- Archivo .gitignore correcto.
- No subir node_modules.
- No subir secretos ni archivos de configuración privados.
- README.md completo.
- IA.md completo.
- Código organizado.
- Proyecto compilable.
- Historial de commits progresivos.

Proponer commits con mensajes descriptivos, por ejemplo:

- chore: configurar proyecto Ionic Angular
- feat: implementar servicio PokéAPI
- feat: crear catálogo Pokémon
- feat: implementar explorador de tipos
- feat: agregar gestión de equipo
- style: mejorar diseño responsive
- docs: agregar README e IA
- fix: corregir errores de compilación

No inventes commits históricos.

Si Git está configurado y corresponde realizar commits, hacelo solamente sobre cambios realmente completados.

No ejecutar git push, crear repositorios remotos ni publicar código sin mi autorización.

## 17. VERIFICACIONES OBLIGATORIAS

Una vez implementadas las funcionalidades, ejecutá las verificaciones disponibles.

### Compilación

npm run build

El proyecto debe compilar sin errores.

Corregí los errores TypeScript, Angular o Ionic detectados.

### Navegación

Comprobar:

- Tab Pokémon.
- Tab Tipos.
- Tab Mi equipo.
- Navegación entre pestañas.
- Apertura y cierre de detalles.

### API

Comprobar:

- Carga del catálogo.
- Obtención de detalles.
- Búsqueda de Pokémon.
- Obtención de tipos.
- Filtros.
- Manejo de errores.

### Equipo

Comprobar:

- Agregar Pokémon.
- Quitar Pokémon.
- Evitar duplicados.
- Máximo seis integrantes.
- Guardar en localStorage.
- Recuperar al recargar.
- Vaciar con confirmación.

### Diseño

Verificar:

- Responsive.
- Pantallas móviles.
- Imágenes.
- Espaciados.
- Contraste.
- Tarjetas.
- Modales.

Si no podés verificar visualmente alguna característica, indicá claramente que necesita revisión manual.

No afirmes que una prueba se realizó si no fue ejecutada.

## 18. CRITERIOS ACADÉMICOS DE EVALUACIÓN

El resultado debe respetar estos indicadores:

**Indicador 1 — Estructura y navegación: 3 puntos**

Tres tabs funcionales, renombradas y con íconos propios.

**Indicador 2 — Consumo JSON: 4 puntos**

Servicios con providedIn root, inyección por constructor, carga en ngOnInit, environments, indicadores de carga y tratamiento de errores.

**Indicador 3 — Componentes Ionic: 4 puntos**

Al menos cinco componentes diferentes correctamente integrados.

**Indicador 4 — GitHub: 3 puntos**

Repositorio organizado, README, capturas y commits progresivos.

**Indicador 5 — Originalidad: 3 puntos**

Aplicación personalizada, diferente a un ejemplo básico y cuyo código pueda explicar.

**Indicador 6 — Uso de IA: 3 puntos**

Archivo IA.md completo y transparente.

Total: 20 puntos.

La prioridad absoluta es el cumplimiento verificable de estos requisitos.

## 19. FORMA DE TRABAJAR

Desarrollá el proyecto en el siguiente orden:

**FASE 1 — Preparación**

- Inspeccionar el proyecto.
- Configurar Ionic y Angular.
- Verificar navegación tabs.
- Organizar carpetas.
- Configurar environments.

**FASE 2 — Servicios**

- Implementar PokemonService.
- Crear interfaces TypeScript.
- Configurar HttpClient.
- Probar consumo de JSON.

**FASE 3 — Catálogo**

- Listar Pokémon.
- Mostrar imágenes y tipos.
- Crear tarjetas.
- Implementar búsqueda.
- Agregar scroll progresivo.

**FASE 4 — Detalles**

- Mostrar estadísticas.
- Mostrar altura, peso y habilidades.
- Implementar modal o pantalla de detalles.

**FASE 5 — Tipos**

- Consultar los tipos.
- Implementar filtros.
- Mostrar Pokémon correspondientes.

**FASE 6 — Mi equipo**

- Crear TeamService.
- Guardar en localStorage.
- Agregar y eliminar Pokémon.
- Validar límite de seis.
- Crear resumen del equipo.

**FASE 7 — Diseño**

- Personalizar colores.
- Mejorar tarjetas.
- Optimizar diseño móvil.
- Revisar estados de carga y errores.

**FASE 8 — Calidad y entrega**

- Ejecutar npm run build.
- Corregir problemas.
- Preparar README.md.
- Preparar IA.md.
- Verificar archivos.
- Preparar GitHub.

## 20. RESULTADO FINAL ESPERADO

Al terminar quiero tener:

- Una aplicación Ionic + Angular completamente funcional.
- Tres pestañas navegables.
- Una Pokédex con datos reales.
- Un buscador de Pokémon.
- Un sistema de detalles y estadísticas.
- Una sección de tipos.
- Un sistema para crear mi propio equipo.
- Persistencia del equipo.
- Una interfaz moderna y responsive.
- Manejo correcto de errores.
- Indicadores de carga.
- Servicios y environments correctamente configurados.
- Código limpio y entendible.
- README.md completo.
- IA.md completo.
- Compilación exitosa.
- Proyecto preparado para GitHub.

No quiero una implementación incompleta ni botones de adorno.

Al finalizar, mostrame un resumen de los archivos creados y modificados, las funcionalidades implementadas, los comandos ejecutados y los resultados de compilación.

También explicame brevemente cómo funciona la arquitectura para que pueda defender el proyecto ante el profesor.

**EMPEZÁ AHORA. Primero inspeccioná el proyecto actual y luego desarrollá todas las fases, respetando los requisitos anteriores.**