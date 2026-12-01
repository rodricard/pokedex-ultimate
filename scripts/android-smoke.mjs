// Prueba un APK debug ya abierto en un emulador de pruebas, sin borrar sus datos.
// Requiere adb en PATH y su WebView publicada mediante adb forward en el puerto 9223.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

const artifacts = path.resolve('.artifacts/android');
await mkdir(artifacts, { recursive: true });
const serial = process.env.ANDROID_SERIAL ?? 'emulator-5554';
const adb = (...args) => execFileSync('adb', ['-s', serial, ...args], { encoding: 'utf8' });
const report = { device: serial, checks: [], skipped: [], exceptions: [], startedAt: new Date().toISOString(), ok: false };
const pages = await (await fetch('http://127.0.0.1:9223/json/list')).json();
const page = pages.find(item => item.url.startsWith('https://localhost'));
assert.ok(page, 'No se encontró la WebView de Capacitor');
const socket = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((resolve, reject) => { socket.addEventListener('open', resolve, { once: true }); socket.addEventListener('error', reject, { once: true }); });
const pending = new Map();
let sequence = 0;
socket.addEventListener('message', ({ data }) => {
  const message = JSON.parse(data);
  if (message.method === 'Runtime.exceptionThrown') report.exceptions.push(message.params.exceptionDetails.text);
  if (!message.id) return;
  const task = pending.get(message.id);
  if (!task) return;
  clearTimeout(task.timer); pending.delete(message.id);
  if (message.error) task.reject(new Error(JSON.stringify(message.error))); else task.resolve(message.result);
});
const cdp = (method, params = {}) => new Promise((resolve, reject) => {
  const id = ++sequence;
  const timer = setTimeout(() => { pending.delete(id); reject(new Error('Tiempo agotado: ' + method)); }, 20000);
  pending.set(id, { resolve, reject, timer }); socket.send(JSON.stringify({ id, method, params }));
});
const evaluate = async (fn, ...args) => {
  const result = await cdp('Runtime.evaluate', { expression: `(${fn.toString()})(...${JSON.stringify(args)})`, returnByValue: true, awaitPromise: true });
  if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description ?? result.exceptionDetails.text);
  return result.result.value;
};
const wait = async (fn, description) => {
  for (let attempt = 0; attempt < 150; attempt++) {
    if (await evaluate(fn)) return;
    await new Promise(resolve => setTimeout(resolve, 300));
  }
  throw new Error('No se cumplió: ' + description);
};
const click = query => evaluate(selector => {
  const element = document.querySelector(selector);
  if (!element || element.disabled) throw new Error('Control no disponible: ' + selector);
  element.click();
}, query);
const capture = async name => {
  const png = execFileSync('adb', ['-s', serial, 'exec-out', 'screencap', '-p'], { maxBuffer: 16 * 1024 * 1024 });
  assert.ok(png.length > 8 && png[0] === 137, 'Captura PNG disponible');
  await writeFile(path.join(artifacts, name), png);
};
const check = async (name, task) => {
  await task(); report.checks.push(name); console.log('PASS ' + name);
};
try {
  await cdp('Runtime.enable');
  await wait(() => Boolean(document.querySelector('ion-tab-button[tab="tab1"]')), 'navegación');
  await click('ion-tab-button[tab="tab1"]');
  await wait(() => Boolean(document.querySelector('app-tab1 ion-searchbar')), 'catálogo');
  await evaluate(async () => {
    const input = await document.querySelector('app-tab1 ion-searchbar').getInputElement();
    input.value = ''; input.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
  });
  await check('Arranque nativo y catálogo real', async () => {
    await wait(() => document.querySelectorAll('app-tab1 app-pokemon-card').length >= 24, '24 Pokémon');
    assert.equal(await evaluate(() => window.Capacitor.getPlatform()), 'android');
    assert.equal(await evaluate(() => document.querySelectorAll('ion-tab-button').length), 3);
    await capture('catalog.png');
  });
  await check('Búsqueda y ficha con estadísticas', async () => {
    await evaluate(async () => {
      const input = await document.querySelector('app-tab1 ion-searchbar').getInputElement();
      input.value = '25'; input.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    });
    await wait(() => document.querySelectorAll('app-tab1 app-pokemon-card').length === 1 && /pikachu/i.test(document.querySelector('app-tab1 app-pokemon-card').textContent), 'Pikachu');
    await click('app-tab1 app-pokemon-card .card-main');
    await wait(() => document.querySelectorAll('ion-modal ion-progress-bar').length === 6 && document.querySelector('ion-modal')?.presented, 'ficha');
    await capture('detail.png');
    await click('ion-modal .download-images');
    await wait(() => document.querySelector('ion-modal')?.textContent.includes('Imágenes guardadas para consultar sin conexión.'), 'imágenes descargadas');
  });
  if (process.env.SKIP_BACK_TEST === '1') {
    report.skipped.push('Botón Atrás físico: requiere comprobación manual en este dispositivo');
    await click('ion-modal ion-buttons ion-button');
    await wait(() => !document.querySelector('ion-modal'), 'cerrar modal con botón');
  } else await check('Botón Atrás de Android cierra el modal', async () => {
    await new Promise(resolve => setTimeout(resolve, 500));
    adb('shell', 'input', 'keyevent', '4');
    await wait(() => !document.querySelector('ion-modal'), 'modal cerrado');
    assert.equal(await evaluate(() => location.pathname), '/tabs/tab1');
  });
  await check('Equipo persistente al recargar la WebView', async () => {
    const hasPikachu = await evaluate(() => JSON.parse(localStorage.getItem('pokedex-ultimate.team.v1') ?? '[]').some(item => item.id === 25));
    if (!hasPikachu) await click('app-tab1 app-pokemon-card .team-button');
    await click('ion-tab-button[tab="tab3"]');
    await wait(() => /pikachu/i.test(document.querySelector('app-tab3')?.textContent ?? ''), 'equipo');
    await cdp('Page.reload');
    await wait(() => /pikachu/i.test(document.querySelector('app-tab3')?.textContent ?? ''), 'equipo después de recargar');
    await capture('team.png');
  });
  await check('Tipos y navegación sin desborde horizontal', async () => {
    await click('ion-tab-button[tab="tab2"]');
    await wait(() => Boolean(document.querySelector('app-tab2 ion-content')), 'pestaña tipos');
    assert.equal(await evaluate(async () => {
      const content = await document.querySelector('app-tab2 ion-content').getScrollElement();
      return content.scrollWidth <= content.clientWidth + 1;
    }), true);
    await capture('types.png');
  });
  await check('Apariencia clara y oscura ajusta la barra de estado nativa', async () => {
    await click('ion-tab-button[tab="tab1"]');
    await wait(() => Boolean(document.querySelector('app-appearance ion-select')), 'apariencia');
    const original = await evaluate(() => document.querySelector('app-appearance ion-select').value);
    const setMode = mode => evaluate(value => {
      document.querySelector('app-appearance ion-select').dispatchEvent(new CustomEvent('ionChange', { detail: { value }, bubbles: true }));
    }, mode);
    try {
      await setMode('dark');
      await wait(() => document.documentElement.classList.contains('app-dark'), 'modo oscuro');
      await wait(async () => (await window.Capacitor.Plugins.StatusBar.getInfo()).style === 'DARK', 'barra oscura');
      await capture('team-dark.png');
      await setMode('light');
      await wait(() => !document.documentElement.classList.contains('app-dark'), 'modo claro');
      await wait(async () => (await window.Capacitor.Plugins.StatusBar.getInfo()).style === 'LIGHT', 'barra clara');
    } finally { await setMode(original); }
  });
  await check('Imágenes descargadas normal y shiny sin red después de recargar', async () => {
    await click('ion-tab-button[tab="tab1"]');
    await cdp('Page.reload');
    await wait(() => Boolean(document.querySelector('app-visited-pokemon summary')), 'fichas después de recargar');
    await click('app-visited-pokemon summary');
    await cdp('Network.enable');
    await cdp('Network.setCacheDisabled', { cacheDisabled: true });
    await cdp('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
    try {
      await evaluate(() => [...document.querySelectorAll('app-visited-pokemon li ion-button')].find(button => /pikachu/i.test(button.textContent))?.click());
      await wait(() => { const img = document.querySelector('ion-modal .detail-hero img'); return img?.src.startsWith('blob:') && img.complete && img.naturalWidth > 0; }, 'imagen normal offline');
      await click('ion-modal .shiny-toggle');
      await wait(() => { const img = document.querySelector('ion-modal .detail-hero img'); return img?.alt.includes(' shiny') && img.src.startsWith('blob:') && img.complete && img.naturalWidth > 0; }, 'shiny offline');
      await capture('offline-shiny.png');
      await click('ion-modal ion-buttons ion-button');
      await wait(() => !document.querySelector('ion-modal'), 'cerrar ficha offline');
    } finally {
      await cdp('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
      await cdp('Network.setCacheDisabled', { cacheDisabled: false });
    }
  });
  assert.equal(report.exceptions.length, 0);
  report.ok = true;
} catch (error) { report.failure = error.stack; process.exitCode = 1; console.error(error); }
finally {
  report.finishedAt = new Date().toISOString();
  await writeFile(path.join(artifacts, 'report.json'), JSON.stringify(report, null, 2));
  socket.close();
}
