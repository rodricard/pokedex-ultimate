# Uso de inteligencia artificial — Pokédex Ultimate

**Alumno:** Rodrigo Cardozo  
**Materia:** Programación VI  
**Fecha:** 2 de diciembre de 2026

## 1. Herramientas utilizadas

- **ChatGPT (OpenAI):** planificación del proyecto, organización de requisitos y preparación de prompts.
- **Codex (OpenAI):** generación y modificación de código, corrección de errores, pruebas y documentación.

## 2. Prompts principales

Las siguientes instrucciones resumen las solicitudes y objetivos principales del desarrollo; no son transcripciones literales.

- Desarrollar una Pokédex con Ionic y Angular Standalone, tres pestañas y consumo de datos JSON desde PokéAPI.
- Incorporar búsqueda por nombre y número, filtros por tipo y generación, y carga progresiva de Pokémon.
- Mostrar estadísticas, habilidades, evoluciones, movimientos y afinidades de tipos.
- Implementar un equipo de hasta seis Pokémon con persistencia local, favoritos, comparación y exportación e importación de equipos.
- Incorporar preferencias de apariencia, variantes shiny y consulta de fichas guardadas sin conexión.
- Preparar la aplicación para Android y corregir errores de interfaz y funcionamiento.

El prompt inicial completo está disponible en [docs/prompts/prompt-maestro.md](docs/prompts/prompt-maestro.md).

## 3. Partes del código generadas con asistencia de IA

| Área | Implementación asistida |
| --- | --- |
| Modelos y servicios | Interfaces TypeScript, consultas HTTP a PokéAPI, gestión de equipos y almacenamiento local. |
| Environments | Configuración de la URL de la API y del entorno de ejecución. |
| Pestañas y navegación | Catálogo Pokémon, Tipos y Mi equipo; rutas e iconos. |
| Componentes y detalles | Tarjetas, fichas, estadísticas, evoluciones, movimientos y comparador. |
| Funciones adicionales | Favoritos, análisis defensivo, importación y exportación, preferencias y consulta offline. |
| Diseño y Android | Estilos SCSS, temas, adaptación móvil y configuración de Capacitor. |
| Pruebas y documentación | Pruebas automatizadas, instrucciones de ejecución y documentación técnica. |

Codex asistió en la implementación de la aplicación sobre una plantilla Ionic Tabs existente.

## 4. Modificaciones y correcciones posteriores

Durante el desarrollo se realizaron los siguientes ajustes con asistencia de Codex, a partir de solicitudes del estudiante y resultados de las pruebas:

- Mejoras en la búsqueda, los filtros y el ordenamiento de resultados.
- Corrección del cambio de juego y método en la consulta de movimientos.
- Ajustes del tema oscuro y del comportamiento visual en Android, incluida la WebView de Xiaomi.
- Reubicación del selector de apariencia en el encabezado de Mi equipo.
- Correcciones en la apertura de fichas offline y ampliación del almacenamiento opcional de imágenes mediante IndexedDB.
- Ajustes de persistencia, validación de equipos y pruebas de importación.

El estudiante definió y solicitó mejoras funcionales, autorizó su implementación y confirmó la carga de la versión web en Android y el cierre de la ficha mediante el botón Atrás en el dispositivo. Las modificaciones de código y las comprobaciones automatizadas descritas fueron asistidas por Codex.

## 5. Verificación

Según el registro de desarrollo del 1 de diciembre de 2026, se completaron la compilación de producción, el análisis estático, 96 pruebas unitarias, 25 recorridos web y seis recorridos automatizados en Android. Estas comprobaciones fueron ejecutadas con asistencia de Codex.

Para más detalles: [registro de verificación](docs/verificacion.md) y [revisión de entrega](docs/revision-entrega.md).
