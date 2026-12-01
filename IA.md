# Registro de uso de inteligencia artificial

## Mejoras del 1 de diciembre de 2026

Codex corrigió el oscurecimiento forzado de la WebView en Xiaomi y comprobó ambos temas con capturas del dispositivo. Posteriormente contrastó la consigna almacenada, repitió build, lint y 96 pruebas unitarias, y documentó los avisos actuales de dependencias en `docs/revision-entrega.md`. No actualizó dependencias ni cambió la visibilidad del repositorio.

A pedido del usuario se trasladó el selector de apariencia al encabezado junto a Mi equipo, como control compacto accesible, y se retiró de la tercera pestaña. Se añadió la recomendación de conexión al README. Se verificaron compilaciones, lint, 96 pruebas unitarias, 25 recorridos web, geometría móvil y seis recorridos nativos en el APK actualizado del Xiaomi.

En la continuación, Codex implementó descarga opcional de imágenes normal y shiny, persistencia binaria en IndexedDB, límite de 30 paquetes y 512 KiB por imagen, apertura directa de copias y borrado de imágenes con confirmación. Se mantuvieron las claves de datos existentes. Se corrigió el entorno de prueba de imágenes y una carrera de descarga en el test de importación. Pasaron 96 pruebas unitarias, 25 recorridos de navegador, build y lint; el recorrido offline desactiva red y caché HTTP. No se agregaron dependencias.

El APK se actualizó en el Xiaomi Mi 9T del usuario. Seis recorridos automatizados físicos aprobaron. MIUI rechazó la simulación de Atrás por USB; se dejó constancia de la omisión automática y el usuario confirmó personalmente que Atrás cierra la ficha. Esa confirmación manual se distingue de las pruebas de Codex.

Codex implementó la gestión de las 30 fichas guardadas (eliminación individual o total con confirmación y conservación de equipo/favoritos), icono y arranque Android vectoriales, adaptación nativa de la barra de estado al tema y ajustes pequeños en imágenes. Se usaron las Skills Angular, Ionic, Capacitor, frontend-design, web-design-guidelines y seguridad para el almacenamiento. No se instalaron dependencias. Build, lint, 91 pruebas unitarias, 24 recorridos Chrome y seis recorridos Android aprobaron; el APK debug se actualizó en el emulador. Los commits separan cambios reales terminados, sin fechas simuladas. Compartir archivos nativos, ampliación del modo offline, funciones de juego y revisión de actualizaciones pendientes se reservan para etapas posteriores.

## Continuación del 10 de noviembre de 2026

Codex retomó las mejoras cuya última ejecución de pruebas había quedado bloqueada por el límite de revisión automática. El reintento se ejecutó: 89 pruebas en 16 archivos aprobadas. Se completaron especies con descripciones por juego, variedades y shiny, movimientos por juego/método, preferencias persistentes, orden de resultados cargados, apariencia y últimas 30 fichas básicas offline. Se aplicaron las Skills Angular, Ionic y diseño, conservando las reglas de validación y almacenamiento de seguridad ya consultadas.

La revisión de Chrome encontró y permitió corregir la precedencia de estilos oscuros y la falta del código del modal offline tras recargar. Si existen fichas guardadas, se prepara el módulo del detalle mientras hay conexión; no se promete iniciar la web offline. Se ajustó el cambio de juego para reiniciar el método y se sustituyó la imagen offline por un símbolo local. Build y lint pasan; 23 recorridos de navegador aprobaron. Se volvió a comprobar el modal tras su último ajuste visual. No se instalaron dependencias ni se generó un APK; Android Studio queda a cargo del usuario y la instalación de la plataforma requiere autorización previa.

