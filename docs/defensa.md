# Guía para defender Pokédex Ultimate

## Ampliación: información y preferencias

La ficha distingue especie, variedad y apariencia shiny. Las descripciones priorizan español y conservan el juego de origen. Los movimientos se filtran por juego y método de aprendizaje, pero sus valores de potencia, precisión, PP, tipo y categoría son actuales, no históricos. Se consultan al desplegar la sección, en tandas de 12 y con cuatro solicitudes simultáneas como máximo.

Los filtros y el orden se guardan en una clave independiente; la ordenación afecta a lo cargado. El tema permite seguir al sistema o elegir claro/oscuro. Las últimas 30 fichas básicas guardadas tienen fecha y pueden recuperarse si falla la conexión: no incluyen movimientos, evoluciones ni imágenes descargadas y no garantizan iniciar la web sin Internet. Las claves anteriores de equipos y favoritos se conservan.

## Explicación inicial

“Pokédex Ultimate es una aplicación Ionic con Angular Standalone. Tiene tres pestañas: una para buscar y explorar Pokémon, otra para consultar tipos y otra para administrar un equipo. Los datos provienen de PokéAPI y el equipo se guarda en el navegador.”

Esta frase es una ayuda para preparar la exposición. Conviene demostrar cada función con la aplicación ejecutándose y explicar el código con palabras propias.

## Cómo se organiza el código

| Capa | Archivos | Responsabilidad |
| --- | --- | --- |
| Configuración | [main.ts](../src/main.ts), [environments](../src/environments/environment.ts) | Proveedores de Angular y URL de la API |
| Navegación | [tabs.routes.ts](../src/app/tabs/tabs.routes.ts) | Relacionar cada ruta con su pestaña |
| Modelos | [pokemon.model.ts](../src/app/models/pokemon.model.ts), [pokemon-type.model.ts](../src/app/models/pokemon-type.model.ts) | Describir la estructura de los datos JSON |
| API | [pokemon.service.ts](../src/app/services/pokemon.service.ts) | Consultar Pokémon y tipos mediante HttpClient |
| Equipo | [team.service.ts](../src/app/services/team.service.ts) | Aplicar reglas y guardar la selección |
| Pantallas | [Catálogo](../src/app/tab1/tab1.page.ts), [Tipos](../src/app/tab2/tab2.page.ts), [Equipo](../src/app/tab3/tab3.page.ts) | Coordinar acciones y presentar el estado |
| Compartidos | `src/app/shared/` y `src/app/pokemon-detail/` | Reutilizar tarjetas, acciones y detalles |

Standalone significa que cada componente declara los componentes y utilidades que necesita en `imports`, sin organizar la aplicación mediante módulos propios `NgModule`.

`@Injectable({ providedIn: 'root' })` permite que Angular proporcione una instancia compartida del servicio. La inyección por constructor declara qué dependencia necesita ese servicio; por ejemplo, `HttpClient` para realizar consultas HTTP.

## Recorrido de una consulta

1. La página inicia su carga desde `ngOnInit` y muestra un indicador.
2. Llama un método de `PokemonService`.
3. El servicio construye la URL usando el environment y solicita JSON con `HttpClient`.
4. La página recibe el resultado y actualiza su estado. Angular refleja ese cambio en las tarjetas.
5. Si falla la consulta, se muestra un mensaje y una acción para volver a intentarlo.

Un `Observable` representa el resultado de una operación que puede completarse más adelante. RxJS permite combinar consultas, cancelar búsquedas anteriores y limitar cuántas solicitudes se ejecutan simultáneamente.

El catálogo pide 24 referencias y obtiene sus detalles con un máximo de seis solicitudes simultáneas. Al llegar al final se pide otro grupo. En Tipos, se obtiene la lista de referencias del tipo y se consultan los detalles de los grupos que el usuario solicita. La aplicación no descarga de entrada todos los detalles de la API.

La búsqueda por nombre filtra fragmentos en un índice completo obtenido de la API y descarga solo los detalles visibles. Un número consulta el detalle directamente. Así encuentra Pokémon fuera del catálogo cargado; la pausa de 400 ms evita consultas por cada pulsación.

## Datos y conversiones

Las interfaces describen las propiedades que la aplicación espera, pero TypeScript no transforma ni certifica por sí solo una respuesta remota. El servicio también trata errores y respuestas inesperadas.

| Dato de PokéAPI | Presentación |
| --- | --- |
| `id` | Número con al menos cuatro cifras, por ejemplo `#0001` |
| `height` | Decímetros divididos por 10 para obtener metros |
| `weight` | Hectogramos divididos por 10 para obtener kilogramos |
| `stats[].base_stat` | Valor oficial y barra relativa a 255 |
| `types` | Tipo o tipos recibidos de la API |
| `abilities` | Habilidades recibidas de la API |

