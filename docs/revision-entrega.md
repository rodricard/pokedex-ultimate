# Revisión previa a la entrega

Fecha: 1 de diciembre de 2026. Revisión realizada por Codex sobre la consigna conservada en `docs/prompts/prompt-maestro.md`. No sustituye una rúbrica adicional del profesor ni garantiza una calificación.

## Requisitos y pruebas

| Indicador | Evidencia | Resultado |
| --- | --- | --- |
| Tres pestañas (3 puntos) | `src/app/tabs/tabs.routes.ts`, `tabs.page.html`: Pokémon, Tipos y Mi equipo | Implementado |
| Consumo JSON (4 puntos) | `pokemon.service.ts`: HttpClient por constructor, providedIn root, Observables; ngOnInit en catálogo/tipos; environments y reemplazo de producción | Implementado |
| Componentes Ionic (4 puntos) | Searchbar, card, grid, badge, chip, spinner, progress-bar, infinite-scroll, button; controladores de alertas, toast y modal | Supera el mínimo de cinco |
| GitHub (3 puntos) | README, IA.md, capturas y commits reales; remoto comprobado con `git ls-remote` | Publicación pública a cargo del usuario |
| Originalidad (3 puntos) | Diseño personalizado, equipo persistente, filtros, comparación, biblioteca y offline | La valoración y defensa corresponden al profesor y estudiante |
| Uso de IA (3 puntos) | IA.md y prompt maestro conservados; asistencia declarada | Documentado; no certifica ningún porcentaje de autoría humana |

El equipo conserva límite de seis, prevención de duplicados, eliminación y persistencia. Se revisaron rutas, servicio HTTP, validaciones y configuración. En esta revisión se ejecutaron nuevamente **build de producción, lint y 96 pruebas unitarias en 17 archivos**, todos aprobados. Los 25 recorridos web y seis nativos son resultados anteriores del mismo día, no se repitieron en esta revisión. La corrección posterior de tema fue compilada, instalada y comprobada visualmente en Xiaomi, como registra `android.md`.

No se encontraron node_modules, www, artefactos locales, APK, almacenes de claves ni local.properties entre los archivos versionados consultados. Esto no equivale a un escaneo exhaustivo de secretos de todo el historial. El cambio previo de `.vscode/extensions.json` se conservó sin incluirlo en esta entrega documental.

## Revisión de dependencias y seguridad

`npm audit --json --fetch-retries=0 --fetch-timeout=20000` informa **29 paquetes afectados: 4 críticos, 7 altos y 18 moderados**. Excluyendo desarrollo aparecen **2 altos**, Router y Zod. Los conteos son paquetes, no necesariamente fallos independientes. El primer intento de auditoría demoró; el reintento respondió correctamente. No se ejecutó audit fix ni se instalaron versiones nuevas.

### S1 — Críticos en herramientas de desarrollo

Ubicación: `package.json:35`, `package.json:48`, `package-lock.json:6631` y `package-lock.json:9376`. Vitest 4.0.18, Piscina 5.2.0 y cross-spawn 7.0.6 generan avisos; Angular Build hereda severidad crítica. Un atacante que alcance las condiciones de explotación podría ejecutar código en la computadora de desarrollo.

- [Vitest](https://github.com/advisories/GHSA-5xrq-8626-4rwp): afecta al servidor UI; esta verificación utilizó ejecución sin watch, sin habilitar UI. El conjunto actual de avisos propone Vitest 4.1.12.
- [Piscina](https://github.com/advisories/GHSA-67c8-pqhq-4rmx): requiere condiciones de contaminación del prototipo; no se demostró esa entrada en este proyecto. Parche de la rama 5: 5.3.2.
- [cross-spawn](https://github.com/advisories/GHSA-ghv9-86vm-4v8m): argumentos no confiables al ejecutar archivos batch de Windows; parche de la rama 7: 7.1.0. Los comandos de esta revisión fueron fijos.

Estas herramientas no son el runtime de la APK. Mantener servidores de desarrollo fuera de redes no confiables y no ejecutar proyectos o argumentos desconocidos reduce exposición, pero no reemplaza actualizar. Plan: actualizar herramientas y transitivas compatibles, con autorización, y repetir pruebas antes de sustituir la entrega.

### S2 — Altos en dependencias de producción

Ubicación: `package.json:18`, `package.json:20`, `package-lock.json:11690`.

- Router 22.1.7: los tres avisos enumerados describen denegación de servicio en SSR. `angular.json` configura una aplicación cliente sin SSR. No se identificó el escenario servidor afectado; sigue pendiente actualizar Angular de forma coherente. [Aviso de referencia](https://github.com/advisories/GHSA-ff3f-86qr-9cv3).
- Zod 4.4.3 llega también por Angular Forms, por eso aparece al omitir desarrollo. No se encontraron imports de Zod ni uso de formularios con esquemas en `src`; no se demostró una entrada explotable. El aviso afecta validaciones de colecciones grandes y señala 4.6.6 como parche. [Aviso](https://github.com/advisories/GHSA-mrhx-c7xc-m3w5).

Los avisos restantes afectan principalmente CLI, servidor de desarrollo y lint. No se concluye que sean inocuos ni que la APK sea invulnerable. La revisión puntual no encontró eval, inserciones innerHTML ni bypass de sanitización en el código consultado. La importación valida JSON, tamaño, IDs y duplicados (`team-transfer.service.ts:10`); la descarga offline limita origen HTTPS y rechaza redirecciones (`offline-images.service.ts:9`).

## Pendientes de cierre

1. Autorizar y realizar la actualización controlada de dependencias si se quiere cerrar también la deuda de seguridad; no afirmar que ya está resuelta.
2. Recibir el formato del PDF, completar informe y confirmar integrantes.
3. El usuario hará público el repositorio; después comprobar acceso sin sesión.
4. Adjuntar el APK debug vigente según las instrucciones de entrega. El archivo está excluido de Git y su hash consta en `android.md`.

No se detectó una función obligatoria faltante en la consigna almacenada. El combate contra bot no figura como requisito. La comprensión del código, la defensa oral y cualquier regla adicional sobre uso de IA requieren validación humana.
