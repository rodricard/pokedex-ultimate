import { IDBFactory } from 'fake-indexeddb';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { allowedSprite, OfflineImagesService } from './offline-images.service';
import { Pokemon } from '../models/pokemon.model';

const url = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/1.png';
const pokemon = (id = 1) => ({ id, sprites: { front_default: url, front_shiny: url } }) as Pokemon;
const png = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10, 0]);
describe('Imágenes sin conexión', () => {
  beforeEach(async () => {
    vi.stubGlobal('indexedDB', new IDBFactory());
    vi.stubGlobal('Blob', (await new Response().blob()).constructor);
    vi.stubGlobal('fetch', vi.fn(async () => new Response(png)));
  });
  afterEach(() => vi.unstubAllGlobals());
  it('solo acepta PNG del repositorio de sprites previsto', () => {
    expect(allowedSprite(url)).toBe(true);
    for (const value of ['http://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/1.png', 'https://evil.test/1.png', url + '?redirect=1', 'data:image/png,test']) expect(allowedSprite(value)).toBe(false);
  });
  it('persiste ambas imágenes entre instancias y permite borrar una o todas', async () => {
    const service = new OfflineImagesService();
    expect(await service.save(pokemon())).toBe(true);
    const restored = new OfflineImagesService();
    expect((await restored.read(1))?.shiny?.size).toBe(png.length);
    expect(await restored.remove(1)).toBe(true); expect(await service.read(1)).toBeUndefined();
    await service.save(pokemon()); await service.save(pokemon(2));
    expect(await service.remove()).toBe(true); expect(await service.read(2)).toBeUndefined();
  });
  it('conserva la copia previa si falla la segunda descarga', async () => {
    const service = new OfflineImagesService(); await service.save(pokemon());
    vi.mocked(fetch).mockResolvedValueOnce(new Response(png)).mockRejectedValueOnce(new Error('offline'));
    expect(await service.save(pokemon())).toBe(false);
    expect((await service.read(1))?.shiny?.size).toBe(png.length);
    expect(service.busy()).toBe(false); expect(service.error()).not.toBe('');
  });
  it('rechaza contenido ejecutable y descargas mayores de 512 KiB', async () => {
    const service = new OfflineImagesService();
    vi.mocked(fetch).mockResolvedValueOnce(new Response('<svg onload="alert(1)"/>'));
    expect(await service.save(pokemon())).toBe(false);
    vi.mocked(fetch).mockResolvedValueOnce(new Response(new Uint8Array(512 * 1024 + 1)));
    expect(await service.save(pokemon())).toBe(false); expect(await service.read(1)).toBeUndefined();
  });
  it('limita los paquetes guardados a los 30 más recientes', async () => {
    const service = new OfflineImagesService();
    for (let id = 1; id <= 31; id++) { vi.spyOn(Date, 'now').mockReturnValue(id); await service.save(pokemon(id)); }
    vi.restoreAllMocks();
    expect(await service.read(1)).toBeUndefined(); expect(await service.read(31)).toBeDefined();
  });
});
