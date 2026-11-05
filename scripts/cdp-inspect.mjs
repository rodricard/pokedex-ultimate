// Herramienta local para inspeccionar la página de pruebas que Chrome mantiene abierta.
const pages = await (await fetch('http://127.0.0.1:9222/json/list')).json();
const target = pages.find((page) => page.url.includes('127.0.0.1:4173'));
const socket = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((resolve) => socket.addEventListener('open', resolve, { once: true }));
socket.addEventListener('message', ({ data }) => { const result = JSON.parse(data); console.log(JSON.stringify(result)); socket.close(); });
socket.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { expression: process.argv[2] ?? "document.querySelector('ion-modal')?.innerHTML", returnByValue: true, awaitPromise: true } }));
