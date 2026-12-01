# Verificación de Pokédex Ultimate

**Fecha de actualización:** 1 de diciembre de 2026. **Responsable de la ejecución:** Codex de OpenAI. Las comprobaciones descritas aquí no se atribuyen al estudiante. Las secciones históricas conservan sus fechas y resultados anteriores.

## Mejoras sencillas — 1 de diciembre de 2026

Revisión de cierre posterior: se repitieron build, lint y 96 pruebas unitarias, todos aprobados. La matriz de requisitos y la clasificación actual de los avisos de dependencias están en [Revisión previa a la entrega](revision-entrega.md). Las secciones siguientes conservan sus resultados históricos.

### Apariencia en el encabezado

El control de apariencia se trasladó desde Mi equipo al encabezado del catálogo, junto al acceso al equipo. Conserva los tres modos y la preferencia existente. Se verificó un área táctil de 44 × 44 px, icono centrado y ausencia de desborde a 320 px. El README recomienda Internet y distingue los contenidos offline.

Pasaron 96 pruebas unitarias, lint y 25 recorridos web; después del ajuste final de tamaño se repitió la compilación y se comprobó la geometría del botón. El APK final compiló, pasó verificación de firma y se instaló con `Success` en el Xiaomi. Los seis recorridos nativos aprobaron; algunos intentos previos se interrumpieron al conectar con una WebView que aún iniciaba o al esperar transiciones con la pantalla apagada. La comprobación manual de Atrás de la etapa anterior sigue documentada por separado.

### Ampliación offline

La versión posterior añade descarga explícita de imágenes normal/shiny, almacenamiento binario en IndexedDB y apertura directa de fichas guardadas. No depende de la caché HTTP. Se limitan origen, formato PNG y tamaño por imagen (512 KiB), con hasta 30 paquetes; una descarga fallida conserva la copia anterior. Permite borrar solo imágenes o eliminarlas junto a las fichas, conservando equipo y favoritos.

La versión se instaló en un Xiaomi Mi 9T físico: seis recorridos automáticos aprobaron, incluido shiny offline después de recargar; el usuario confirmó manualmente el botón Atrás. MIUI bloquea la inyección de ese botón por ADB, por lo que no se presenta como prueba automática aprobada. Ver [registro Android](android.md).

Build, lint y 96 pruebas unitarias en 17 archivos aprobaron. Los 25 recorridos Chrome aprobaron, incluida recarga seguida de desconexión y desactivación de caché HTTP: las dos imágenes se mostraron desde URLs locales `blob:`. Se corrigió una carrera del test de importación, esperando el evento de descarga completa de Chrome antes de leer el archivo. El APK debug compiló y su firma v2 fue verificada. Estos resultados no implican descargar todo el catálogo ni iniciar la web offline.

Build y lint aprobados; 91 pruebas unitarias en 16 archivos; 24 recorridos Chrome con API real; seis recorridos Android aprobados. La gestión de copias permite cancelar el borrado, quitar una ficha o borrar todas sin modificar equipo ni favoritos. Las pruebas cubren errores de escritura/eliminación y recuperación explícita de una colección corrupta.

Android incorpora icono y arranque vectoriales, y adapta el texto de la barra de estado al tema elegido. Las imágenes del catálogo se decodifican de forma asíncrona; catálogo y detalle evitan repetir la sustitución si falla también la imagen de respaldo. No se atribuye a estos cambios una mejora de velocidad medida en un teléfono real. El APK pasó compilación, instalación y verificación de firma; detalles en [Android](android.md).

La primera ejecución de Chrome de esta etapa no alcanzó a conectar con el navegador recién iniciado. Después se corrigió un selector del nuevo test, porque Ionic traslada `aria-label` al control interno. La ejecución final completa aprobó los 24 recorridos. Se conservaron las dependencias actuales y el cambio previo del usuario en `.vscode/extensions.json`.

Las secciones siguientes documentan verificaciones anteriores.

## Entorno

**Android nativo, 30 de noviembre de 2026:** se generó e instaló un APK debug con Capacitor 8.5.3, JDK 21 y Gradle 8.14.3. Firma verificada y cinco recorridos nativos aprobados en el emulador API 37. Detalles, advertencias y limitaciones en [Compilar y probar Android](android.md). Las verificaciones web del 10 de noviembre que siguen se conservan como registro histórico; no se volvió a ejecutar toda esa suite en esta etapa.

