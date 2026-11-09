import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, forkJoin, map, shareReplay, switchMap, throwError, timeout } from 'rxjs';
import { environment } from '../../environments/environment';
import { Pokemon } from '../models/pokemon.model';

export interface DefenseEntry { type: string; multiplier: number }
export interface EvolutionStage { name: string; parent: string; methods: string[] }
type RecordValue = Record<string, unknown>;
const record = (v: unknown): v is RecordValue => typeof v === 'object' && v !== null;
const resource = (v: unknown): v is { name: string } => record(v) && typeof v['name'] === 'string' && /^[a-z0-9-]+$/.test(v['name']);
const readable = (value: string): string => value.replaceAll('-', ' ');
const labels: Record<string, string> = {
  item: 'Objeto', held_item: 'Objeto equipado', min_level: 'Nivel mínimo', min_happiness: 'Amistad mínima',
  min_beauty: 'Belleza mínima', min_affection: 'Afecto mínimo', known_move: 'Movimiento conocido',
  known_move_type: 'Tipo de movimiento conocido', location: 'Lugar', party_species: 'Especie en el equipo',
  party_type: 'Tipo en el equipo', trade_species: 'Intercambiar por', time_of_day: 'Momento',
  needs_overworld_rain: 'Lluvia en el mundo', turn_upside_down: 'Consola invertida',
  version_group: 'Versión', region: 'Región', min_damage_taken: 'Daño mínimo recibido',
  min_steps: 'Pasos mínimos', min_move_count: 'Usos mínimos del movimiento',
};
const triggers: Record<string, string> = { 'level-up': 'Subir de nivel', trade: 'Intercambio', 'use-item': 'Usar objeto', shed: 'Evolución especial', other: 'Método especial' };

export function evolutionMethod(detail: RecordValue): string {
  const parts: string[] = [];
  for (const [key, value] of Object.entries(detail)) {
    if (value === null || value === undefined || value === false || value === '' || key === 'is_default') continue;
    if (key === 'trigger' && resource(value)) parts.unshift(triggers[value.name] ?? readable(value.name));
    else if (key === 'gender') parts.push(value === 1 ? 'Hembra' : value === 2 ? 'Macho' : `Género: ${value}`);
    else if (key === 'relative_physical_stats') parts.push(value === 0 ? 'Ataque = defensa' : value === 1 ? 'Ataque > defensa' : 'Ataque < defensa');
    else if (resource(value)) parts.push(`${labels[key] ?? readable(key.replaceAll('_', '-'))}: ${readable(value.name)}`);
    else if (typeof value === 'boolean') parts.push(labels[key] ?? readable(key.replaceAll('_', '-')));
    else if (typeof value === 'number' || typeof value === 'string') {
      const translated = value === 'day' ? 'día' : value === 'night' ? 'noche' : value === 'dusk' ? 'atardecer' : value;
      parts.push(`${labels[key] ?? readable(key.replaceAll('_', '-'))}: ${translated}`);
    }
  }
  return parts.join(' · ') || 'Condiciones no especificadas en PokéAPI';
}

export function evolutionStages(value: unknown): EvolutionStage[] {
  if (!record(value)) throw new Error('Cadena inválida');
  const stages: EvolutionStage[] = [];
  const visit = (node: unknown, parent: string, depth: number): void => {
    if (depth > 12 || stages.length >= 100 || !record(node) || !resource(node['species'])
      || !Array.isArray(node['evolves_to']) || !Array.isArray(node['evolution_details'])
      || !node['evolution_details'].every(record)) throw new Error('Cadena inválida');
    const name = node['species'].name;
    stages.push({ name, parent, methods: [...new Set(node['evolution_details'].map(evolutionMethod))] });
    for (const child of node['evolves_to']) visit(child, name, depth + 1);
  };
  visit(value['chain'], '', 0);
  return stages;
}

export function defenseMultipliers(relations: unknown[]): DefenseEntry[] {
  const result = new Map<string, number>();
  for (const relation of relations) {
    if (!record(relation)) throw new Error('Relaciones de tipos inválidas');
    for (const [key, factor] of [['double_damage_from', 2], ['half_damage_from', 0.5], ['no_damage_from', 0]] as const) {
      const entries = relation[key];
      if (!Array.isArray(entries) || !entries.every(resource)) throw new Error('Relaciones de tipos inválidas');
      for (const entry of entries) result.set(entry.name, (result.get(entry.name) ?? 1) * factor);
    }
  }
  return [...result].map(([type, multiplier]) => ({ type, multiplier })).filter(entry => entry.multiplier !== 1)
    .sort((a, b) => b.multiplier - a.multiplier || a.type.localeCompare(b.type));
}

@Injectable({ providedIn: 'root' })
export class PokemonInsightsService {
  private readonly cache = new Map<string, Observable<unknown>>();
  private readonly baseUrl = environment.pokeApiBaseUrl.replace(/\/$/, '');
  constructor(private readonly http: HttpClient) {}

  getDefense(pokemon: Pokemon): Observable<DefenseEntry[]> {
    return this.getDefenseForTypes(pokemon.types.map(entry => entry.type.name));
  }

  getDefenseForTypes(names: readonly string[]): Observable<DefenseEntry[]> {
    return forkJoin(names.map(name => this.request(`/type/${encodeURIComponent(name)}`))).pipe(
      map(types => defenseMultipliers(types.map(type => record(type) ? type['damage_relations'] : null))),
      catchError((error: unknown) => {
        for (const name of names) this.cache.delete(`/type/${encodeURIComponent(name)}`);
        return throwError(() => error);
      }),
    );
  }

  getEvolution(pokemon: Pokemon): Observable<EvolutionStage[]> {
    const species = resource(pokemon.species) ? pokemon.species.name : String(pokemon.id);
    let chainPath = '';
    return this.request(`/pokemon-species/${encodeURIComponent(species)}`).pipe(
      switchMap(data => {
        const chain = record(data) ? data['evolution_chain'] : null;
        const id = record(chain) && typeof chain['url'] === 'string' ? chain['url'].match(/\/evolution-chain\/(\d+)\/?$/)?.[1] : null;
        if (!id) throw new Error('No hay una cadena de evolución disponible.');
        // Construir la URL con la base conocida; nunca consultar una URL externa recibida.
        chainPath = `/evolution-chain/${id}`;
        return this.request(chainPath);
      }),
      map(evolutionStages),
      catchError((error: unknown) => {
        this.cache.delete(`/pokemon-species/${encodeURIComponent(species)}`);
        this.cache.delete(chainPath);
        return throwError(() => error);
      }),
    );
  }

  private request(path: string): Observable<unknown> {
    const existing = this.cache.get(path);
    if (existing) return existing;
    const result = this.http.get<unknown>(`${this.baseUrl}${path}`).pipe(timeout(15000),
      catchError((error: unknown) => { this.cache.delete(path); return throwError(() => error); }),
      shareReplay({ bufferSize: 1, refCount: true }));
    if (this.cache.size >= 120) this.cache.delete(this.cache.keys().next().value!);
    this.cache.set(path, result);
    return result;
  }
}
