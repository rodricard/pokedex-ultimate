# Prueba en Android por Wi-Fi

La aplicación puede probarse en Chrome del teléfono sin Android Studio. Esto verifica la versión web; no instala una aplicación nativa ni genera un APK.

1. Conectar computadora y teléfono a la misma red Wi-Fi.
2. Desde el proyecto, ejecutar `npm start -- --host 0.0.0.0 --port 8100`.
3. Abrir en Chrome del teléfono la dirección que la terminal muestra como **Network**, seguida de `/tabs/tab1`. El 10 de noviembre de 2026 se verificó `http://192.168.0.4:8100/tabs/tab1`; puede cambiar al reconectar la computadora.
4. Mantener el servidor y la computadora encendidos. Para detenerlo, usar Ctrl+C en su terminal.

Si la página no abre, comprobar que ambos equipos estén en la misma red, que no sea una red de invitados con aislamiento y que Windows permita Node.js en la red privada. No hace falta abrir puertos del router ni exponer la aplicación a Internet. Los permisos del firewall no fueron modificados automáticamente.

## Casos que debe comprobar el usuario

- Abrir las tres pestañas; comprobar que la barra inferior y botones sean accesibles.
- Buscar «char», borrar la búsqueda y buscar «150»; revisar que el teclado no impida usar la pantalla.
- Abrir detalles, leer habilidades y desplazar hasta las seis estadísticas.
- Abrir el comparador, elegir dos nombres completos o números y probar una selección diferente.
- Agregar seis Pokémon, comprobar el límite y quitar un integrante.
- Abrir Ordenar equipo, arrastrar un integrante y usar las flechas; recargar y verificar que conserva el orden.
- Cancelar y confirmar Vaciar equipo.
- Girar la pantalla; revisar espacios, imágenes y ausencia de desplazamiento horizontal.
- Revisar el botón Atrás de Chrome y cómo se cierran los modales.
- Desconectar temporalmente la red, buscar un número no consultado y reintentar al reconectar.
- Marcar corazones, abrir Mis favoritos, buscar por número y filtrar por tipo; recargar y comprobar que se conservan sin ocupar lugares del equipo.
- Abrir Análisis defensivo del equipo, desplegar un tipo y cambiar un integrante; comprobar que el análisis se actualiza.
- En Equipos guardados, exportar JSON, localizar la descarga en el teléfono, seleccionar ese archivo para importar, elegir un nombre distinto y confirmar la copia. Verificar que el equipo actual no cambie.

El equipo pertenece al origen del navegador: `localhost:8100`, la IP local y el servidor de pruebas `127.0.0.1:4173` tienen almacenamientos diferentes. No se espera que compartan el equipo.

## Nuevos recorridos pendientes en el teléfono

- Abrir Charizard, comprobar la descripción española y cambiar su juego de origen. Alternar imagen normal/shiny y abrir la variedad Mega X.
- Desplegar movimientos, elegir juego y método, revisar niveles y cargar más. Comprobar que cambiar de juego reinicia el método.
- Combinar búsqueda, generación y tipo, elegir orden y recargar. El orden afecta solamente a los resultados cargados.
- Desplazar el catálogo, visitar otra pestaña y volver: comprobar que conserva la posición durante esa sesión.
- Elegir apariencia oscura y clara desde Mi equipo; recargar y probar Según el dispositivo.
- Abrir una ficha con Internet, cerrar el modal, desconectar y abrirla desde Fichas básicas guardadas. Debe mostrar fecha y seis estadísticas. Reconectar y actualizar.

## Resultado

Servidor accesible desde la computadora: verificado. El 5 de noviembre de 2026, el usuario confirmó desde su Android: «Sí, carga correctamente». Esto confirma la carga de la versión web en el teléfono; no certifica cada caso de la lista ni una instalación nativa. Modelo y navegador no especificados; registrar las comprobaciones adicionales en IA.md.
