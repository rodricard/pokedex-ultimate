import { Injectable, signal } from '@angular/core';
export type CatalogOrder = 'api' | 'number-asc' | 'number-desc' | 'name-asc' | 'name-desc';
export interface CatalogPreferences { query: string; generation: string; type: string; order: CatalogOrder }
export const CATALOG_KEY = 'pokedex-ultimate.catalog.v1';
const orders = ['api', 'number-asc', 'number-desc', 'name-asc', 'name-desc'];
@Injectable({ providedIn: 'root' })
export class CatalogPreferencesService {
  readonly error = signal('');
  read(): CatalogPreferences {
    const fallback: CatalogPreferences = { query: '', generation: '', type: '', order: 'api' };
    try {
      const raw = localStorage.getItem(CATALOG_KEY); if (!raw) return fallback;
      const value = JSON.parse(raw);
      if (!value || typeof value.query !== 'string' || value.query.length > 100 || typeof value.generation !== 'string'
        || !/^(generation-[a-z]+)?$/.test(value.generation) || typeof value.type !== 'string' || !/^[a-z-]*$/.test(value.type) || !orders.includes(value.order)) return fallback;
      return { query: value.query, generation: value.generation, type: value.type, order: value.order };
    } catch { this.error.set('No pudimos recuperar los filtros guardados.'); return fallback; }
  }
  save(value: CatalogPreferences): void {
    try { localStorage.setItem(CATALOG_KEY, JSON.stringify(value)); this.error.set(''); }
    catch { this.error.set('Los filtros funcionan, pero no se pudieron guardar para la próxima visita.'); }
  }
}
