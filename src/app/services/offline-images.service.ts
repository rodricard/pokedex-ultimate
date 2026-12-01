import { Injectable, signal } from '@angular/core';
import { Pokemon } from '../models/pokemon.model';

export interface OfflineImages { id: number; normal: Blob; shiny?: Blob; savedAt: number }
interface StoredImages { id: number; normal: ArrayBuffer; shiny?: ArrayBuffer; savedAt: number }
const LIMIT = 512 * 1024;
const DB_NAME = 'pokedex-ultimate.offline-images.v1';

export function allowedSprite(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  try {
    const url = new URL(value);
    return url.origin === 'https://raw.githubusercontent.com' && url.pathname.startsWith('/PokeAPI/sprites/master/sprites/pokemon/')
      && url.pathname.endsWith('.png') && !url.search && !url.username && !url.password;
  } catch { return false; }
}

@Injectable({ providedIn: 'root' })
export class OfflineImagesService {
  readonly busy = signal(false);
  readonly error = signal('');
  private database?: Promise<IDBDatabase>;

  private open(): Promise<IDBDatabase> {
    if (!this.database) {
      this.database = new Promise<IDBDatabase>((resolve, reject) => {
        const request = indexedDB.open(DB_NAME, 1);
        request.onupgradeneeded = () => request.result.createObjectStore('images', { keyPath: 'id' });
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
        request.onblocked = () => reject(new Error('Almacenamiento ocupado'));
      }).catch(error => { this.database = undefined; throw error; });
    }
    return this.database;
  }

  async read(id: number): Promise<OfflineImages | undefined> {
    const db = await this.open();
    return new Promise((resolve, reject) => {
      const request = db.transaction('images').objectStore('images').get(id);
      request.onsuccess = () => {
        const record = request.result as StoredImages | undefined;
        resolve(record ? { ...record, normal: new Blob([record.normal], { type: 'image/png' }),
          shiny: record.shiny ? new Blob([record.shiny], { type: 'image/png' }) : undefined } : undefined);
      };
      request.onerror = () => reject(request.error);
    });
  }

  async remove(id?: number): Promise<boolean> {
    if (this.busy()) { this.error.set('Esperá a que termine la descarga antes de borrar imágenes.'); return false; }
    this.busy.set(true);
    try {
      const db = await this.open();
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction('images', 'readwrite');
        const store = tx.objectStore('images');
        if (id === undefined) store.clear(); else store.delete(id);
        tx.oncomplete = () => resolve(); tx.onabort = () => reject(tx.error);
      });
      this.error.set(''); return true;
    } catch { this.error.set('No se pudieron borrar las imágenes guardadas. Intentá nuevamente.'); return false; }
    finally { this.busy.set(false); }
  }

  private async download(url: string): Promise<Blob> {
    if (!allowedSprite(url)) throw new Error('Origen de imagen no permitido');
    const response = await fetch(url, { credentials: 'omit', redirect: 'error', signal: AbortSignal.timeout(15000) });
    if (!response.ok || !response.body) throw new Error('Descarga incompleta');
    const reader = response.body.getReader();
    const chunks: Uint8Array<ArrayBuffer>[] = [];
    let size = 0;
    try {
      for (;;) {
        const { value, done } = await reader.read(); if (done) break;
        size += value.byteLength;
        if (size > LIMIT) throw new Error('Imagen demasiado grande');
        chunks.push(new Uint8Array(value));
      }
    } finally { await reader.cancel(); }
    const blob = new Blob(chunks, { type: 'image/png' });
    const signature = new Uint8Array(await blob.slice(0, 8).arrayBuffer());
    if (![137, 80, 78, 71, 13, 10, 26, 10].every((byte, index) => signature[index] === byte)) throw new Error('Imagen no válida');
    return blob;
  }

  async save(pokemon: Pokemon): Promise<boolean> {
    if (this.busy()) return false;
    this.busy.set(true); this.error.set('');
    try {
      const sprites = pokemon.sprites;
      const normalUrl = sprites.other?.['official-artwork']?.front_default || sprites.front_default;
      const shinyUrl = sprites.other?.['official-artwork']?.front_shiny || sprites.front_shiny;
      if (!normalUrl) throw new Error('Sin imagen');
      const normal = await (await this.download(normalUrl)).arrayBuffer();
      const shiny = shinyUrl ? await (await this.download(shinyUrl)).arrayBuffer() : undefined;
      const db = await this.open();
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction('images', 'readwrite');
        const store = tx.objectStore('images');
        store.put({ id: pokemon.id, normal, shiny, savedAt: Date.now() } satisfies StoredImages);
        const all = store.getAll();
        all.onsuccess = () => {
          const records = all.result as StoredImages[];
          records.sort((a, b) => b.savedAt - a.savedAt);
          for (const record of records.slice(30)) store.delete(record.id);
        };
        tx.oncomplete = () => resolve(); tx.onabort = () => reject(tx.error);
      });
      return true;
    } catch { this.error.set('No se completó la descarga. Revisá Internet y el espacio disponible. Las imágenes anteriores se conservan.'); return false; }
    finally { this.busy.set(false); }
  }
}
