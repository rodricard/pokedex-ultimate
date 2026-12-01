# Pokédex Ultimate

Aplicación móvil y web desarrollada con Ionic y Angular para explorar el universo Pokémon, consultar estadísticas, comparar Pokémon y crear equipos personalizados. Los datos se obtienen de [PokéAPI](https://pokeapi.co/) en formato JSON.

**Alumno:** Rodrigo Cardozo  
**Materia:** Programación VI  
**Institución:** Universidad del Norte, Paraguay  
**Entrega:** 2 de diciembre de 2026

![Catálogo de Pokémon](docs/capturas/catalog-desktop.png)

## Funcionalidades

- Catálogo con búsqueda por nombre o número, filtros por generación y tipo, y carga progresiva.
- Fichas con estadísticas, habilidades, evoluciones, variedades e imágenes shiny.
- Consulta de movimientos por juego y método de aprendizaje.
- Comparación de Pokémon y análisis de debilidades, resistencias e inmunidades.
- Creación y gestión de equipos de hasta seis integrantes, con análisis defensivo.
- Favoritos, equipos guardados e importación y exportación en formato JSON.
- Personalización de apariencia clara, oscura o según el dispositivo.
- Consulta sin conexión de hasta 30 fichas básicas guardadas e imágenes descargadas previamente.

## Tecnologías

- Ionic 9 y Angular 22
- TypeScript 6 y SCSS
- Capacitor 8 (Android)
- RxJS y HttpClient
- PokéAPI (JSON)
- localStorage e IndexedDB
- Vitest

## Instalación y ejecución

Entorno de desarrollo: Node.js 24.20.0 y npm 11.19.0.

```bash
npm ci
npm start
```

Abrir la dirección local indicada en la terminal. Se recomienda utilizar una conexión a Internet para acceder a toda la información de PokéAPI.

## Compilación y pruebas

```bash
npm run build
npm test -- --watch=false
npm run lint
```

La compilación web se genera en `www/`. Los resultados registrados de las pruebas están disponibles en la [documentación de verificación](docs/verificacion.md).

## Android

La aplicación dispone de una plataforma Android integrada mediante Capacitor. Para compilar e instalar el APK se requiere JDK 21 y SDK API 36. Consultar la [guía de compilación Android](docs/android.md).

## Estructura del proyecto

| Directorio | Contenido |
| --- | --- |
| `src/app/models/` | Modelos de datos |
| `src/app/services/` | Consultas a la API y persistencia |
| `src/app/shared/` | Componentes reutilizables |
| `src/app/tab1/`, `tab2/`, `tab3/` | Catálogo, tipos y equipo |
| `src/app/pokemon-detail/` | Fichas de Pokémon |
| `src/app/pokemon-compare/` | Comparación de Pokémon |
| `src/theme/` | Estilos y apariencia |
| `docs/` | Documentación y capturas |

## Documentación

- [Capturas de la aplicación](docs/capturas/README.md)
- [Guía técnica](docs/defensa.md)
- [Registro de asistencia de inteligencia artificial](IA.md)
