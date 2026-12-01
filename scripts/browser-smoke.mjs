/** Prueba de navegador real mediante Chrome DevTools Protocol, sin dependencias extra.
 * Requiere npm run build y Chrome iniciado en modo headless con --remote-debugging-port=9222.
 * Ejecutar: node scripts/browser-smoke.mjs
 * Sirve exclusivamente www/ en http://127.0.0.1:4173 y consulta PokéAPI real.
 */
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const workspace = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const buildRoot = path.join(workspace, 'www');
const artifactRoot = path.join(workspace, '.artifacts', 'browser');
await mkdir(artifactRoot, { recursive: true });
const mime = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const server = createServer(async (request, response) => {
  try {
    const requestedPath = decodeURIComponent(new URL(request.url, 'http://127.0.0.1').pathname);
    let file = path.resolve(buildRoot, '.' + requestedPath);
    if (!file.startsWith(buildRoot + path.sep) && file !== buildRoot) throw new Error('Ruta inválida');
    if (!path.extname(file)) file = path.join(buildRoot, 'index.html');
    const data = await readFile(file);
    response.writeHead(200, { 'Content-Type': mime[path.extname(file)] ?? 'application/octet-stream', 'Cache-Control': 'no-store' });
    response.end(data);
  } catch {
    response.writeHead(404);
    response.end('Not found');
  }
});
await new Promise((resolve, reject) => server.listen(4173, '127.0.0.1', resolve).once('error', reject));

