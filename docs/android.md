# Compilar y probar Android

La plataforma nativa está en `android/`. Conserva el identificador `py.edu.uninorte.pokedexultimate` y utiliza los archivos web generados en `www/`.

## Herramientas

- JDK 21 para ejecutar Gradle 8.14.3. El JDK 25 incluido en Android Studio no es compatible con este wrapper.
- Android SDK Platform 36 y Platform-Tools. Build-Tools 36.0.0 estaba instalado; Gradle también instaló 35.0.0 para su configuración predeterminada.
- Android Emulator y un dispositivo virtual, o un teléfono con depuración USB.
- Dependencias del proyecto instaladas con `npm ci`.

Core, CLI y plataforma Android usan Capacitor 8.5.3. No es necesario migrar a Capacitor 9 para compilar.

## Desde PowerShell

En esta computadora se instaló Temurin 21 en la carpeta de usuario. Estas variables afectan únicamente a la terminal actual; en otro equipo deben ajustarse a sus rutas:

```powershell
$env:JAVA_HOME = Join-Path $env:USERPROFILE '.jdks/jdk-21.0.13.1+2'
$env:ANDROID_HOME = Join-Path $env:LOCALAPPDATA 'Android/Sdk'
$env:Path = "$env:JAVA_HOME/bin;$env:ANDROID_HOME/platform-tools;" + $env:Path

npm.cmd run build
& ./node_modules/.bin/cap.cmd sync android
& ./android/gradlew.bat -p android assembleDebug --console=plain
```

El APK de prueba se genera en `android/app/build/outputs/apk/debug/app-debug.apk`. Está firmado con una clave de depuración: sirve para probar, no es una entrega firmada para Google Play. El APK y las claves no se guardan en Git.

## Desde Android Studio

Abrir la carpeta `android/`. En Settings → Build, Execution, Deployment → Build Tools → Gradle, seleccionar JDK 21 como **Gradle JDK**. Se puede usar `GRADLE_LOCAL_JAVA_HOME` si `android/.gradle/config.properties` contiene la ruta correcta. Las rutas locales y la configuración del IDE están excluidas de Git.

Esperar la sincronización de Gradle y ejecutar la tarea `assembleDebug` o usar la opción de generar APK del menú Build. Después de cambiar Angular, repetir build y sync antes de compilar Android.

## Instalar y probar

```powershell
adb devices
adb -s emulator-5554 install -r android/app/build/outputs/apk/debug/app-debug.apk
adb -s emulator-5554 shell am start -n py.edu.uninorte.pokedexultimate/.MainActivity
```

Reemplazar `emulator-5554` por el dispositivo indicado por `adb devices`. `-r` actualiza una instalación compatible sin borrar sus datos. La aplicación instalada tiene almacenamiento propio: no comparte equipos ni favoritos con Chrome.

`scripts/android-smoke.mjs` comprueba una WebView debug en un emulador de pruebas, con `adb` en PATH y el puerto 9223 reenviado al socket `webview_devtools_remote_<PID>` de la aplicación. Añade Pikachu al equipo si no está, sin borrar la colección; usar un emulador destinado a pruebas. Guarda el informe y capturas en `.artifacts/android/`.

Una compilación exitosa no prueba todos los flujos nativos. Revisar también importación/exportación, teclado, permisos y comportamiento en un teléfono real antes de la entrega.

## Primera compilación verificada — 30 de noviembre de 2026

`npm run build`, `npm run lint` y `cap doctor android` finalizaron correctamente. `assembleDebug` terminó con `BUILD SUCCESSFUL` y generó un APK de 8.578.575 bytes; `apksigner verify --verbose` confirmó su firma v2. La primera compilación tardó 6 minutos y 37 segundos, con descargas iniciales.

Se observaron advertencias de repositorios `flatDir`, formato XML del SDK, operaciones Java sin comprobación y bibliotecas nativas empaquetadas sin retirar símbolos. No impidieron generar el APK. No se modificó la arquitectura Angular ni se actualizó Gradle para usar Java 25.

El APK se instaló con `adb install -r` (`Success`) y se abrió en `Medium_Phone_API_37.0`. Los cinco recorridos de `scripts/android-smoke.mjs` aprobaron: arranque Android y 24 Pokémon reales; búsqueda de Pikachu y seis estadísticas; botón Atrás nativo que cierra el modal; equipo persistente al recargar la WebView; navegación por tipos sin desborde horizontal. No hubo excepciones JavaScript registradas en esos recorridos. No se ejecutaron las pruebas instrumentadas de ejemplo de Gradle ni se atribuye esta validación a un teléfono físico.

El primer arranque mostró un aviso de falta de respuesta de System UI y saturación de CPU. Se cerró Gradle y se redujo la carga del emulador (1536 MB, dos núcleos, 720 × 1600, densidad 280 y animaciones desactivadas). La repetición de los cinco recorridos pasó y las capturas finales no muestran el aviso. No se interpreta ese resultado como una medición de rendimiento en celulares reales.

