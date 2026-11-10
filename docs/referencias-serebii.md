# Referencia de Serebii y posibles ampliaciones

Revisión realizada el 9 de noviembre de 2026 a pedido del usuario. Se consultaron la [portada de Serebii](https://serebii.net/) y la [ficha de Charizard](https://www.serebii.net/pokedex-sv/charizard/).

La ficha organiza información general, ubicaciones, movimientos, estadísticas y movimientos de crianza. Incluye imágenes normales y shiny, y distingue juegos o generaciones. Esa separación por versión es una referencia útil para no mezclar datos que cambian entre juegos.

## Opciones para una próxima etapa

1. Movimientos: elegir versión del juego y método de aprendizaje; mostrar nivel, tipo, potencia, precisión y PP cuando correspondan. Comprobar primero la cobertura de PokéAPI y representar datos ausentes claramente.
2. Ubicaciones: mostrar encuentros por juego cuando la API tenga registros. No interpretar la ausencia de registros como prueba de que un Pokémon no aparece en ese juego.
3. Variantes e imágenes shiny: aprovechar las imágenes disponibles en PokéAPI y distinguir especie, variedad y apariencia.
4. Información de especie: añadir descripción en español, categoría y datos de crianza cuando existan traducciones y registros adecuados.

Actualización del 10 de noviembre de 2026: se implementaron movimientos por juego y método, variedades, imágenes shiny y descripciones de especie con categoría y versión. Las ubicaciones y datos de crianza siguen pendientes. No se reproduce contenido de Serebii: PokéAPI continúa siendo la fuente de datos de la aplicación. El análisis defensivo implementado usa tipos actuales; no representa un simulador de combate ni reglas de todos los juegos.

También se implementaron ordenación de resultados cargados, filtros persistentes, tema oscuro y consulta sin conexión de las últimas 30 fichas básicas visitadas. Las imágenes y secciones adicionales requieren Internet; no se garantiza el arranque offline de la web. Los valores de los movimientos son actuales: el juego seleccionado filtra su aprendizaje, sin reconstruir estadísticas históricas. El combate contra bot se deja para el final, con análisis de reglas y alcance previo.