const report = { startedAt: new Date().toISOString(), checks: [], consoleErrors: [], runtimeExceptions: [], networkFailures: [], httpErrors: [], apiRequests: [], maxParallelApiRequests: 0, screenshots: [] };
let socket;
try {
  const targetResponse = await fetch('http://127.0.0.1:9222/json/new?about:blank', { method: 'PUT' });
  const target = await targetResponse.json();
  socket = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { socket.addEventListener('open', resolve, { once: true }); socket.addEventListener('error', reject, { once: true }); });
  const waiting = new Map();
  let downloadCompleted = false;
  const activeApiRequests = new Set();
  const requestUrls = new Map();
  let expectedOffline = false;
  let sequence = 0;
  socket.addEventListener('message', ({ data }) => {
    const message = JSON.parse(data);
    if (message.method === 'Browser.downloadProgress' && message.params.state === 'completed') downloadCompleted = true;
    if (message.id) {
      const pending = waiting.get(message.id);
      if (pending) { clearTimeout(pending.timer); waiting.delete(message.id); message.error ? pending.reject(new Error(JSON.stringify(message.error))) : pending.resolve(message.result); }
      return;
    }
    if (message.method === 'Runtime.consoleAPICalled' && message.params.type === 'error') report.consoleErrors.push(message.params.args.map((arg) => arg.value ?? arg.description).join(' '));
    if (message.method === 'Runtime.exceptionThrown') report.runtimeExceptions.push(message.params.exceptionDetails.exception?.description ?? message.params.exceptionDetails.text);
    if (message.method === 'Network.requestWillBeSent') requestUrls.set(message.params.requestId, message.params.request.url);
    if (message.method === 'Network.requestWillBeSent' && message.params.request.url.startsWith('https://pokeapi.co/api/v2')) {
      activeApiRequests.add(message.params.requestId);
      report.apiRequests.push(message.params.request.url);
      report.maxParallelApiRequests = Math.max(report.maxParallelApiRequests, activeApiRequests.size);
    }
    if (message.method === 'Network.loadingFinished' || message.method === 'Network.loadingFailed') activeApiRequests.delete(message.params.requestId);
    if (message.method === 'Network.loadingFailed' && !message.params.canceled) report.networkFailures.push({ error: message.params.errorText, type: message.params.type, url: requestUrls.get(message.params.requestId), expected: expectedOffline });
    if (message.method === 'Network.responseReceived' && message.params.response.status >= 400) report.httpErrors.push({ status: message.params.response.status, url: message.params.response.url, expected: message.params.response.url.includes('pokemon-inexistente-xyz') });
  });
  const cdp = (method, params = {}) => new Promise((resolve, reject) => {
    const id = ++sequence;
    const timer = setTimeout(() => { waiting.delete(id); reject(new Error(`CDP timeout: ${method}`)); }, 20000);
    waiting.set(id, { resolve, reject, timer });
    socket.send(JSON.stringify({ id, method, params }));
  });
  const evaluate = async (fn, ...args) => {
    const result = await cdp('Runtime.evaluate', { expression: `(${fn.toString()})(...${JSON.stringify(args)})`, returnByValue: true, awaitPromise: true });
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description ?? result.exceptionDetails.text);
    return result.result.value;
  };
  const waitFor = async (fn, label, timeoutMs = 45000) => {
    const started = Date.now();
    while (Date.now() - started < timeoutMs) {
      if (await evaluate(fn)) return;
      await new Promise((resolve) => setTimeout(resolve, 150));
    }
    throw new Error(`No se cumplió: ${label}. URL y texto: ${await evaluate(() => location.href + '\n' + document.body.innerText.slice(-1800))}`);
  };
  const click = async (selector) => {
    if (selector.startsWith('ion-modal ')) {
      await waitFor(() => document.querySelector('ion-modal')?.presented === true, 'modal presentado');
      await new Promise((resolve) => setTimeout(resolve, 350));
    }
    return evaluate((query) => {
    const element = document.querySelector(query);
    if (!element) throw new Error(`No existe ${query}`);
    if (element.disabled) throw new Error(`Botón deshabilitado: ${query}`);
    element.click();
    }, selector);
  };
  const teamCount = () => evaluate(() => JSON.parse(localStorage.getItem('pokedex-ultimate.team.v1') ?? '[]').length);
  const search = async (query) => {
    await evaluate((value) => {
      const searchbar = document.querySelector('app-tab1 ion-searchbar');
      searchbar.value = value;
      const input = searchbar.querySelector('input') ?? searchbar.shadowRoot?.querySelector('input');
      if (input) { input.value = value; input.dispatchEvent(new Event('input', { bubbles: true, composed: true })); }
      else searchbar.dispatchEvent(new CustomEvent('ionInput', { detail: { value }, bubbles: true }));
    }, query);
  };
  const screenshot = async (name) => {
    await evaluate(async () => { for (const toast of document.querySelectorAll('ion-toast')) await toast.dismiss(); });
    await new Promise((resolve) => setTimeout(resolve, 400));
    await evaluate(async () => {
      await Promise.all([...document.images].filter((image) => image.getBoundingClientRect().top < innerHeight).map((image) => image.complete ? Promise.resolve() : new Promise((resolve) => { image.onload = resolve; image.onerror = resolve; setTimeout(resolve, 4000); })));
    });
    const result = await cdp('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
    await writeFile(path.join(artifactRoot, name), Buffer.from(result.data, 'base64'));
    report.screenshots.push(name);
  };
  const check = async (name, fn) => {
    const started = Date.now();
    try { await fn(); report.checks.push({ name, ok: true, durationMs: Date.now() - started }); console.log(`PASS ${name}`); }
    catch (error) { report.checks.push({ name, ok: false, error: error.message }); throw error; }
  };
  await cdp('Runtime.enable');
  await cdp('Page.enable');
  await cdp('Network.enable');
  await cdp('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }] });
  const downloadRoot = path.join(artifactRoot, 'downloads-' + Date.now());
  await mkdir(downloadRoot, { recursive: true });
  await cdp('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: downloadRoot, eventsEnabled: true });
  await cdp('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1100, deviceScaleFactor: 1, mobile: false });
  await cdp('Storage.clearDataForOrigin', { origin: 'http://127.0.0.1:4173', storageTypes: 'local_storage' });
  await cdp('Page.navigate', { url: 'http://127.0.0.1:4173/tabs/tab1' });
  await waitFor(() => Boolean(document.querySelector('app-tab1 ion-searchbar')), 'inicio aplicación');

  await check('Catálogo real: 24 Pokémon, datos e imágenes', async () => {
    await waitFor(() => document.querySelectorAll('app-tab1 app-pokemon-card').length >= 24, '24 Pokémon reales');
    assert.equal(await evaluate(() => document.querySelectorAll('app-tab1 app-pokemon-card').length), 24);
    assert.match(await evaluate(() => document.querySelector('app-tab1 app-pokemon-card').textContent), /bulbasaur/i);
    assert.equal(await evaluate(() => document.querySelectorAll('ion-tab-bar ion-tab-button').length), 3);
    await screenshot('catalog-desktop.png');
  });

  await check('Favoritos independientes: marcar, buscar, persistir y quitar', async () => {
    await click('app-tab1 app-pokemon-card app-favorite-button ion-button');
    await evaluate(() => document.querySelectorAll('app-tab1 app-pokemon-card app-favorite-button ion-button')[1].click());
    assert.equal(await teamCount(), 0);
    await cdp('Page.reload', { ignoreCache: true });
    await waitFor(() => document.querySelectorAll('app-tab1 app-pokemon-card').length === 24, 'catálogo recargado');
    assert.equal(await evaluate(() => JSON.parse(localStorage.getItem('pokedex-ultimate.favorites.v1')).length), 2);
    await click('app-favorites summary');
    await waitFor(() => document.querySelectorAll('app-favorites app-pokemon-card').length === 2, 'colección de favoritos');
    await evaluate(async () => {
      const input = await document.querySelector('app-favorites ion-searchbar').getInputElement();
      input.value = '#002'; input.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    });
    await waitFor(() => document.querySelectorAll('app-favorites app-pokemon-card').length === 1 && /ivysaur/i.test(document.querySelector('app-favorites app-pokemon-card').textContent), 'buscar favorito por número');
    await cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
    await evaluate(() => document.querySelector('app-favorites').scrollIntoView({ block: 'start' }));
    await screenshot('favorites-mobile.png');
    await click('app-favorites app-favorite-button ion-button');
    await waitFor(() => document.querySelectorAll('app-favorites app-pokemon-card').length === 0, 'quitar favorito filtrado');
    await evaluate(async () => { const input = await document.querySelector('app-favorites ion-searchbar').getInputElement(); input.value = ''; input.dispatchEvent(new Event('input', { bubbles: true, composed: true })); });
    await waitFor(() => document.querySelectorAll('app-favorites app-pokemon-card').length === 1, 'restaurar favoritos');
    await click('app-favorites app-favorite-button ion-button');
    await waitFor(() => document.querySelector('app-favorites').textContent.includes('Todavía no marcaste'), 'favoritos vacíos');
    await click('app-favorites summary');
    await cdp('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1100, deviceScaleFactor: 1, mobile: false });
    await evaluate(async () => document.querySelector('app-tab1 ion-content').scrollToTop(0));
  });
  await check('Detalles: seis estadísticas, altura, peso y cierre', async () => {
    await click('app-tab1 app-pokemon-card .card-main');
    await waitFor(() => document.querySelectorAll('ion-modal ion-progress-bar').length === 6, 'modal con seis estadísticas');
    const text = await evaluate(() => document.querySelector('ion-modal').textContent);
    assert.match(text, /Bulbasaur/i);
    assert.match(text, /0[.,]7/);
    assert.match(text, /6[.,]9/);
    await waitFor(() => [...document.querySelectorAll('app-ability-info strong')].some(item => item.textContent.includes('Espesura')), 'habilidad traducida desde API');
    await screenshot('detail-desktop.png');
    await click('ion-modal ion-buttons ion-button');
    await waitFor(() => !document.querySelector('ion-modal'), 'modal cerrado');
  });

  await check('Búsqueda remota por nombre y número fuera de los cargados', async () => {
    await search('pikachu');
    await waitFor(() => document.querySelectorAll('app-tab1 app-pokemon-card').length >= 1 && /pikachu/i.test(document.querySelector('app-tab1 app-pokemon-card').textContent), 'pikachu por nombre');
    await search('150');
    await waitFor(() => document.querySelectorAll('app-tab1 app-pokemon-card').length === 1 && /mewtwo/i.test(document.querySelector('app-tab1 app-pokemon-card').textContent), 'Mewtwo por número150');
    await click('app-tab1 app-pokemon-card .team-button');
    assert.equal(await teamCount(), 1);
    await search('pokemon-inexistente-xyz');
    await waitFor(() => document.querySelector('app-tab1 .empty-state')?.textContent.includes('No encontramos'), 'búsqueda sin resultado');
    await search('');
    await waitFor(() => document.querySelectorAll('app-tab1 app-pokemon-card').length === 24, 'catálogo restaurado');
  });

  await check('Búsqueda parcial y comparador con doce barras reales', async () => {
    await search('char');
    await waitFor(() => document.querySelectorAll('app-tab1 app-pokemon-card').length >= 3 && [...document.querySelectorAll('app-tab1 app-pokemon-card h3')].every(item => item.textContent.includes('char')), 'búsqueda parcial char');
    const names = await evaluate(() => [...document.querySelectorAll('app-tab1 app-pokemon-card h3')].map(item => item.textContent.trim()));
    assert.ok(names.includes('charmander') && names.includes('charmeleon') && names.includes('charizard'));
    await screenshot('partial-search.png');
    await search('');
    await click('app-tab1 .compare-launch');
    await waitFor(() => document.querySelectorAll('app-pokemon-compare ion-progress-bar').length === 12, 'comparador con doce barras');
    assert.match(await evaluate(() => document.querySelector('app-pokemon-compare').textContent), /bulbasaur/i);
    await evaluate(async () => {
      const input = await document.querySelector('app-pokemon-compare ion-input[name="right"]').getInputElement();
      input.value = '25'; input.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    });
    await click('app-pokemon-compare ion-button[type="submit"]');
    await waitFor(() => [...document.querySelectorAll('app-pokemon-compare h2')].some(item => item.textContent.includes('pikachu')), 'comparar una selección nueva');
    await screenshot('compare-desktop.png');
    await cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
    assert.ok(await evaluate(async () => {
      const element = await document.querySelector('app-pokemon-compare ion-content').getScrollElement();
      return element.scrollWidth <= element.clientWidth + 1;
    }));
    await screenshot('compare-mobile.png');
    await click('ion-modal ion-buttons ion-button');
    await waitFor(() => !document.querySelector('ion-modal'), 'cerrar comparador');
    await cdp('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1100, deviceScaleFactor: 1, mobile: false });
  });
  await check('Generaciones: selección real, paginación, búsqueda combinada y limpiar filtros', async () => {
    const selectGeneration = async (label) => {
      await click('app-tab1 .generation-select');
      await waitFor(() => document.querySelector('ion-alert')?.presented === true, 'selector de generaciones');
      await new Promise(resolve => setTimeout(resolve, 350));
      await evaluate((text) => [...document.querySelectorAll('ion-alert .alert-radio-button')].find(button => button.textContent.trim() === text).click(), label);
      await evaluate(() => [...document.querySelectorAll('ion-alert .alert-button')].find(button => button.textContent.trim() === 'Aplicar').click());
      await waitFor(() => !document.querySelector('ion-alert'), 'aplicar generación');
    };
    await waitFor(() => document.querySelectorAll('app-tab1 .generation-select ion-select-option').length > 2, 'lista real generaciones');
    await selectGeneration('Generación II');
    await waitFor(() => document.querySelectorAll('app-tab1 app-pokemon-card').length === 24 && /chikorita/i.test(document.querySelector('app-tab1 app-pokemon-card').textContent), '24 especies generación II');
    await screenshot('generation-desktop.png');
    await evaluate(() => [...document.querySelectorAll('app-tab1 ion-button')].find(button => button.textContent.includes('Ver más coincidencias')).click());
    await waitFor(() => document.querySelectorAll('app-tab1 app-pokemon-card').length === 48, 'ampliar generación II');
    await search('chiko');
    await waitFor(() => document.querySelectorAll('app-tab1 app-pokemon-card').length === 1 && /chikorita/i.test(document.querySelector('app-tab1 app-pokemon-card').textContent), 'nombre dentro de generación');
    await cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
    await evaluate(() => document.querySelector('app-tab1 .generation-filter').scrollIntoView({ block: 'start' }));
    await screenshot('generation-mobile.png');
    assert.ok(await evaluate(async () => { const content = await document.querySelector('app-tab1 ion-content').getScrollElement(); return content.scrollWidth <= content.clientWidth + 1; }));
    await search('25');
    await waitFor(() => document.querySelector('app-tab1 .empty-state')?.textContent.includes('No encontramos'), 'número de otra generación excluido');
    await selectGeneration('Generación III');
    await search('deoxys');
    await waitFor(() => document.querySelectorAll('app-tab1 app-pokemon-card').length === 1 && /deoxys normal/i.test(document.querySelector('app-tab1 app-pokemon-card').textContent), 'variedad predeterminada de deoxys');
    await click('app-tab1 .clear-filters');
    await waitFor(() => document.querySelectorAll('app-tab1 app-pokemon-card').length === 24 && document.querySelector('app-tab1 ion-searchbar').value === '', 'limpiar filtros restaura catálogo');
    await cdp('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1100, deviceScaleFactor: 1, mobile: false });
    await evaluate(async () => document.querySelector('app-tab1 ion-content').scrollToTop(0));
  });
  await check('Tipo y generación combinados con búsqueda y limpieza', async () => {
    const select = async (selector, label) => {
      await click(selector);
      await waitFor(() => document.querySelector('ion-alert')?.presented === true, 'selector presentado');
      await new Promise(resolve => setTimeout(resolve, 350));
      await evaluate(text => [...document.querySelectorAll('ion-alert .alert-radio-button')].find(button => button.textContent.trim() === text).click(), label);
      await evaluate(() => [...document.querySelectorAll('ion-alert .alert-button')].find(button => button.textContent.trim() === 'Aplicar').click());
      await waitFor(() => !document.querySelector('ion-alert'), 'selector cerrado');
    };
    await select('app-tab1 .generation-select', 'Generación II');
    await select('app-tab1 .type-select', 'Agua');
    await waitFor(() => document.querySelectorAll('app-tab1 app-pokemon-card').length > 0 && /totodile/i.test(document.querySelector('app-tab1 app-pokemon-card').textContent), 'agua de generación II');
    assert.ok(await evaluate(() => [...document.querySelectorAll('app-tab1 app-pokemon-card')].every(card => card.textContent.includes('Agua'))));
    await search('toto');
    await waitFor(() => document.querySelectorAll('app-tab1 app-pokemon-card').length === 1 && /totodile/i.test(document.querySelector('app-tab1 app-pokemon-card').textContent), 'tres filtros combinados');
    await cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
    await evaluate(() => document.querySelector('app-tab1 .search-panel').scrollIntoView({ block: 'start' }));
    await screenshot('combined-filters-mobile.png');
    await search('25');
    await waitFor(() => Boolean(document.querySelector('app-tab1 .empty-state')), 'combinación sin resultados');
    await click('app-tab1 .clear-filters');
    await waitFor(() => document.querySelectorAll('app-tab1 app-pokemon-card').length === 24, 'limpiar ambos filtros');
    assert.equal(await evaluate(() => document.querySelector('app-tab1 .type-select').value), '');
    await cdp('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1100, deviceScaleFactor: 1, mobile: false });
  });
  await check('Evoluciones navegables y afinidades reales de tipos dobles', async () => {
    await search('6');
    await waitFor(() => document.querySelectorAll('app-tab1 app-pokemon-card').length === 1 && /charizard/i.test(document.querySelector('app-tab1 app-pokemon-card').textContent), 'Charizard');
    await click('app-tab1 app-pokemon-card .card-main');
    await waitFor(() => document.querySelectorAll('app-pokemon-insights .evolutions > li').length === 3 && document.querySelector('app-pokemon-insights').textContent.includes('Roca ×4'), 'cadena y debilidad cuádruple');
    assert.match(await evaluate(() => document.querySelector('app-pokemon-insights').textContent), /Tierra ×0/);
    await cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
    await evaluate(() => document.querySelector('#defense-title').scrollIntoView({ block: 'start' }));
    await screenshot('defense-mobile.png');
    await evaluate(() => { document.querySelector('app-pokemon-insights details').open = true; document.querySelector('#evolution-title').scrollIntoView({ block: 'start' }); });
    await screenshot('evolution-mobile.png');
    await click('ion-modal app-pokemon-insights .evolutions > li:first-child ion-button');
    await waitFor(() => /charmander/i.test(document.querySelector('ion-modal h1')?.textContent ?? ''), 'abrir especie dentro de la ficha');
    await waitFor(() => !document.querySelector('app-pokemon-insights ion-spinner'), 'afinidades de nueva ficha');
    assert.ok(!await evaluate(() => document.querySelector('app-pokemon-insights').textContent.includes('Roca ×4')));
    await click('ion-modal ion-buttons ion-button');
    await waitFor(() => !document.querySelector('ion-modal'), 'cerrar ficha');
    await search('');
    await waitFor(() => document.querySelectorAll('app-tab1 app-pokemon-card').length === 24, 'catálogo restaurado');
    await cdp('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1100, deviceScaleFactor: 1, mobile: false });
  });
  await check('Tipos reales: filtro, paginación, detalles y agregar al equipo', async () => {
    await click('ion-tab-button[tab="tab2"]');
    await waitFor(() => document.querySelectorAll('app-tab2 .type-option').length >= 18, 'tipos API');
    await evaluate(() => [...document.querySelectorAll('app-tab2 .type-option')].find((chip) => chip.textContent.trim() === 'Fuego').click());
    await waitFor(() => document.querySelectorAll('app-tab2 app-pokemon-card').length === 24, '24 Pokémon fuego');
    assert.equal(await evaluate(() => document.querySelector('app-tab2 .type-option.selected')?.getAttribute('aria-pressed')), 'true');
    await screenshot('types-desktop.png');
    await click('app-tab2 app-pokemon-card .team-button');
    assert.equal(await teamCount(), 2);
    await click('app-tab2 app-pokemon-card .card-main');
    await waitFor(() => document.querySelectorAll('ion-modal ion-progress-bar').length === 6, 'detalles desde tipos');
    await click('ion-modal ion-buttons ion-button');
    await waitFor(() => !document.querySelector('ion-modal'), 'cerrar detalles tipo');
    await click('app-tab2 .load-more ion-button');
    await waitFor(() => document.querySelectorAll('app-tab2 app-pokemon-card').length === 48, 'paginación tipos48');
  });

  await check('Equipo: máximo seis, indicador y nuevas incorporaciones deshabilitadas', async () => {
    await click('ion-tab-button[tab="tab1"]');
    await waitFor(() => location.pathname.endsWith('/tab1'), 'volver catálogo');
    for (let index = 0; index < 4; index++) {
      await evaluate(() => [...document.querySelectorAll('app-tab1 .team-button')].find((button) => (button.getAttribute('aria-label') ?? button.shadowRoot?.querySelector('button')?.getAttribute('aria-label'))?.startsWith('Agregar')).click());
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
    assert.equal(await teamCount(), 6);
    assert.equal(await evaluate(() => [...document.querySelectorAll('app-tab1 .team-button')].filter((button) => (button.getAttribute('aria-label') ?? button.shadowRoot?.querySelector('button')?.getAttribute('aria-label'))?.startsWith('Agregar')).every((button) => button.disabled)), true);
    await click('ion-tab-button[tab="tab3"]');
    await waitFor(() => document.querySelectorAll('app-tab3 app-pokemon-card').length === 6, 'equipo6');
    assert.match(await evaluate(() => document.querySelector('app-tab3 .team-counter').textContent), /Equipo completo/);
    assert.ok(await evaluate(() => document.querySelectorAll('app-tab3 .composition-badges ion-badge').length) > 0);
    await screenshot('team-desktop.png');
  });

  await check('Análisis defensivo: debilidades compartidas y actualización del equipo', async () => {
    await click('app-team-analysis > details > summary');
    await waitFor(() => document.querySelectorAll('app-team-analysis .defense-row').length > 0, 'análisis completo');
    assert.ok(await evaluate(() => document.querySelectorAll('app-team-analysis .shared-weakness').length > 0));
    await cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
    await evaluate(() => document.querySelector('app-team-analysis').scrollIntoView({ block: 'start' }));
    await screenshot('team-analysis-mobile.png');
    assert.ok(await evaluate(async () => { const content = await document.querySelector('app-tab3 ion-content').getScrollElement(); return content.scrollWidth <= content.clientWidth + 1; }));
    const removed = await evaluate(() => JSON.parse(localStorage.getItem('pokedex-ultimate.team.v1'))[0]);
    await click('app-tab3 app-pokemon-card .team-button');
    await waitFor(() => document.querySelector('app-team-analysis .shared-weakness')?.textContent.includes('de 5'), 'análisis actualizado a cinco');
    await click('app-team-analysis > details > summary');
    await click('ion-tab-button[tab="tab1"]');
    await waitFor(() => location.pathname.endsWith('/tab1'), 'volver a catálogo');
    await search(String(removed.id));
    await waitFor(() => document.querySelectorAll('app-tab1 app-pokemon-card').length === 1, 'buscar integrante quitado');
    await click('app-tab1 app-pokemon-card .team-button');
    await search('');
    await click('ion-tab-button[tab="tab3"]');
    await waitFor(() => document.querySelectorAll('app-tab3 app-pokemon-card').length === 6, 'equipo de seis restaurado');
    await cdp('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1100, deviceScaleFactor: 1, mobile: false });
  });
  await check('Copias de equipos: guardar, cargar, renombrar, actualizar y eliminar', async () => {
    const answer = async (text) => {
      await waitFor(() => document.querySelector('ion-alert')?.presented === true, 'confirmación de equipo');
      await new Promise(resolve => setTimeout(resolve, 350));
      await evaluate(value => [...document.querySelectorAll('ion-alert .alert-button')].find(button => button.textContent.trim() === value).click(), text);
      await waitFor(() => !document.querySelector('ion-alert'), 'cerrar confirmación');
    };
    const name = async (value) => evaluate(async text => {
      const input = await document.querySelector('app-saved-teams ion-input').getInputElement();
      input.value = text; input.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    }, value);
    await click('app-saved-teams summary');
    await name('Exploradores'); await click('app-saved-teams .save-team');
    await waitFor(() => document.querySelectorAll('.saved-team').length === 1, 'primera copia');
    await click('app-tab3 app-pokemon-card .team-button');
    await waitFor(() => document.querySelectorAll('app-tab3 app-pokemon-card').length === 5, 'editar equipo activo');
    await click('.saved-team .load-team'); await answer('Cancelar'); assert.equal(await teamCount(), 5);
    await click('.saved-team .load-team'); await answer('Cargar');
    await waitFor(() => document.querySelectorAll('app-tab3 app-pokemon-card').length === 6, 'restaurar copia');
    await name('Reserva'); await click('app-saved-teams .save-team');
    await waitFor(() => document.querySelectorAll('.saved-team').length === 2, 'segunda copia');
    await click('.saved-team:last-child .rename-team');
    await waitFor(() => document.querySelector('ion-alert')?.presented === true, 'renombrar copia');
    await evaluate(() => { const input = document.querySelector('ion-alert input'); input.value = 'Viajeros'; input.dispatchEvent(new Event('input', { bubbles: true })); });
    await answer('Guardar');
    await waitFor(() => document.querySelector('.saved-team:last-child h3')?.textContent === 'Viajeros', 'nombre nuevo');
    await click('app-tab3 app-pokemon-card .team-button');
    await click('.saved-team:last-child .update-team'); await answer('Actualizar');
    assert.equal(await evaluate(() => JSON.parse(localStorage.getItem('pokedex-ultimate.saved-teams.v1'))[1].members.length), 5);
    await click('.saved-team:first-child .load-team'); await answer('Cargar');
    await cdp('Page.reload', { ignoreCache: true });
    await waitFor(() => document.querySelectorAll('app-tab3 app-pokemon-card').length === 6 && document.querySelectorAll('.saved-team').length === 2, 'persisten copias y equipo');
    await click('app-saved-teams summary');
    await cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
    await evaluate(() => document.querySelector('app-saved-teams').scrollIntoView({ block: 'start' }));
    await screenshot('saved-teams-mobile.png');
    assert.ok(await evaluate(async () => { const content = await document.querySelector('app-tab3 ion-content').getScrollElement(); return content.scrollWidth <= content.clientWidth + 1; }));
    await click('.saved-team:last-child .delete-team'); await answer('Cancelar');
    assert.equal(await evaluate(() => document.querySelectorAll('.saved-team').length), 2);
    await click('.saved-team:last-child .delete-team'); await answer('Eliminar');
    assert.equal(await teamCount(), 6);
    assert.equal(await evaluate(() => document.querySelectorAll('.saved-team').length), 1);
    await click('app-saved-teams summary');
    await cdp('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1100, deviceScaleFactor: 1, mobile: false });
  });
  await check('Exportación real e importación validada con vista previa', async () => {
    await click('app-saved-teams > details > summary');
    const original = await evaluate(() => JSON.parse(localStorage.getItem('pokedex-ultimate.team.v1')).map(item => item.id));
    downloadCompleted = false;
    await click('.saved-team app-export-team ion-button');
    let exported;
    const exportPath = path.join(downloadRoot, 'pokedex-exploradores.json');
    for (let attempt = 0; attempt < 50; attempt++) {
      try { if (!downloadCompleted) throw new Error('Descarga pendiente'); exported = JSON.parse(await readFile(exportPath, 'utf8')); break; } catch { await new Promise(resolve => setTimeout(resolve, 100)); }
    }
    assert.equal(exported?.format, 'pokedex-ultimate-team'); assert.deepEqual(exported.members, original);
    const documentNode = await cdp('DOM.getDocument');
    const { nodeId } = await cdp('DOM.querySelector', { nodeId: documentNode.root.nodeId, selector: '#team-import-file' });
    await cdp('DOM.setFileInputFiles', { nodeId, files: [exportPath] });
    await waitFor(() => document.querySelectorAll('app-team-transfer .import-preview li').length === 6, 'vista previa validada');
    assert.equal(await evaluate(() => document.querySelectorAll('.saved-team').length), 1);
    await click('app-team-transfer .confirm-import');
    await waitFor(() => document.querySelector('app-team-transfer [role="alert"]')?.textContent.includes('nombre'), 'nombre duplicado rechazado');
    await evaluate(async () => { const input = await document.querySelector('app-team-transfer .import-name').getInputElement(); input.value = 'Respaldo importado'; input.dispatchEvent(new Event('input', { bubbles: true, composed: true })); });
    await cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
    await evaluate(() => document.querySelector('app-team-transfer .import-preview').scrollIntoView({ block: 'start' }));
    await screenshot('team-import-mobile.png');
    await click('app-team-transfer .confirm-import');
    await waitFor(() => document.querySelectorAll('.saved-team').length === 2 && !document.querySelector('.import-preview'), 'guardar importación');
    assert.deepEqual(await evaluate(() => JSON.parse(localStorage.getItem('pokedex-ultimate.team.v1')).map(item => item.id)), original);
    await evaluate(() => {
      const transfer = new DataTransfer(); transfer.items.add(new File(['{"format":"pokedex-ultimate-team","version":1,"name":"Inválido","members":[1,1]}'], 'invalid.json', { type: 'application/json' }));
      const input = document.querySelector('#team-import-file'); input.files = transfer.files; input.dispatchEvent(new Event('change', { bubbles: true }));
    });
    await waitFor(() => document.querySelector('app-team-transfer [role="alert"]')?.textContent.includes('diferentes'), 'archivo inválido rechazado');
    assert.equal(await evaluate(() => document.querySelectorAll('.saved-team').length), 2);
    assert.ok(await evaluate(async () => { const content = await document.querySelector('app-tab3 ion-content').getScrollElement(); return content.scrollWidth <= content.clientWidth + 1; }));
    await click('app-saved-teams > details > summary');
    await cdp('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1100, deviceScaleFactor: 1, mobile: false });
  });
  await check('Orden del equipo mediante botones y arrastre persiste al recargar', async () => {
    const original = await evaluate(() => JSON.parse(localStorage.getItem('pokedex-ultimate.team.v1')).map(p => p.id));
    await click('app-tab3 .order-toggle');
    await waitFor(() => document.querySelectorAll('app-tab3 ion-reorder-group ion-item').length === 6, 'lista para ordenar');
    await click('app-tab3 ion-reorder-group ion-item:first-child ion-button:nth-of-type(2)');
    const reordered = await evaluate(() => JSON.parse(localStorage.getItem('pokedex-ultimate.team.v1')).map(p => p.id));
    assert.deepEqual(reordered, [original[1], original[0], ...original.slice(2)]);
    await evaluate(() => document.querySelector('app-tab3 ion-reorder-group').scrollIntoView({ block: 'center' }));
    await new Promise(resolve => setTimeout(resolve, 400));
    const points = await evaluate(() => [...document.querySelectorAll('app-tab3 ion-reorder')].slice(0, 2).map(item => {
      const rect = item.getBoundingClientRect(); return { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 };
    }));
    await cdp('Input.dispatchMouseEvent', { type: 'mouseMoved', ...points[0] });
    await cdp('Input.dispatchMouseEvent', { type: 'mousePressed', ...points[0], button: 'left', clickCount: 1 });
    for (let step = 1; step <= 10; step++) {
      await cdp('Input.dispatchMouseEvent', { type: 'mouseMoved', x: points[0].x, y: points[0].y + (points[1].y - points[0].y) * step / 10, button: 'left', buttons: 1 });
      await new Promise(resolve => setTimeout(resolve, 40));
    }
    await cdp('Input.dispatchMouseEvent', { type: 'mouseReleased', ...points[1], button: 'left', clickCount: 1 });
    await new Promise(resolve => setTimeout(resolve, 400));
    assert.deepEqual(await evaluate(() => JSON.parse(localStorage.getItem('pokedex-ultimate.team.v1')).map(p => p.id)), original);
    await screenshot('team-order.png');
    await cdp('Page.reload', { ignoreCache: true });
    await waitFor(() => document.querySelectorAll('app-tab3 app-pokemon-card').length === 6, 'equipo después de reordenar');
    assert.deepEqual(await evaluate(() => JSON.parse(localStorage.getItem('pokedex-ultimate.team.v1')).map(p => p.id)), original);
  });
  await check('Persistencia después de recargar y eliminación individual', async () => {
    await cdp('Page.reload', { ignoreCache: true });
    await waitFor(() => document.querySelectorAll('app-tab3 app-pokemon-card').length === 6, 'equipo restaurado al recargar');
    await click('app-tab3 app-pokemon-card .team-button');
    await waitFor(() => document.querySelectorAll('app-tab3 app-pokemon-card').length === 5, 'eliminar integrante');
    assert.equal(await teamCount(), 5);
  });

  await check('Vaciar equipo exige confirmación y permite cancelar', async () => {
    await click('app-tab3 .team-heading ion-button');
    await waitFor(() => document.querySelector('ion-alert')?.presented === true, 'confirmación vaciar');
    await new Promise((resolve) => setTimeout(resolve, 350));
    await click('ion-alert .alert-button-role-cancel');
    await waitFor(() => !document.querySelector('ion-alert'), 'cancelación cierra alerta');
    assert.equal(await teamCount(), 5);
    await click('app-tab3 .team-heading ion-button');
    await waitFor(() => document.querySelector('ion-alert')?.presented === true && Boolean(document.querySelector('ion-alert .alert-button-role-destructive')), 'botón destructivo');
    await new Promise((resolve) => setTimeout(resolve, 350));
    await click('ion-alert .alert-button-role-destructive');
    await waitFor(() => document.querySelector('app-tab3 .team-empty')?.textContent.includes('Todavía no tenés'), 'equipo vacío');
    assert.equal(await teamCount(), 0);
    await click('app-tab3 .team-empty ion-button');
    await waitFor(() => location.pathname.endsWith('/tab1'), 'Explorar Pokémon navega');
  });

  await check('Diseño móvil: ancho390 y320, modal sin desborde', async () => {
    await cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
    await waitFor(() => document.querySelectorAll('app-tab1 app-pokemon-card').length >= 24, 'catálogo móvil');
    await evaluate(async () => document.querySelector('app-tab1 ion-content').scrollToTop(0));
    await new Promise((resolve) => setTimeout(resolve, 400));
    const overflow = await evaluate(async () => {
      const content = await document.querySelector('app-tab1 ion-content').getScrollElement();
      return { window: innerWidth, document: document.documentElement.scrollWidth, content: content.scrollWidth, client: content.clientWidth };
    });
    assert.ok(overflow.document <= overflow.window && overflow.content <= overflow.client + 1, JSON.stringify(overflow));
    await screenshot('catalog-mobile.png');
    await evaluate(async () => document.querySelector('app-tab1 ion-content').scrollToPoint(0, 400, 0));
    await screenshot('catalog-mobile-cards.png');
    await click('app-tab1 app-pokemon-card .card-main');
    await waitFor(() => document.querySelectorAll('ion-modal ion-progress-bar').length === 6, 'modal móvil');
    await screenshot('detail-mobile.png');
    await evaluate(() => document.querySelector('ion-modal .stats-heading').scrollIntoView({ block: 'start' }));
    await screenshot('detail-mobile-stats.png');
    await click('ion-modal ion-buttons ion-button');
    await waitFor(() => !document.querySelector('ion-modal'), 'cerrar modal móvil');
    await cdp('Emulation.setDeviceMetricsOverride', { width: 320, height: 740, deviceScaleFactor: 1, mobile: true });
    await evaluate(async () => document.querySelector('app-tab1 ion-content').scrollToTop(0));
    await new Promise((resolve) => setTimeout(resolve, 300));
    assert.ok(await evaluate(async () => {
      const content = await document.querySelector('app-tab1 ion-content').getScrollElement();
      return document.documentElement.scrollWidth <= innerWidth && content.scrollWidth <= content.clientWidth + 1;
    }));
    await screenshot('catalog-mobile-320.png');
  });

  await check('Scroll infinito carga la siguiente página', async () => {
    await evaluate(async () => document.querySelector('app-tab1 ion-content').scrollToBottom(0));
    await waitFor(() => document.querySelectorAll('app-tab1 app-pokemon-card').length >= 48, 'scroll48');
  });

  await check('Fallo de conexión visible y reintento después de reconectar', async () => {
    expectedOffline = true;
    await cdp('Network.setCacheDisabled', { cacheDisabled: true });
    await cdp('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
    await search('999');
    await waitFor(() => document.querySelector('app-tab1 .error-state')?.textContent.includes('No pudimos buscar'), 'mensaje sin conexión');
    await cdp('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
    expectedOffline = false;
    await click('app-tab1 .error-state ion-button');
    await waitFor(() => document.querySelectorAll('app-tab1 app-pokemon-card').length === 1 && /gimmighoul/i.test(document.querySelector('app-tab1 app-pokemon-card').textContent), 'reintento exitoso');
    await search('');
  });

  const selectOption = async (selector, value) => {
    await click(selector);
    await waitFor(() => document.querySelector('ion-alert')?.presented === true, 'selector presentado');
    await new Promise(resolve => setTimeout(resolve, 350));
    await evaluate((query, selected) => {
      const options = [...document.querySelectorAll(query + ' ion-select-option')];
      const index = options.findIndex(option => option.value === selected);
      if (index < 0) throw new Error('Opción ausente: ' + selected);
      document.querySelectorAll('ion-alert .alert-radio-button')[index].click();
    }, selector, value);
    await click('ion-alert .alert-button:not(.alert-button-role-cancel)');
    await waitFor(() => !document.querySelector('ion-alert'), 'selector cerrado');
  };

  await check('Descripción española, shiny, movimientos por juego y variedades', async () => {
    await search('6');
    await waitFor(() => document.querySelectorAll('app-tab1 app-pokemon-card').length === 1 && /charizard/i.test(document.querySelector('app-tab1 app-pokemon-card').textContent), 'Charizard');
    await click('app-tab1 app-pokemon-card .card-main');
    await waitFor(() => document.querySelector('.species-description')?.getAttribute('lang') === 'es', 'descripción española');
    const original = await evaluate(() => document.querySelector('ion-modal .detail-hero img').src);
    await click('ion-modal .shiny-toggle');
    assert.notEqual(await evaluate(() => document.querySelector('ion-modal .detail-hero img').src), original);
    await click('ion-modal .moves-section summary');
    await selectOption('ion-modal .move-version', 'scarlet-violet');
    await selectOption('ion-modal .move-method', 'level-up');
    await waitFor(() => document.querySelectorAll('.move-list li').length === 12, 'primeros movimientos');
    assert.match(await evaluate(() => document.querySelector('.move-list').textContent), /Nivel/);
    await click('ion-modal .more-moves');
    await waitFor(() => document.querySelectorAll('.move-list li').length > 12, 'más movimientos');
    await evaluate(() => document.querySelector('.moves-section').scrollIntoView());
    await screenshot('moves-mobile.png');
    await selectOption('ion-modal .variety-select', 'charizard-mega-x');
    await waitFor(() => /charizard mega x/i.test(document.querySelector('ion-modal h1')?.textContent ?? ''), 'variedad Mega X');
    assert.equal(await evaluate(() => document.querySelectorAll('ion-modal ion-progress-bar').length), 6);
    await click('ion-modal ion-buttons ion-button');
    await waitFor(() => !document.querySelector('ion-modal'), 'cerrar variedad');
  });

  await check('Orden y búsqueda sobreviven a una recarga', async () => {
    await search('char');
    await waitFor(() => document.querySelectorAll('app-tab1 app-pokemon-card').length >= 3, 'búsqueda parcial');
    await selectOption('app-tab1 .order-select', 'number-desc');
    await cdp('Page.reload', { ignoreCache: true });
    await waitFor(() => document.querySelector('app-tab1 .order-select')?.value === 'number-desc' && document.querySelectorAll('app-tab1 app-pokemon-card').length >= 3, 'preferencias restauradas');
    assert.equal(await evaluate(() => document.querySelector('app-tab1 ion-searchbar').value), 'char');
    const ids = await evaluate(() => [...document.querySelectorAll('app-tab1 app-pokemon-card .dex-number')].map(el => Number(el.textContent.replace(/\D/g, ''))));
    assert.ok(ids.length >= 3);
    assert.deepEqual(ids, [...ids].sort((a, b) => b - a));
    await selectOption('app-tab1 .order-select', 'api');
    await search('');
    await waitFor(() => document.querySelectorAll('app-tab1 app-pokemon-card').length >= 24, 'catálogo restaurado');
    await evaluate(async () => document.querySelector('app-tab1 ion-content').scrollToPoint(0, 450, 0));
    await new Promise(resolve => setTimeout(resolve, 250));
    await click('ion-tab-button[tab="tab2"]');
    await click('ion-tab-button[tab="tab1"]');
    await waitFor(async () => Math.abs((await document.querySelector('app-tab1 ion-content').getScrollElement()).scrollTop - 450) < 5, 'posición restaurada');
  });

  await check('Tema oscuro persistente y adaptación al sistema', async () => {
    await click('ion-tab-button[tab="tab3"]');
    await waitFor(() => Boolean(document.querySelector('.theme-select')), 'apariencia');
    await selectOption('.theme-select', 'dark');
    assert.equal(await evaluate(() => document.documentElement.classList.contains('app-dark')), true);
    await cdp('Page.reload', { ignoreCache: true });
    await waitFor(() => document.querySelector('.theme-select')?.value === 'dark', 'tema restaurado');
    await click('ion-tab-button[tab="tab1"]');
    await waitFor(() => document.querySelectorAll('app-tab1 app-pokemon-card').length >= 24, 'catálogo oscuro');
    await evaluate(async () => document.querySelector('app-tab1 ion-content').scrollToTop(0));
    assert.equal(await evaluate(() => getComputedStyle(document.querySelector('.catalog-hero')).backgroundColor), 'rgb(52, 35, 50)');
    await screenshot('dark-mobile.png');
    await click('ion-tab-button[tab="tab3"]');
    await selectOption('.theme-select', 'system');
    await cdp('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'dark' }] });
    await waitFor(() => document.documentElement.classList.contains('app-dark'), 'sistema oscuro');
    await cdp('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }] });
    await waitFor(() => !document.documentElement.classList.contains('app-dark'), 'sistema claro');
    await click('ion-tab-button[tab="tab1"]');
  });

  await check('Ficha básica guardada disponible sin conexión', async () => {
    await click('app-visited-pokemon summary');
    await waitFor(() => document.querySelectorAll('app-visited-pokemon ion-button').length > 0, 'copias guardadas');
    expectedOffline = true;
    await cdp('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
    await click('app-visited-pokemon li ion-button');
    await waitFor(() => document.querySelector('ion-modal .info-banner')?.textContent.includes('copia básica guardada'), 'ficha offline');
    assert.equal(await evaluate(() => document.querySelectorAll('ion-modal ion-progress-bar').length), 6);
    assert.equal(await evaluate(() => document.querySelectorAll('ion-modal app-pokemon-research, ion-modal app-ability-info').length), 0);
    await screenshot('offline-detail-mobile.png');
    await click('ion-modal ion-buttons ion-button');
    await waitFor(() => !document.querySelector('ion-modal'), 'cerrar copia');
    await cdp('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
    expectedOffline = false;
  });

  await check('Imágenes normal y shiny descargadas sobreviven recarga y funcionan sin red ni caché HTTP', async () => {
    await click('app-visited-pokemon li ion-button');
    await waitFor(() => document.querySelector('ion-modal')?.presented, 'copia presentada');
    await click('ion-modal .detail-body > ion-button');
    await waitFor(() => !document.querySelector('ion-modal .info-banner') && Boolean(document.querySelector('ion-modal .download-images')), 'ficha actualizada');
    await click('ion-modal .download-images');
    await waitFor(() => document.querySelector('ion-modal')?.textContent.includes('Imágenes guardadas para consultar sin conexión.'), 'descarga completa');
    await click('ion-modal ion-buttons ion-button');
    await waitFor(() => !document.querySelector('ion-modal'), 'cerrar ficha descargada');
    await cdp('Page.reload');
    await waitFor(() => Boolean(document.querySelector('app-visited-pokemon summary')), 'recarga');
    await click('app-visited-pokemon summary');
    expectedOffline = true;
    await cdp('Network.setCacheDisabled', { cacheDisabled: true });
    await cdp('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
    try {
      await click('app-visited-pokemon li ion-button');
      await waitFor(() => { const img = document.querySelector('ion-modal .detail-hero img'); return img?.src.startsWith('blob:') && img.complete && img.naturalWidth > 0; }, 'imagen normal local');
      await click('ion-modal .shiny-toggle');
      await waitFor(() => { const img = document.querySelector('ion-modal .detail-hero img'); return img?.alt.includes(' shiny') && img.src.startsWith('blob:') && img.complete && img.naturalWidth > 0; }, 'shiny local');
      await screenshot('offline-shiny-mobile.png');
      await click('ion-modal ion-buttons ion-button');
      await waitFor(() => !document.querySelector('ion-modal'), 'cerrar shiny');
    } finally {
      await cdp('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
      await cdp('Network.setCacheDisabled', { cacheDisabled: false });
      expectedOffline = false;
    }
  });

  await check('Gestión de copias: cancelar, quitar una y borrar sin perder equipo ni favoritos', async () => {
    const stored = key => evaluate(name => localStorage.getItem(name), key);
    const team = await stored('pokedex-ultimate.team.v1');
    const favorites = await stored('pokedex-ultimate.favorites.v1');
    const before = JSON.parse(await stored('pokedex-ultimate.visited.v1'));
    assert.ok(before.length > 1);
    await click('app-visited-pokemon .clear-snapshots');
    await waitFor(() => document.querySelector('ion-alert')?.presented, 'confirmación de borrado');
    await click('ion-alert .alert-button-role-cancel');
    await waitFor(() => !document.querySelector('ion-alert'), 'cancelado');
    assert.equal(JSON.parse(await stored('pokedex-ultimate.visited.v1')).length, before.length);
    await click('app-visited-pokemon li ion-button[color="danger"]');
    await waitFor(() => document.querySelector('ion-alert')?.presented, 'confirmación de copia');
    await click('ion-alert .alert-button-role-destructive');
    await waitFor(() => !document.querySelector('ion-alert'), 'copia eliminada');
    assert.equal(JSON.parse(await stored('pokedex-ultimate.visited.v1')).length, before.length - 1);
    await click('app-visited-pokemon .clear-snapshots');
    await waitFor(() => document.querySelector('ion-alert')?.presented, 'confirmación de todas');
    await click('ion-alert .alert-button-role-destructive');
    await waitFor(() => !document.querySelector('ion-alert'), 'borrado completo');
    assert.equal(await stored('pokedex-ultimate.visited.v1'), null);
    assert.equal(await stored('pokedex-ultimate.team.v1'), team);
    assert.equal(await stored('pokedex-ultimate.favorites.v1'), favorites);
    assert.ok(await evaluate(() => document.querySelector('app-visited-pokemon').textContent.includes('Abrí una ficha')));
  });

  assert.equal(report.runtimeExceptions.length, 0, `Excepciones JS: ${report.runtimeExceptions.join('\n')}`);
  assert.equal(report.consoleErrors.length, 0, `Errores consola: ${report.consoleErrors.join('\n')}`);
  assert.equal(report.httpErrors.filter((error) => !error.expected).length, 0, 'HTTP inesperado');
  assert.equal(report.networkFailures.filter((error) => !error.expected).length, 0, 'Fallos de red inesperados');
  report.ok = true;
} catch (error) {
  report.ok = false;
  report.failure = error.stack ?? String(error);
  console.error(report.failure);
  process.exitCode = 1;
} finally {
  report.finishedAt = new Date().toISOString();
  await writeFile(path.join(artifactRoot, 'report.json'), JSON.stringify(report, null, 2));
  socket?.close();
  await new Promise((resolve) => server.close(resolve));
  console.log(`Informe: ${path.join(artifactRoot, 'report.json')}`);
}