La barra de estadísticas representa un valor base, no una probabilidad ni los puntos de un Pokémon entrenado. Los colores y traducciones de tipos son configuración visual; la lista disponible y las pertenencias proceden de la API.

## Equipo y persistencia

`TeamService` concentra la lógica para que las mismas reglas se apliquen al catálogo, a Tipos y al modal:

- Una incorporación se rechaza si el ID ya está en el equipo.
- Una incorporación se rechaza si ya hay seis integrantes.
- Quitar un integrante libera un espacio.
- Vaciar el equipo requiere confirmación en la pantalla.
- Guardar y recuperar el equipo corresponde al servicio, no al HTML.

Los signals contienen el estado reactivo. Cuando el equipo cambia, los componentes que leen ese estado actualizan el contador, los indicadores y las acciones. El resumen de tipos se calcula a partir del equipo real.

`localStorage` almacena texto: el servicio convierte el equipo a JSON al guardar y lo interpreta al recuperar. También debe considerar datos inválidos y fallas de almacenamiento. El alcance es el mismo navegador y origen; no es una cuenta sincronizada ni un servidor.

## Componentes Ionic que se pueden demostrar

| Componente | Acción o dato asociado |
| --- | --- |
| `ion-searchbar` | Introducir el nombre o número de búsqueda |
| `ion-card` | Presentar cada Pokémon |
| `ion-grid` | Distribuir tarjetas según el ancho disponible |
| `ion-badge` | Destacar números, tipos o cantidad de integrantes |
| `ion-chip` | Seleccionar y representar tipos |
| `ion-spinner` | Indicar consultas en curso |
| `ion-progress-bar` | Representar estadísticas |
| `ion-alert` | Confirmar el vaciado del equipo |
| `ion-toast` | Informar el resultado de una acción |
| `ion-infinite-scroll` | Solicitar más Pokémon al final del catálogo |
| `ion-button` | Agregar, quitar, reintentar y navegar |
| `ion-modal` | Abrir y cerrar los detalles de un Pokémon |

## Demostración sugerida

1. Abrir el catálogo y señalar imagen, número y tipos de una tarjeta.
2. Desplazarse hasta cargar un segundo grupo.
3. Buscar `mewtwo` o `150`, aunque no estuviera visible en el catálogo inicial.
4. Abrir sus detalles y explicar altura, peso, habilidades y estadísticas.
5. Agregarlo al equipo y comprobar el indicador de pertenencia.
6. Ir a Tipos, seleccionar uno y agregar un Pokémon desde esa sección.
7. Completar seis integrantes y comprobar que no se puede agregar un séptimo.
8. Recargar y mostrar que el equipo se conserva; quitar un integrante y volver a agregar.
9. Demostrar cancelación y confirmación al vaciar el equipo.
10. Probar un nombre inexistente y un fallo de red para mostrar los estados de error.

Esta lista propone una demostración: no certifica que ya se haya ejecutado.

## Relación con los indicadores académicos

| Indicador | Puntaje máximo | Evidencia que debe mostrarse |
| --- | --- | --- |
| Estructura y navegación | 3 | Tres pestañas con nombres, iconos y rutas funcionales |
| Consumo JSON | 4 | Servicio raíz, constructor, HttpClient, environments, `ngOnInit` y estados de carga/error |
| Componentes Ionic | 4 | Componentes anteriores en acciones funcionales |
| GitHub | 3 | Repositorio organizado, historial real, README y capturas reales; completar publicación autorizada |
| Originalidad | 3 | Identidad visual, equipo persistente y composición calculada |
| Uso de IA | 3 | IA.md, prompt maestro y registro honesto de intervenciones |

El cumplimiento final y la calificación corresponden al profesor. La existencia de archivos no sustituye la demostración funcional ni la revisión del repositorio entregado.

## Qué significa cada verificación

- **Build:** comprueba que el compilador puede generar la aplicación; no demuestra por sí solo todas las interacciones.
- **Pruebas de servicios:** verifican reglas y respuestas controladas; las simulaciones no comprueban disponibilidad de Internet.
- **Lint:** detecta problemas de estilo y ciertas prácticas de código.
- **Navegador real:** permite comprobar navegación, interacción, imágenes y presentación.
- **Dispositivo Android:** necesita su propia configuración y validación. No debe afirmarse que existe un APK verificado cuando solo se comprobó la aplicación web.