Se trabajó sobre la aplicación Ionic tabs existente con Angular Standalone, Node.js 24.20.0, npm 11.19.0, Angular 22.1.7, Ionic Angular 9.0.7, Ionic CLI 7.2.1 y TypeScript 6.0.3. Los recorridos de interfaz se ejecutaron en Chrome contra la aplicación servida localmente.

## Controles automatizados

| Comando ejecutado | Resultado final |
| --- | --- |
| `npm run build` | Compilación de producción exitosa; sin errores ni advertencias |
| `npm test -- --watch=false` | 89 pruebas aprobadas en 16 archivos |
| `npm run lint` | Análisis estático completado; todos los archivos pasan |

Las pruebas cubren, entre otros casos, solicitudes HTTP y su reutilización, límite de concurrencia, errores y respuestas inválidas, búsqueda con espera y cancelación, paginación recuperable, cambio de tipo, conversiones y estadísticas del modal, límite de seis integrantes, duplicados, persistencia y fallos del almacenamiento.

Las pruebas unitarias utilizan respuestas controladas y datos de prueba. Esto permite reproducir errores y condiciones concretas; no demuestra por sí solo el estado de la API pública.

## Recorridos en navegador con API real

Resultado final: **23 de 23 recorridos aprobados**, sin errores de consola ni excepciones JavaScript. Máximo observado en el recorrido completo: **ocho solicitudes simultáneas** a PokéAPI, contando índices y detalles. Cada tanda de detalles o cadenas especie/detalle mantiene un límite de seis; movimientos usa cuatro. No hubo errores HTTP o de red inesperados. Se comprobaron catálogo de 24, detalles y cierre, búsqueda por nombre y número fuera de la página, filtros y paginación por tipo, equipo de seis, persistencia tras recargar, eliminación, cancelación y confirmación de vaciado, vistas de 390/320 px, scroll infinito y recuperación de conexión. También se verificaron filtros combinados, evoluciones navegables, afinidades, equipos guardados, favoritos, análisis defensivo y exportación/importación de archivos. Los cuatro nuevos recorridos cubren descripción española, shiny, movimientos por versión/método y variedad Mega X; búsqueda/orden persistentes y posición entre pestañas; tema oscuro persistente y cambios del sistema; y apertura de una copia básica después de recargar y desconectar.

El script `scripts/browser-smoke.mjs` utiliza Chrome DevTools Protocol y Node.js, sin dependencias adicionales. Requiere compilar con `npm run build` y Chrome iniciado con depuración local en el puerto 9222, un perfil de prueba independiente y modo headless. Ejecutar `node scripts/browser-smoke.mjs`: sirve exclusivamente `www/` en 127.0.0.1:4173 y genera el informe temporal en `.artifacts/browser/report.json`. Borra únicamente el almacenamiento del origen de prueba. El puerto 4173 debe estar libre.

Las consultas habituales usan PokéAPI real. Para probar errores se interrumpe deliberadamente la conexión y se solicita un nombre inexistente: el fallo de red es esperado y la interfaz lo maneja. La búsqueda parcial sin coincidencias muestra su estado vacío; las pruebas unitarias también cubren respuestas HTTP 404.

## Revisión visual y capturas

Codex revisó el catálogo y el modal en escritorio, además de vistas móviles de **390 y 320 píxeles de ancho**. No se observó desborde horizontal en esas vistas. Se comprobaron proporciones de imágenes, distribución de tarjetas, navegación inferior y legibilidad del modal.

Las capturas reales y su descripción están en [capturas/README.md](capturas/README.md). Una captura registra una pantalla en un momento concreto; no reemplaza los recorridos interactivos ni constituye una prueba en Android físico.

## Alcance y pendientes

Actualización del 10 de noviembre: se revisaron capturas de movimientos, tema oscuro y copia offline a 320 × 740. Se corrigió la precedencia de estilos oscuros y la preparación del módulo del modal después de recargar. Tras el último ajuste de la representación offline se repitieron las seis pruebas del modal y los 23 recorridos completos; build y lint también aprobaron. La consulta offline comprobada mantiene la web abierta: no garantiza un arranque sin red. El servidor de desarrollo respondió HTTP 200 tanto en localhost como en `http://192.168.0.4:8100/tabs/tab1`.

