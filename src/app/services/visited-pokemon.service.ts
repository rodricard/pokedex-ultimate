import { computed, Injectable, signal } from '@angular/core';
import { Pokemon } from '../models/pokemon.model';
import { isPokemon } from './pokemon.service';
export interface VisitedPokemon { pokemon: Pokemon; savedAt: string }
export const VISITED_KEY = 'pokedex-ultimate.visited.v1';
@Injectable({ providedIn: 'root' })
export class VisitedPokemonService {
  private readonly state = signal<readonly VisitedPokemon[]>([]);
  readonly entries = this.state.asReadonly(); readonly error = signal(''); private unavailable = false;
  readonly sizeKiB = computed(() => Math.ceil(new Blob([JSON.stringify(this.entries())]).size / 1024));
  constructor() {
    try {
      const stored = localStorage.getItem(VISITED_KEY); if (!stored) return;
      const entries: unknown = JSON.parse(stored);
      if (!Array.isArray(entries) || entries.length > 30 || !entries.every(entry => entry && isPokemon(entry.pokemon) && typeof entry.savedAt === 'string' && Number.isFinite(Date.parse(entry.savedAt)))
        || new Set(entries.map(entry => entry.pokemon.id)).size !== entries.length) throw new Error('Invalid snapshots');
      this.state.set(entries);
    } catch { this.unavailable = true; this.error.set('No pudimos leer las fichas guardadas. Conservamos los datos; revisá el almacenamiento.'); }
  }
  find(id: number): VisitedPokemon | undefined { return this.entries().find(entry => entry.pokemon.id === id); }
  remove(id: number): boolean {
    if (this.unavailable) return false;
    const entries = this.entries().filter(entry => entry.pokemon.id !== id);
    try {
      localStorage.setItem(VISITED_KEY, JSON.stringify(entries));
      this.state.set(entries); this.error.set(''); return true;
    } catch { this.error.set('No se pudo quitar la ficha guardada. Intentá nuevamente.'); return false; }
  }
  clear(): boolean {
    try {
      localStorage.removeItem(VISITED_KEY);
      this.state.set([]); this.unavailable = false; this.error.set(''); return true;
    } catch { this.error.set('No se pudieron borrar las fichas guardadas. Intentá nuevamente.'); return false; }
  }
  save(pokemon: Pokemon): void {
    if (this.unavailable || !isPokemon(pokemon)) return;
    // Copia básica y acotada: no guardar toda la respuesta de movimientos e imágenes.
    const basic: Pokemon = { id: pokemon.id, name: pokemon.name, height: pokemon.height, weight: pokemon.weight,
      species: pokemon.species, sprites: { front_default: pokemon.sprites.front_default },
      types: pokemon.types, abilities: pokemon.abilities, stats: pokemon.stats };
    const entries = [{ pokemon: basic, savedAt: new Date().toISOString() }, ...this.entries().filter(entry => entry.pokemon.id !== pokemon.id)].slice(0, 30);
    try { localStorage.setItem(VISITED_KEY, JSON.stringify(entries)); this.state.set(entries); this.error.set(''); }
    catch { this.error.set('No se pudo guardar una copia de la ficha para consultar sin conexión.'); }
  }
}