Los datos proceden de [PokéAPI](https://pokeapi.co/docs/v2/). El juego seleccionado determina el aprendizaje de movimientos, mientras sus parámetros son actuales. No se atribuyen estas pruebas automatizadas al estudiante ni se afirma una prueba física Android. El combate contra bot sigue pendiente.

## Contexto

El 30 de noviembre de 2026, con autorización del usuario, Codex instaló Temurin JDK 21 (archivo comprobado mediante SHA-256) y `@capacitor/android@8.5.3`, generó la plataforma nativa y configuró rutas locales excluidas de Git. Build web y lint aprobaron; Gradle generó el APK debug y apksigner verificó su firma. Cinco recorridos automatizados dentro de la WebView Android aprobaron, incluida navegación con botón Atrás y persistencia del equipo. Se registró una incidencia de System UI durante el arranque del emulador y una repetición correcta con menor carga. No se afirma validación en un celular físico. Las 29 alertas de npm audit quedaron documentadas; no se aplicaron actualizaciones automáticas ni se ejecutó de nuevo toda la suite web. Ver [guía Android](docs/android.md).

**Proyecto:** Pokédex Ultimate. **Materia:** Programación. **Institución:** Universidad del Norte, Paraguay. **Integrante registrado:** Rodrigo Cardozo. **Fecha de entrega:** 2 de diciembre de 2026.

Este documento permite distinguir el código asistido por IA, las comprobaciones ejecutadas por la herramienta y el trabajo humano efectivamente realizado. El estudiante debe revisar y comprender el código antes de defenderlo.

## Herramientas utilizadas

- **ChatGPT de OpenAI:** herramienta declarada en la consigna del proyecto para planificación y formulación de instrucciones. Esta sesión recibió el prompt maestro ya preparado; no permite certificar el proceso previo de redacción ni otras conversaciones.
- **Codex de OpenAI:** inspección del repositorio, implementación y organización del código, asistencia en comprobaciones y elaboración de la documentación dentro del proyecto.

## Objetivo del uso

- Planificar las etapas del proyecto y relacionarlas con los requisitos académicos.
- Generar y organizar código TypeScript, HTML y SCSS.
- Implementar componentes Ionic y navegación Angular.
- Integrar las respuestas JSON de PokéAPI mediante HttpClient.
- Implementar reglas de equipo y persistencia con `localStorage`.
- Detectar y corregir errores mediante compilación, pruebas y análisis estático disponibles.
- Preparar documentación técnica y una guía para explicar la arquitectura.

## Prompts principales

El [prompt maestro completo](docs/prompts/prompt-maestro.md) reproduce el archivo recibido del usuario, sin resumir sus requisitos. Solicitó una aplicación Ionic + Angular Standalone llamada Pokédex Ultimate, tres pestañas, API real, equipo persistente, documentación académica y validaciones verificables.

Durante esta implementación, Codex dividió el trabajo en instrucciones internas de colaboración. Los siguientes puntos resumen esos encargos; **no son nuevas solicitudes del usuario ni transcripciones literales de sus mensajes**:

1. Crear interfaces, servicios de PokéAPI y equipo, environments y pruebas de reglas, persistencia y consultas.
2. Implementar las pantallas Tipos y Mi equipo con paginación, errores, confirmación de vaciado y resumen calculado.
3. Preparar README, registro de IA, guía de defensa y espacio para capturas, conservando el prompt original y sin inventar verificaciones.
4. Integrar catálogo, búsqueda, tarjetas, modal, navegación y estilos; ejecutar los controles disponibles y corregir los problemas encontrados.

### Prompts adicionales del estudiante

Agregar aquí nuevas instrucciones relevantes conservando el texto y su fecha real:

| Fecha | Herramienta | Prompt o enlace al archivo | Resultado y revisión realizada |
| --- | --- | --- | --- |
| Pendiente | — | — | — |

## Partes asistidas por IA

La implementación nueva de Pokédex fue asistida por Codex. Se partió de una aplicación Ionic tabs existente, que incluía trabajo previo de galería de fotos. Esa configuración fue inspeccionada y la galería se respaldó localmente antes de sustituir su pantalla. No se atribuye a esta sesión la creación de todo el repositorio original.

| Archivos o área | Alcance de la asistencia |
| --- | --- |
| `src/app/models/` | Interfaces para respuestas de la API y resumen de Pokémon |
| `src/app/services/pokemon.service.ts` | Consultas HTTP tipadas, paginación, reutilización de consultas y tratamiento de errores |
| `src/app/services/team.service.ts` | Estado compartido, límite de seis, duplicados y persistencia local |
| `src/environments/` y `src/main.ts` | URL base y configuración HTTP standalone |
| `src/app/tab1/` | Catálogo, búsqueda y carga progresiva |
| `src/app/tab2/` | Tipos desde la API y resultados por selección |
| `src/app/tab3/` | Equipo, eliminación, confirmación de vaciado y composición por tipos |
| `src/app/shared/` | Tarjetas reutilizables, acciones y presentación visual |
| `src/app/pokemon-detail/` | Modal con datos y estadísticas oficiales |
| `src/app/tabs/` y rutas | Navegación de tres pestañas con nombres e iconos propios |
| `src/global.scss` y `src/theme/` | Identidad visual y adaptación a distintos tamaños |
| `src/assets/pokemon-placeholder.svg` | Ilustración local de reemplazo cuando no está disponible la imagen del Pokémon |
| `src/index.html`, `package.json`, `package-lock.json`, `ionic.config.json` y `capacitor.config.ts` | Identidad del proyecto y metadatos de la aplicación; no implican una compilación Android verificada |
| Pruebas del proyecto | Actualización o creación de controles automatizados sobre el comportamiento |
| `README.md`, `IA.md` y `docs/` | Documentación técnica, consigna original y guía de defensa |
| `.gitignore` | Exclusión de archivos generados, privados y respaldos locales |

Los detalles finales de ejecución y las limitaciones se registran en [docs/verificacion.md](docs/verificacion.md) y en la sección de verificación del [README](README.md). Los datos que aparecen en la aplicación proceden de PokéAPI; los datos de prueba simulados, cuando se utilizan, pertenecen únicamente a las pruebas automatizadas.

## Comprobaciones realizadas con asistencia de IA

El **5 de noviembre de 2026**, Codex ejecutó la compilación de producción, las pruebas unitarias y el análisis estático. La ejecución final de compilación terminó sin errores ni advertencias, las **49 pruebas de 10 archivos** pasaron y lint terminó correctamente.

Codex también preparó y ejecutó recorridos de interacción en Chrome contra la aplicación local con consultas reales a PokéAPI. Las comprobaciones de desconexión y respuestas inexistentes generan fallos esperados deliberadamente para evaluar su tratamiento. Los resultados finales de esos recorridos se detallan en el informe de verificación.

Las capturas incluidas en `docs/capturas/` fueron obtenidas por Codex en Chrome. Las vistas móviles corresponden a tamaños de ventana emulados; no prueban una instalación en un teléfono Android. La revisión visual de catálogo y detalles fue realizada por Codex y no se atribuye al estudiante.

El script reproducible se conserva en `scripts/browser-smoke.mjs`. Los registros técnicos temporales y perfiles de navegador permanecen en `.artifacts/`, excluida de Git. La documentación compartida conserva resultados resumidos y capturas de la aplicación, sin publicar perfiles de navegador ni rutas personales de la máquina.

Se consultaron las referencias oficiales enlazadas en el README: PokéAPI, configuración HTTP y compatibilidad de Angular, y `ion-infinite-scroll` de Ionic. No se afirma que esta asistencia haya sustituido las pruebas humanas o la validación Android pendientes.

## Modificaciones humanas

**No se registran modificaciones humanas posteriores a la implementación en esta sesión.** Esta afirmación no excluye el trabajo previo que ya existía en el repositorio. El estudiante debe completar la tabla solamente con acciones que haya realizado efectivamente.

| Fecha | Autor | Archivo o funcionalidad | Cambio realizado | Motivo y verificación |
| --- | --- | --- | --- | --- |
| Pendiente | — | — | — | — |

## Revisión y pruebas humanas

El usuario confirmó la carga correcta de la versión web en su Android. No se atribuye a esa respuesta una validación de todos los recorridos, un APK ni una aprobación general de la interfaz.

| Fecha | Persona | Dispositivo / navegador | Caso revisado | Resultado / evidencia |
| --- | --- | --- | --- | --- |
| 5 de noviembre de 2026 | Usuario del proyecto | Android; modelo y navegador no especificados | Carga de la versión web por la red local | Confirmó: «Sí, carga correctamente» |

## Responsabilidad académica

La asistencia de IA no sustituye la comprensión del proyecto. Para la defensa, se recomienda seguir el flujo de una consulta desde la página hasta el servicio, explicar las interfaces y las conversiones de unidades, demostrar el límite de seis integrantes y distinguir la persistencia local de una base de datos remota. La [guía de defensa](docs/defensa.md) acompaña esa revisión, sin afirmar que ya se realizó.

## Ampliación solicitada el 5 de noviembre de 2026

El usuario autorizó todas las mejoras propuestas con el mensaje: «si hazlo todo». Confirmó: «tengo un celular android pero no tengo android studio».

Codex implementó búsqueda parcial con índice de nombres, orden del equipo persistido mediante ion-reorder y botones, traducción del tipo especial shadow y descripciones de habilidades de PokéAPI, y un comparador de dos Pokémon con seis estadísticas y totales calculados. Se modificaron servicios, catálogo, detalles, equipo y componentes compartidos; se añadieron `pokemon-compare/`, `ability-info.component.ts` y pruebas en `services/improvements.spec.ts`. Se ampliaron los recorridos de navegador y las capturas.

Se preparó el servidor web de la red local para una prueba en el Android del usuario. El usuario confirmó posteriormente que la aplicación carga correctamente en el teléfono. Sigue pendiente registrar cada recorrido funcional en ese dispositivo. No se instaló Android Studio ni se generó un APK.
## Filtro por generaciones

El usuario pidió mejoras como filtros por generación y solicitó opciones futuras, mencionando un combate contra bot como posible ampliación. Codex añadió el filtro por generación combinado con la búsqueda, limpieza de filtros, conteo de coincidencias y carga ampliable. No se implementó combate: permanece como propuesta.

La lista y las especies se obtienen de PokéAPI. Se consulta la variedad predeterminada de cada especie para evitar asumir que especie y Pokémon tienen el mismo nombre (por ejemplo, Deoxys). Se añadieron interfaces en `models/pokemon-generation.model.ts`, métodos y cachés en PokemonService, controles del catálogo y ocho pruebas nuevas. El recorrido real añadió selección de generaciones II/III, búsqueda, paginación, limpieza y vista móvil. Esta función nueva no tiene todavía una confirmación de prueba humana en el teléfono.
## Continuación del 9 de noviembre de 2026

Tras crear AGENTS.md a pedido del usuario, Codex retomó las mejoras pendientes sobre la arquitectura existente. Consultó las Skills ionic-angular, angular-developer, security-best-practices y frontend-design, aplicando sus recomendaciones compatibles con Ionic 9, Angular 22 sin Zone.js y el estilo actual. No instaló dependencias.

Se completaron filtros combinados de tipo/generación/búsqueda, cadenas de evolución navegables con condiciones, afinidades defensivas y hasta 20 copias de equipos con nombre. Se conservaron la clave y los datos del equipo actual, las tres pestañas y los componentes existentes. El combate contra bot permanece pendiente por indicación del usuario.

Verificación de esta ampliación: compilación de producción correcta, lint aprobado, 64 pruebas en 12 archivos y 16 recorridos de Chrome con PokéAPI real, sin errores de consola, excepciones JavaScript ni fallos de red inesperados. Se añadieron cuatro capturas móviles y se verificó HTTP 200 en la dirección LAN actual. Estas comprobaciones automatizadas no equivalen a una prueba humana de las funciones nuevas ni a una compilación Android nativa.

## Favoritos, análisis defensivo y traslado de equipos

El usuario aceptó la recomendación de implementar favoritos, análisis defensivo y exportación/importación, y compartió https://serebii.net/ como referencia. Codex consultó la portada y la ficha de Charizard y documentó ideas futuras en docs/referencias-serebii.md. La aplicación sigue usando PokéAPI; no se copió la base de datos de Serebii.

Se añadieron servicios y componentes independientes, reutilizando las tarjetas, la biblioteca de equipos, el cálculo de tipos y la consulta de Pokémon existentes. Los favoritos usan una clave separada; el análisis cancela peticiones al cerrar o cambiar el equipo. Los archivos JSON contienen únicamente formato, versión, nombre e IDs; la importación obtiene los datos de PokéAPI y exige confirmar una nueva copia. No se instalaron dependencias ni se alteró la arquitectura.

Verificación final: 77 pruebas unitarias en 15 archivos, 19 recorridos de Chrome, build y lint aprobados; descarga real e importación del archivo comprobadas, tres capturas móviles nuevas. Las demás opciones (ordenación, recordar filtros, tema oscuro, fichas sin conexión y contenido adicional de especies) y el combate contra bot permanecen pendientes.
