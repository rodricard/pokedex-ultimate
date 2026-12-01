# Pokédex Ultimate

Aplicación Ionic + Angular para explorar Pokémon, comparar sus estadísticas y armar equipos de hasta seis integrantes. Los datos provienen de [PokéAPI](https://pokeapi.co/).

Proyecto de Programación — Universidad del Norte, Paraguay. **Integrante:** Rodrigo Cardozo.

> **Para una mejor experiencia, se recomienda mantener una conexión a Internet.** El catálogo, las búsquedas y la información ampliada consultan PokéAPI. Sin conexión podés consultar las fichas guardadas y las imágenes que hayas descargado previamente; tu equipo y tus favoritos permanecen en el dispositivo.

![Catálogo de Pokémon](docs/capturas/catalog-desktop.png)

## Funcionalidades

- Catálogo con carga progresiva, búsqueda por nombre o número y filtros combinados por generación y tipo.
- Fichas con estadísticas, habilidades, evoluciones, variedades, imágenes shiny y descripciones en español cuando estén disponibles.
- Movimientos filtrados por juego y método de aprendizaje.
- Comparación de dos Pokémon y consulta de debilidades, resistencias e inmunidades.
- Equipo de hasta seis Pokémon, ordenable, con análisis defensivo y copias guardadas con nombre.
- Favoritos independientes del equipo y exportación/importación de equipos en JSON.
- Filtros y orden persistentes; apariencia clara, oscura o según el dispositivo.
- Consulta de las últimas 30 fichas básicas visitadas cuando falla la conexión, con eliminación individual o total confirmada.

## Tecnologías

Angular 22 · Ionic 9 · TypeScript 6 · Capacitor 8 · RxJS · SCSS · Vitest.

La aplicación utiliza componentes standalone, signals y servicios con HttpClient. Las versiones exactas de las dependencias están registradas en `package-lock.json`.

## Ejecutar el proyecto

Entorno utilizado: **Node.js 24.20.0** y **npm 11.19.0**.

Desde la carpeta del proyecto:

```bash
npm ci
npm start
```

Abrí la dirección local que indique la terminal. No hace falta instalar Ionic CLI globalmente para usar estos comandos.

Si ya tenés Ionic CLI instalado, también podés ejecutar `ionic serve`. Para una instalación que actualice la resolución del lockfile existe `npm install`; para reproducir la entrega se recomienda `npm ci`.

Entrega prevista: **2 de diciembre de 2026**. Repositorio: [rodricard/pokedex-ultimate](https://github.com/rodricard/pokedex-ultimate). El informe PDF se prepara por separado.

## Compilación y pruebas

```bash
npm run build
npm test -- --watch=false
npm run lint
```

La compilación de producción se genera en `www/`.

Verificación del **1 de diciembre de 2026**: 96 pruebas unitarias, 25 recorridos web y seis recorridos automáticos en Xiaomi Mi 9T aprobados; botón Atrás confirmado manualmente. El alcance y las actualizaciones están documentados en [Verificación](docs/verificacion.md).

## Almacenamiento y límites

- Equipos, favoritos y preferencias se guardan en el navegador mediante `localStorage`. No se sincronizan entre dispositivos; borrar los datos del sitio elimina lo guardado.
- La ordenación afecta solamente a los resultados cargados.
- Las fichas guardadas se abren directamente sin Internet. Desde una ficha actualizada se pueden descargar sus imágenes normal y shiny: hasta 30 paquetes, con un máximo de 1 MiB por paquete. Descripciones, evoluciones y movimientos adicionales requieren conexión. El inicio de la web sin Internet no está garantizado; la APK incluye los archivos de la aplicación.
- El juego seleccionado filtra el aprendizaje de movimientos; sus valores de potencia, precisión, PP, tipo y categoría son los actuales de PokéAPI.
- El análisis defensivo considera tipos actuales, sin habilidades, objetos ni reglas históricas. No incluye simulación de combates.

## Android

La versión web puede probarse desde Chrome del teléfono siguiendo la [guía de prueba por Wi-Fi](docs/prueba-android.md).

La plataforma nativa está en `android/`. El APK de depuración se genera en `android/app/build/outputs/apk/debug/app-debug.apk`; requiere JDK 21 y SDK API 36. Consultá la [guía de compilación Android](docs/android.md) para configurar Android Studio, compilar e instalar. El APK no se incluye en Git y no es una versión firmada para Google Play.

## Organización

- `src/app/models/`: modelos de datos.
- `src/app/services/`: consultas a PokéAPI, estado y persistencia.
- `src/app/shared/`: componentes y acciones reutilizables.
- `src/app/tab1/`, `tab2/` y `tab3/`: catálogo, tipos y equipo.
- `src/app/pokemon-detail/` y `pokemon-compare/`: fichas y comparación.
- `src/theme/` y `src/global.scss`: tema y estilos comunes.
- `docs/`: documentación y capturas.

## Documentación

- [Guía técnica y defensa del proyecto](docs/defensa.md).
- [Resultados de verificación](docs/verificacion.md).
- [Capturas de la aplicación](docs/capturas/README.md).
- [Registro del uso de inteligencia artificial](IA.md): herramientas utilizadas y alcance de la asistencia.