SHA-256 del APK verificado: `EACF4B693B1F48DD529DFB0E50B1B71A0EE8EE800CFDE3F3E162C704D52C7F8E`.

## Actualización visual — 1 de diciembre de 2026

El icono de Android y el arranque usan una Poké Ball vectorial con los colores existentes. Se eliminaron los PNG predeterminados de Capacitor que ya no se referencian. La pantalla de arranque respeta el tema del sistema; una vez abierta la aplicación, la barra de estado sigue la apariencia elegida en Mi equipo. Los recursos de inicio siguen la [configuración de SplashScreen de AndroidX](https://developer.android.com/reference/androidx/core/splashscreen/SplashScreen).

`assembleDebug` aprobó y `adb install -r` conservó los datos. Los seis recorridos nativos aprobaron, incluido el cambio claro/oscuro y la consulta del estilo real mediante StatusBar. Se inspeccionaron las capturas del tema oscuro y del icono en los ajustes de Android. No se probaron todas las versiones de Android ni un teléfono físico.

APK debug: 8.356.798 bytes. Firma v2 verificada. SHA-256: `2A8B8E1581DB1659AE895C54F92E3E6CCA6AA88E8F333882EA7FDDC99E63AFF8`.

## Versión offline probada en Xiaomi Mi 9T — 1 de diciembre de 2026

APK debug actualizado mediante `adb install -r` con resultado `Success`, sin desinstalar ni borrar datos. Tamaño: 8.644.506 bytes. Firma v2 verificada. SHA-256: `886E0033B12BF9AC86FD694CB907CF51B4ADB08305747E48A1B436C0272CB95D`.

Se aprobaron seis recorridos en el teléfono físico: catálogo, búsqueda/detalle y descarga de imágenes, persistencia del equipo, tipos sin desborde horizontal, barra de estado clara/oscura y lectura de imágenes normal/shiny desde IndexedDB después de recargar la WebView, desactivando red y caché HTTP mediante DevTools. Se restauró la red de la WebView al terminar. No hubo excepciones JavaScript registradas.

MIUI rechazó la inyección del botón Atrás por ADB (`INJECT_EVENTS`). No se cambiaron permisos de seguridad. Esa comprobación automática se omite explícitamente con `SKIP_BACK_TEST=1`; el usuario confirmó manualmente que Atrás cierra la ficha y vuelve al catálogo. La captura usa `adb exec-out screencap`, sin guardar archivos temporales en el teléfono.

El primer intento no cargó el catálogo por `ERR_NAME_NOT_RESOLVED`; después de que el usuario confirmó Internet y se recargó la aplicación, el recorrido final aprobó. La descarga inicial requiere conexión; no se promete consultar Pokémon nunca guardados ni descargar movimientos o evoluciones.

Uso: abrir una ficha con Internet, pulsar **Guardar imágenes sin conexión** y esperar la confirmación. Después abrirla desde **Fichas básicas guardadas**, incluso sin Internet, y alternar **Ver shiny**. Desde ese apartado se pueden borrar solo las imágenes o las fichas completas con confirmación.

## Ajuste final del encabezado — 1 de diciembre de 2026

El selector de apariencia ahora está junto a Mi equipo en la barra del catálogo. El APK actualizado mide 8.644.838 bytes, se verificó su firma y se instaló en el Xiaomi conservando datos. Seis recorridos nativos aprobaron. SHA-256: `E1A738AAE0F158A084B742685CB97BD1A144E044613A01683BB7D71A7261ACB7`.

## Apariencia clara en Xiaomi — 1 de diciembre de 2026

Se desactivó el oscurecimiento forzado de Android en el tema nativo y en la WebView. La aplicación conserva sus propios modos claro, oscuro y del sistema. Antes del ajuste, el Xiaomi mostraba colores oscuros aun con la preferencia clara y CSS claro activos.

Se compiló `assembleDebug`, se verificó la firma y se instaló la actualización con `adb install -r`. Las capturas del Xiaomi confirmaron tanto fondos claros y texto oscuro como el funcionamiento del tema oscuro propio; al finalizar quedó seleccionada la apariencia clara. Esta comprobación fue visual sobre el catálogo, no una repetición de toda la suite funcional.

SHA-256 del APK corregido: `AD9C7247D9EC067C4C824C670933BBA424039E46BFE9AEE1A49D2033376444B1`.

Referencia: [temas oscuros en WebView](https://developer.android.com/develop/ui/views/layout/webapps/dark-theme).

## Dependencias pendientes de revisión

El análisis `npm audit` del 30 de noviembre de 2026 informó 29 vulnerabilidades: 19 moderadas, 7 altas y 3 críticas. Incluye herramientas de desarrollo como Vitest y dependencias de Angular Build; los avisos de Angular Router encontrados describen escenarios SSR, que esta aplicación no utiliza. Esto no equivale a una auditoría completa ni elimina la necesidad de revisar las actualizaciones. No se ejecutó `npm audit fix --force` ni se cambiaron versiones ajenas a la plataforma Android.