- La compilación web y la validación nativa son controles distintos. El 30 de noviembre se compiló y probó un APK debug en un emulador; sigue pendiente una prueba de instalación en un teléfono físico.
- Los recorridos comprueban los casos descritos, no todas las combinaciones de Pokémon, dispositivos o condiciones de red.
- El equipo se conserva en el mismo navegador y origen mediante `localStorage`; borrar los datos del sitio o cambiar de origen modifica ese contexto de persistencia.
- El estudiante debe revisar la interfaz, completar integrantes y registrar solamente las modificaciones o pruebas humanas que efectivamente realice.
- Los commits locales se pueden inspeccionar con `git log --oneline`. La publicación remota en GitHub y su enlace de entrega siguen pendientes de autorización.

Los artefactos temporales y perfiles de navegador se mantienen fuera del repositorio. Este informe conserva únicamente resultados relevantes y evidencia visual de la aplicación.

## Verificación de las mejoras

La suite final contiene 49 pruebas en 10 archivos. El navegador completó 13 recorridos, incluidos búsqueda parcial «char», habilidades en español, selección de nuevos Pokémon en el comparador, doce barras de comparación, vista móvil y orden del equipo con botones y un arrastre real mediante eventos de ratón. Se comprobó el orden tras recargar. No se registraron errores de consola, excepciones JavaScript ni fallos de red inesperados.

Se inició `npm start -- --host 0.0.0.0 --port 8100` y se verificó HTTP 200 desde la computadora sobre la dirección LAN. El usuario confirmó el 5 de noviembre de 2026 que la aplicación carga correctamente en su Android. La confirmación corresponde a la versión web; faltan los resultados individuales del resto de los recorridos y no se verificó un APK.
## Filtro por generaciones

El 5 de noviembre de 2026: build sin advertencias, lint correcto y 49 pruebas aprobadas en 10 archivos. Chrome completó 13 recorridos sin errores de consola ni excepciones JavaScript. Se verificó la selección real mediante ion-select, generación II (24 y 48 resultados), «chiko», exclusión del número 25, generación III con Deoxys y resolución de su variedad predeterminada, limpieza de filtros y presentación a 390 px. Las pruebas unitarias cubren cancelación al cambiar de generación, recuperación de errores, combinación de filtros y concurrencia de seis cadenas especie/detalle.

## Ampliación del 9 de noviembre de 2026

- Filtros: generación II + Agua + «toto» devuelve Totodile; «25» queda fuera y Limpiar restaura ambos selectores y el catálogo.
- Ficha: Charizard muestra Roca ×4 y Tierra ×0; su cadena tiene tres especies. Abrir Charmander cambia la ficha y recalcula las afinidades.
- Equipos: guardar dos copias, editar el equipo actual, cancelar y confirmar una carga, renombrar, actualizar una copia con cinco integrantes, restaurar otra con seis, recargar y cancelar/confirmar la eliminación. El equipo actual se conserva al eliminar una copia.
- Pruebas unitarias: ramas y condiciones alternativas, igualdad de ataque/defensa, tipos dobles, datos inválidos recuperables, intersección de filtros, límites de nombres/copias, independencia de snapshots y escritura fallida sin modificar el estado.
- Se revisaron cuatro capturas nuevas a 390 px: filtros combinados, afinidades, evoluciones y equipos guardados. Los recorridos anteriores de 390/320 px también aprobaron.

El servidor de desarrollo respondió HTTP 200 en http://192.168.100.156:8100/tabs/tab1. Esta dirección corresponde a la red local observada y puede cambiar. No se atribuye una prueba humana en Android a estas funciones nuevas. El combate contra bot queda pendiente de análisis.

## Favoritos, análisis y archivos de equipos (9 de noviembre de 2026)

Resultado actualizado: build y lint correctos, 77 pruebas en 15 archivos, 19 recorridos de Chrome aprobados. Los nuevos recorridos verifican favoritos persistentes con búsqueda y eliminación sin ocupar el equipo; análisis defensivo y recálculo al quitar un integrante; descarga real de JSON al disco y selección del archivo descargado con DOM.setFileInputFiles, vista previa, rechazo de nombre duplicado, importación con nombre nuevo y rechazo de IDs duplicados sin alterar equipos existentes. Las pruebas unitarias también cubren cancelación, límite de archivo, escritura fallida y datos locales inválidos.

Se revisaron tres capturas nuevas a 390 px: favoritos, análisis e importación. No se afirma una prueba física en Android de estas funciones. El usuario puede seguir la guía docs/prueba-android.md para probar descarga y selector de archivos en su teléfono.
