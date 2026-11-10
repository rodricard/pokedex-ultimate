# Pokédex Ultimate

Aplicación Ionic + Angular para descubrir Pokémon, explorar sus tipos y construir un equipo de hasta seis integrantes. Consume datos JSON de [PokéAPI](https://pokeapi.co/) y guarda el equipo en el navegador mediante `localStorage`.

## Proyecto académico

| Dato | Información |
| --- | --- |
| Universidad | Universidad del Norte, Paraguay |
| Materia | Programación |
| Entrega | 2 de diciembre de 2026 |
| Puntaje máximo | 20 puntos |
| Integrante | Rodrigo Cardozo |
| Otros integrantes | Pendiente de completar, si corresponde |

El objetivo es demostrar navegación con Ionic, consumo de una API REST, componentes interactivos, separación de responsabilidades y persistencia local. La guía [Defensa del proyecto](docs/defensa.md) explica las decisiones técnicas y su relación con los indicadores académicos.

## Funcionalidades

- **Pokémon:** catálogo con imágenes, números, tipos e indicador de pertenencia al equipo. Carga inicial de 24 resultados y carga progresiva con `ion-infinite-scroll`.
- **Filtros combinados:** generación de origen y tipo, junto con nombre parcial o número nacional, contador de coincidencias y limpieza de filtros. Al elegir una generación se muestra la variedad predeterminada de las especies que debutaron en ella.
- **Búsqueda:** por nombre parcial de la API o número, aunque el Pokémon todavía no esté cargado. Ejemplos: `pikachu`, `25` o `mewtwo`. Los nombres de la API están en inglés; algunas formas utilizan guiones.
- **Detalles:** modal con imagen, altura en metros, peso en kilogramos, habilidades traducidas y sus descripciones desde PokéAPI, y seis estadísticas oficiales. Si no hay descripción española se identifica el texto inglés.
- **Comparador:** dos Pokémon elegidos por nombre completo o número, seis estadísticas lado a lado, totales calculados y validación de selecciones diferentes.
- **Tipos:** lista obtenida de la API, selección visual y resultados cargados en grupos de 24.
- **Mi equipo:** agregar, quitar, evitar duplicados, respetar el límite de seis y vaciar con confirmación. Incluye resumen de tipos y orden persistente mediante arrastre o botones accesibles.
- **Equipos guardados:** hasta 20 copias con nombre de entre 1 y 40 caracteres, sin nombres repetidos. Cargar, renombrar, actualizar o eliminar desde Mi equipo. Los cambios del equipo actual no modifican una copia hasta elegir Actualizar; cargar una copia pide confirmación.
- **Favoritos:** colección de hasta 200 Pokémon, independiente del equipo. Corazones en las tarjetas y sección Mis favoritos con búsqueda por nombre/número y tipo; se conserva en el mismo navegador y origen.
- **Análisis defensivo del equipo:** cuenta integrantes débiles, resistentes, inmunes y neutrales por tipo atacante, identifica debilidades compartidas y ×4, y se actualiza al cambiar integrantes. Se consulta al abrir la sección y no contempla habilidades, objetos ni teracristalización.
- **Exportar/importar equipos:** descarga JSON del equipo actual o de una copia. Archivos de hasta 64 KB, formato versionado e IDs únicos de uno a seis integrantes. La importación requiere Internet, verifica los Pokémon en PokéAPI y muestra una vista previa antes de guardar una nueva copia; conserva el equipo actual y las copias existentes.
- **Evoluciones:** cadena con ramas, condiciones alternativas y navegación a la ficha de cada especie. Las condiciones proceden de PokéAPI, pueden variar por juego y algunos nombres de objetos o versiones permanecen en inglés.
- **Debilidades y resistencias:** multiplicadores de daño recibido según los tipos actuales, incluyendo tipos dobles e inmunidades. No contempla habilidades, objetos ni diferencias históricas entre juegos.
- **Persistencia:** el equipo se recupera al volver a abrir la aplicación en el mismo navegador y origen. Borrar los datos del sitio también borra el equipo; no hay sincronización entre dispositivos.
- **Estados de interfaz:** carga, ausencia de resultados, errores con reintento y una imagen de reemplazo cuando falta una ilustración.

- **Especies y variedades:** descripción en español con juego de origen (inglés identificado si falta traducción), categoría, selección de variedades e imagen shiny cuando exista.
- **Movimientos por juego:** filtro por juego y método de aprendizaje, nivel y detalles traducidos; carga en tandas de 12. Tipo, potencia, precisión, categoría y PP corresponden a los valores actuales de PokéAPI, no a cada versión histórica.
- **Preferencias del catálogo:** conserva búsqueda, generación, tipo y orden entre recargas. Ordena solamente los resultados cargados; conserva la posición al volver entre pestañas durante la sesión.
- **Apariencia:** clara, oscura o según el dispositivo, configurable desde Mi equipo y persistente.
- **Fichas básicas sin conexión:** conserva las últimas 30 fichas visitadas, sin duplicados, con fecha. Permite recuperar tipos, medidas, nombres de habilidades y estadísticas cuando falla la consulta. No descarga imágenes ni secciones adicionales; no garantiza iniciar la web sin Internet.

La consulta a PokéAPI requiere conexión. La aplicación no implementa un backend propio ni una cuenta de usuario.

## Tecnologías

Versiones detectadas en el entorno de desarrollo al comenzar esta implementación:

| Tecnología | Versión |
| --- | --- |
| Node.js | 24.20.0 |
| npm | 11.19.0 |
| Angular | 22.1.7 |
| Angular CLI | 22.1.8 |
| Ionic Angular | 9.0.7 |
| Ionic CLI | 7.2.1 |
| TypeScript | 6.0.3 |
| RxJS | Serie 7.8 |
| Capacitor Core / CLI | 8.5.3 |

También se utilizan HTML, SCSS, Ionicons, Angular Router, Angular HttpClient, signals y Vitest. `package-lock.json` registra las versiones resueltas. Se reutilizó la plantilla oficial Ionic tabs con Angular Standalone del proyecto existente.

## Instalación y ejecución

Requisitos: Node.js 24.20.0 o una versión compatible con las dependencias del proyecto, npm, Git y acceso a Internet. Para usar el comando `ionic`, debe estar disponible Ionic CLI en el entorno.

Desde la carpeta del proyecto:

```bash
npm install
ionic serve
```

También se puede iniciar el servidor Angular con `npm start`. La terminal muestra la dirección local que debe abrirse en el navegador.

Para reproducir estrictamente las dependencias del archivo de bloqueo en una instalación limpia, puede utilizarse `npm ci` en lugar de `npm install`.

## Compilación y controles

```bash
npm run build
npm test -- --watch=false
npm run lint
```

La compilación de producción se escribe en `www/`, carpeta excluida de Git. `angular.json` reemplaza `environment.ts` por `environment.prod.ts` en producción.

### Estado de verificación

Verificaciones actualizadas por Codex el **10 de noviembre de 2026**. Este registro distingue pruebas automatizadas, conexión real y revisión visual; las respuestas simuladas de las pruebas unitarias no demuestran por sí solas disponibilidad de PokéAPI. El alcance y las limitaciones están detallados en [docs/verificacion.md](docs/verificacion.md).

| Verificación | Estado |
| --- | --- |
| Compilación de producción | `npm run build`: exitosa, sin advertencias en la ejecución final |
| Pruebas automatizadas | `npm test -- --watch=false`: 89 pruebas aprobadas en 16 archivos |
| Análisis estático | `npm run lint`: todos los archivos analizados pasan |
| Consultas a PokéAPI real | Aprobadas; detalles en tandas con concurrencia máxima de seis |
| Navegación e interacciones en navegador | 23 recorridos aprobados; sin errores de consola ni excepciones JavaScript |
| Revisión visual móvil y escritorio | Catálogo y detalles revisados; vistas móviles de 390 y 320 px sin desborde horizontal observado |
| Android físico (versión web) | El usuario confirmó que carga correctamente en su teléfono el 5 de noviembre de 2026; recorridos completos pendientes |
| APK | No generado; plataforma nativa Android no configurada |

Capacitor está presente en las dependencias, pero eso no equivale a tener una aplicación Android compilada. No se incluyen instrucciones de generación de APK porque ese flujo aún no está configurado y verificado.

## Fuente de datos y arquitectura

Base de la API: `https://pokeapi.co/api/v2`.

| Recurso | Uso |
| --- | --- |
| `/pokemon?offset=…&limit=24` | Página del catálogo |
| `/pokemon/{id}` o `/pokemon/{name}` | Información de un Pokémon y búsqueda |
| `/type` | Lista de tipos disponibles |
| `/type/{name}` | Pokémon que pertenecen al tipo seleccionado y relaciones de daño |
| `/generation` y `/generation/{name}` | Generaciones disponibles y sus especies |
| `/pokemon-species/{name}` | Variedad predeterminada y referencia a la cadena de evolución |
| `/evolution-chain/{id}` | Especies, ramas y condiciones de evolución |
| `/ability/{name}` | Nombre y descripción de habilidades en español, con caché |
| `/move/{name}` | Detalles actuales y traducciones de movimientos |

Las URL se construyen en los servicios a partir del environment. Las páginas no realizan peticiones HTTP directamente. `PokemonService` obtiene los detalles de cada grupo con un máximo de seis solicitudes simultáneas y reutiliza consultas mediante una caché en memoria. `PokemonResearchService` valida las descripciones y los movimientos, limita las consultas de movimientos a cuatro simultáneas y conserva una caché acotada. La búsqueda espera 400 ms y obtiene un índice de nombres desde la API, reutilizado en memoria. Busca fragmentos en todo ese índice y carga detalles en tandas de 24; el botón de más coincidencias amplía los resultados. Para números consulta directamente el detalle.

`TeamService` conserva el equipo actual y `TeamLibraryService` administra las copias con nombre bajo una clave independiente, sin migrar ni borrar el equipo anterior. Ambos escriben en almacenamiento antes de actualizar sus signals. `PokemonInsightsService` consulta y valida las evoluciones y relaciones de tipos; construye sus URL desde el environment y permite reintentar errores. Los componentes compartidos evitan repetir las tarjetas, acciones y nuevas secciones.

El combate contra bot permanece pendiente de análisis y no forma parte de esta versión.

La revisión de Serebii solicitada por el usuario y las ideas para futuras ampliaciones están en [docs/referencias-serebii.md](docs/referencias-serebii.md). La aplicación continúa usando PokéAPI; no descarga contenido de Serebii.

```text
src/
  app/
    models/                 Interfaces de las respuestas y del equipo
    services/               PokéAPI y persistencia del equipo
    shared/                 Tarjetas, acciones y presentación de tipos
    pokemon-detail/         Modal de detalles y estadísticas
    tabs/                   Contenedor y rutas de las tres pestañas
    tab1/                   Catálogo y búsqueda
    tab2/                   Explorador de tipos
    tab3/                   Gestión del equipo
  environments/             Configuración de desarrollo y producción
  theme/                    Variables de color y tema
  global.scss               Estilos comunes
docs/
  capturas/                 Evidencias visuales e instrucciones
  prompts/                  Prompt maestro recibido
  defensa.md                Explicación para la presentación
  verificacion.md           Resultados y alcance de los controles ejecutados
IA.md                       Registro transparente del uso de IA
```

## Componentes Ionic

La aplicación integra `ion-searchbar`, `ion-card`, `ion-grid`, `ion-badge`, `ion-chip`, `ion-spinner`, `ion-progress-bar`, `ion-alert`, `ion-toast`, `ion-infinite-scroll`, `ion-button` e `ion-modal`. Sus usos concretos se explican en la [guía de defensa](docs/defensa.md).

## Capturas y entrega

Se incluyen capturas reales tomadas por Codex en Chrome, con vistas móviles emuladas y de escritorio. Consultá el [índice de capturas](docs/capturas/README.md). No equivalen a pruebas en Android físico.

![Catálogo en escritorio](docs/capturas/catalog-desktop.png)

<img src="docs/capturas/catalog-mobile-cards.png" width="390" alt="Catálogo en pantalla móvil emulada" />

Antes de la entrega:

1. Completar los integrantes del grupo y el registro de modificaciones humanas en [IA.md](IA.md).
2. Revisar la aplicación en una pantalla móvil y en escritorio, incluyendo conexión interrumpida y recarga con equipo guardado.
3. Actualizar capturas y resultados si se realizan cambios posteriores.
4. Volver a ejecutar compilación, pruebas y lint después de esos cambios; revisar los archivos que se incluirán en Git.
5. Preparar el repositorio y su enlace de entrega. La publicación remota requiere autorización del propietario.

## Git y GitHub

`.gitignore` excluye dependencias, compilaciones, cachés, respaldos locales, artefactos temporales y archivos privados habituales. El respaldo de la galería previa en `.local-backup/` es local y no forma parte de la entrega.

Los commits locales registran cambios realmente completados. El commit `e595225` contiene la configuración de Pokédex y los servicios de API y equipo persistente. El historial completo, incluidas las etapas posteriores de interfaz y documentación, puede consultarse con `git log --oneline`; no se reconstruyen commits históricos.

No se creó un repositorio remoto ni se ejecutó `git push` durante esta preparación. La publicación en GitHub y el enlace de entrega quedan pendientes de autorización del propietario.

## Uso de inteligencia artificial

[IA.md](IA.md) identifica las herramientas, el alcance de su asistencia, el prompt original y las tareas que requieren revisión o registro humano. No se atribuyen al estudiante pruebas ni modificaciones que no haya realizado.

## Referencias oficiales

- [Documentación REST de PokéAPI](https://pokeapi.co/docs/v2/): estructura y unidades de los datos utilizados.
- [Configuración de HttpClient en Angular](https://angular.dev/guide/http/setup): proveedor HTTP de la aplicación standalone.
- [Compatibilidad de versiones de Angular](https://angular.dev/reference/versions): referencia para el entorno de Angular, Node.js y TypeScript.
- [Componente ion-infinite-scroll de Ionic](https://ionicframework.com/docs/api/infinite-scroll): carga progresiva y finalización del evento de desplazamiento.

## Probar desde un teléfono Android

No requiere Android Studio para la versión web. La guía [Prueba en Android por Wi-Fi](docs/prueba-android.md) explica cómo abrir el servidor local y qué casos comprobar. El usuario confirmó que la versión web carga correctamente en su teléfono. Falta registrar los recorridos completos y el modelo/navegador; no se generó un APK.
