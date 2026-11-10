import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, from, map, mergeMap, shareReplay, throwError, timeout, toArray } from 'rxjs';
import { environment } from '../../environments/environment';
import { Pokemon } from '../models/pokemon.model';

const record = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;
const named = (value: unknown): value is { name: string; url?: string } => record(value) && typeof value['name'] === 'string' && /^[a-z0-9-]+$/.test(value['name']);
export interface SpeciesInfo { category: string; descriptions: { text: string; version: string; language: string }[]; varieties: string[] }
export interface LearnMove { name: string; version: string; versionId: number; method: string; level: number }
export interface MoveInfo { name: string; label: string; type: string; category: string; power: number | null; accuracy: number | null; pp: number | null }

export function learnset(pokemon: Pokemon): LearnMove[] {
  if (!Array.isArray(pokemon.moves)) return [];
  return pokemon.moves.flatMap(entry => {
    if (!record(entry) || !named(entry.move) || !Array.isArray(entry.version_group_details)) return [];
    return entry.version_group_details.filter(detail => record(detail) && named(detail.version_group) && named(detail.move_learn_method)
      && Number.isInteger(detail.level_learned_at) && detail.level_learned_at >= 0).map(detail => ({
        name: entry.move.name, version: detail.version_group.name,
        versionId: Number(detail.version_group.url?.match(/\/(\d+)\/?$/)?.[1] ?? 0),
        method: detail.move_learn_method.name, level: detail.level_learned_at,
      }));
  });
}

export function speciesInfo(value: unknown): SpeciesInfo {
  if (!record(value) || !Array.isArray(value['varieties']) || !Array.isArray(value['flavor_text_entries']) || !Array.isArray(value['genera'])) throw new Error('Especie inválida');
  const genus = value['genera'].find(entry => record(entry) && named(entry['language']) && entry['language'].name === 'es' && typeof entry['genus'] === 'string');
  const descriptions = value['flavor_text_entries'].filter(entry => record(entry) && named(entry['language']) && named(entry['version']) && typeof entry['flavor_text'] === 'string');
  const language = descriptions.some(entry => entry.language.name === 'es') ? 'es' : 'en';
  return {
    category: genus ? genus.genus : 'Categoría sin traducción disponible',
    descriptions: descriptions.filter(entry => entry.language.name === language).map(entry => ({ text: entry.flavor_text.replace(/\s+/g, ' ').trim(), version: entry.version.name, language })),
    varieties: value['varieties'].filter(entry => record(entry) && named(entry['pokemon'])).map(entry => entry.pokemon.name),
  };
}

@Injectable({ providedIn: 'root' })
export class PokemonResearchService {
  private readonly cache = new Map<string, Observable<unknown>>();
  constructor(private readonly http: HttpClient) {}
  species(pokemon: Pokemon): Observable<SpeciesInfo> {
    const path = '/pokemon-species/' + encodeURIComponent(named(pokemon.species) ? pokemon.species.name : String(pokemon.id));
    return this.request(path).pipe(map(speciesInfo), catchError(error => { this.cache.delete(path); return throwError(() => error); }));
  }
  moves(names: string[]): Observable<MoveInfo[]> {
    return from(names.map((name, index) => ({ name, index }))).pipe(mergeMap(({ name, index }) => {
      const path = '/move/' + encodeURIComponent(name);
      return this.request(path).pipe(map(value => {
        if (!record(value) || !named(value['type']) || !named(value['damage_class']) || !Array.isArray(value['names'])) throw new Error('Movimiento inválido');
        for (const key of ['power', 'accuracy', 'pp']) if (value[key] !== null && (typeof value[key] !== 'number' || !Number.isFinite(value[key]) || value[key] < 0)) throw new Error('Movimiento inválido');
        const translated = value['names'].find(entry => record(entry) && named(entry['language']) && entry['language'].name === 'es' && typeof entry['name'] === 'string');
        const item: MoveInfo = { name, label: translated?.name ?? name.replaceAll('-', ' '), type: value['type'].name, category: value['damage_class'].name,
          power: value['power'] as number | null, accuracy: value['accuracy'] as number | null, pp: value['pp'] as number | null };
        return { item, index };
      }), catchError(error => { this.cache.delete(path); return throwError(() => error); }));
    }, 4), toArray(), map(items => items.sort((a, b) => a.index - b.index).map(entry => entry.item)));
  }
  private request(path: string): Observable<unknown> {
    const cached = this.cache.get(path); if (cached) return cached;
    const result = this.http.get<unknown>(environment.pokeApiBaseUrl.replace(/\/$/, '') + path).pipe(timeout(15000),
      catchError(error => { this.cache.delete(path); return throwError(() => error); }), shareReplay({ bufferSize: 1, refCount: true }));
    if (this.cache.size >= 200) this.cache.delete(this.cache.keys().next().value!);
    this.cache.set(path, result); return result;
  }
}