Los resultados realmente ejecutados se mantienen en [README.md](../README.md).

## Búsqueda parcial, orden y comparación

La búsqueda por nombre obtiene un índice de nombres y URLs de PokéAPI y filtra por fragmento. Ese índice no contiene los detalles de cada Pokémon: se consultan solo las coincidencias visibles, de a 24 y con concurrencia limitada. Un número continúa consultando el endpoint de detalle directamente.

El orden se controla en TeamService.reorder: valida los índices, mueve un integrante y escribe localStorage antes de actualizar el signal. La página escucha ionReorderEnd y completa el gesto dejando a Angular representar el nuevo orden. Las flechas permiten la misma operación sin arrastrar.

El comparador usa forkJoin para recibir ambos Pokémon, verifica que sus IDs sean distintos y presenta estadísticas identificadas por nombre. Los totales se calculan sumando las seis estadísticas; no son un pronóstico de combate.

Las habilidades consultan /ability/{name}: se selecciona un nombre español y la última entrada española de descripción disponible en la respuesta. Si solo hay inglés se indica explícitamente. Una falla permite reintentar sin perder el resto de la ficha.

## Cómo explicar el filtro por generación

`/generation` aporta las opciones; `/generation/{name}` aporta las especies de cada generación. El servicio filtra nombres o números nacionales y los ordena por número antes de solicitar los detalles visibles. Usa `/pokemon-species/{name}` para conocer la variedad predeterminada y luego consulta su Pokémon. Así no confunde una especie con una forma alternativa ni mantiene rangos de IDs escritos a mano.

El catálogo conserva la lista general mientras muestra los resultados filtrados. Cambiar generación o búsqueda cancela la consulta anterior con switchMap; limpiar restaura el catálogo. Cada tanda trabaja con hasta seis cadenas de solicitudes simultáneas y reutiliza cachés. El selector no representa todos los Pokémon que aparecen en los juegos de una región: representa las especies que debutaron en la generación.
## Filtros combinados, evoluciones y equipos guardados

El filtro de generación cruza los IDs nacionales de especies con los Pokémon base del tipo elegido antes de descargar detalles. Después aplica nombre o número y el límite visible. Las formas alternativas conservan su comportamiento en el catálogo sin generación; no sustituyen la variedad predeterminada al filtrar por generación.

PokemonInsightsService resuelve la especie del Pokémon (también para formas alternativas), consulta su cadena y recorre sus ramas conservando el padre y los métodos alternativos. Las URL de cadenas se reconstruyen con el environment. Las condiciones son informativas y dependen de lo registrado por PokéAPI y de la versión del juego.

Las afinidades multiplican las relaciones defensivas de ambos tipos. Dos debilidades dan ×4, dos resistencias ×0.25, una debilidad y una resistencia se cancelan; una inmunidad mantiene ×0. No es un simulador de combate: no calcula habilidades, objetos ni movimientos concretos.

TeamService sigue guardando el equipo actual. TeamLibraryService guarda hasta 20 copias bajo otra clave de localStorage; cargar una copia requiere confirmación y actualiza el equipo actual. Modificar el equipo no sobrescribe sus copias. Actualizar es una acción explícita. Se validan datos restaurados, integrantes, duplicados y nombres; una escritura fallida conserva el estado anterior.

Para demostrarlo: filtrar generación II y Agua, buscar «toto», abrir la cadena de Charizard y guardar/cargar dos equipos desde la tercera pestaña. El combate contra bot se analizará aparte.

## Favoritos y traslado de equipos

FavoritesService conserva resúmenes de hasta 200 Pokémon bajo una clave propia. La colección permite búsqueda local por nombre/número y tipo, independiente de los filtros del catálogo y del límite de seis integrantes. Las escrituras actualizan la memoria únicamente después de persistir correctamente.

TeamAnalysisService reutiliza las relaciones defensivas de PokemonInsightsService. Cuenta integrantes por categoría, no suma sus multiplicadores. El componente consulta solo cuando se abre, reacciona a cambios del equipo y cancela resultados anteriores. No incluye habilidades, objetos ni teracristalización.

TeamTransferService exporta JSON versionado con nombre e IDs en orden. La importación limita el archivo a 64 KB, valida formato, versión, nombre, cantidad y unicidad de IDs; obtiene detalles desde PokéAPI antes de mostrar la vista previa. No utiliza URLs ni imágenes del archivo. Confirmar guarda una copia nueva mediante TeamLibraryService; un nombre duplicado exige elegir otro. Esto permite trasladar equipos entre orígenes sin agregar cuentas o un backend.
