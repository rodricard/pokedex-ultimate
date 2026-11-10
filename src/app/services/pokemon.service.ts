import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, TimeoutError, catchError, from, forkJoin, map, mergeMap, of, shareReplay, switchMap, throwError, timeout, toArray } from 'rxjs';
import { environment } from '../../environments/environment';
import { ApiResourceList, NamedApiResource, Pokemon, PokemonPage, PokemonSummary, toSummary } from '../models/pokemon.model';
import { PokemonType } from '../models/pokemon-type.model';
import { PokemonGeneration, PokemonSpecies } from '../models/pokemon-generation.model';

export class PokemonApiError extends Error {
  constructor(message: string, public readonly status = 0) {
    super(message);
    this.name = 'PokemonApiError';
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isResource(value: unknown): value is NamedApiResource {
  return isRecord(value) && typeof value['name'] === 'string' && value['name'].length > 0
    && typeof value['url'] === 'string';
}

function isList(value: unknown): value is ApiResourceList {
  return isRecord(value) && Number.isInteger(value['count']) && Number(value['count']) >= 0
    && Array.isArray(value['results']) && value['results'].every(isResource);
}

export function isPokemon(value: unknown): value is Pokemon {
  if (!isRecord(value) || !Number.isInteger(value['id']) || Number(value['id']) < 1
    || typeof value['name'] !== 'string' || !value['name']
    || typeof value['height'] !== 'number' || !Number.isFinite(value['height']) || value['height'] < 0
    || typeof value['weight'] !== 'number' || !Number.isFinite(value['weight']) || value['weight'] < 0
    || !isRecord(value['sprites'])) return false;
  const sprites = value['sprites'];
  if (sprites['front_default'] !== null && typeof sprites['front_default'] !== 'string') return false;
  // Algunas especies no tienen artwork. Un bloque presente debe ser legible.
  const other = sprites['other'];
  if (other !== undefined) {
    if (!isRecord(other)) return false;
    const artwork = other['official-artwork'];
    if (artwork !== undefined && (!isRecord(artwork)
      || (artwork['front_default'] !== null && typeof artwork['front_default'] !== 'string'))) return false;
  }
  return Array.isArray(value['types']) && value['types'].length > 0
    && value['types'].every((entry: unknown) => isRecord(entry) && isResource(entry['type']) && Number.isInteger(entry['slot']))
    && Array.isArray(value['abilities'])
    && value['abilities'].every((entry: unknown) => isRecord(entry) && isResource(entry['ability'])
      && typeof entry['is_hidden'] === 'boolean' && Number.isInteger(entry['slot']))
    && Array.isArray(value['stats']) && value['stats'].length === 6
    && value['stats'].every((entry: unknown) => isRecord(entry) && isResource(entry['stat'])
      && typeof entry['base_stat'] === 'number' && Number.isFinite(entry['base_stat']) && entry['base_stat'] >= 0);
}

function isType(value: unknown): value is PokemonType {
  return isRecord(value) && Number.isInteger(value['id']) && typeof value['name'] === 'string'
    && Array.isArray(value['pokemon'])
    && value['pokemon'].every((entry: unknown) => isRecord(entry) && isResource(entry['pokemon']) && Number.isInteger(entry['slot']));
}

function speciesId(resource: NamedApiResource): number {
  return Number(resource.url.match(/\/pokemon-species\/(\d+)\/?$/)?.[1]);
}

function isGeneration(value: unknown): value is PokemonGeneration {
  return isRecord(value) && Number.isInteger(value['id']) && typeof value['name'] === 'string'
    && Array.isArray(value['pokemon_species']) && value['pokemon_species'].every((item: unknown) =>
      isResource(item) && Number.isInteger(speciesId(item)) && speciesId(item) > 0);
}

function isSpecies(value: unknown): value is PokemonSpecies {
  return isRecord(value) && Array.isArray(value['varieties'])
    && value['varieties'].every((item: unknown) => isRecord(item) && typeof item['is_default'] === 'boolean' && isResource(item['pokemon']))
    && value['varieties'].some((item: { is_default: boolean }) => item.is_default);
}

@Injectable({ providedIn: 'root' })
export class PokemonService {
  private readonly baseUrl = environment.pokeApiBaseUrl.replace(/\/$/, '');
  private readonly pokemonCache = new Map<string, Observable<Pokemon>>();
  private readonly typeCache = new Map<string, Observable<PokemonType>>();
  private readonly generationCache = new Map<string, Observable<PokemonGeneration>>();
  private readonly speciesCache = new Map<string, Observable<PokemonSpecies>>();
  private readonly listCache = new Map<string, Observable<ApiResourceList>>();
  private readonly abilityCache = new Map<string, Observable<{ name: string; description: string; language: string }>>();

  // Inyección por constructor: requisito académico y facilidad para probar HTTP.
  constructor(private readonly http: HttpClient) {}

  getPokemon(identifier: string | number): Observable<Pokemon> {
    const raw = String(identifier).trim().toLowerCase();
    const key = /^\d+$/.test(raw) ? String(Number(raw)) : raw;
    if (!/^(?:[1-9]\d*|[a-z][a-z0-9-]*)$/.test(key)) {
      return throwError(() => new PokemonApiError('Ingresá un nombre completo o un número de Pokédex válido.', 404));
    }
    return this.cached(this.pokemonCache, key, () => this.request(`/pokemon/${encodeURIComponent(key)}`, isPokemon).pipe(
      map((pokemon) => {
        // El catálogo consulta nombres y el modal números: ambos reutilizan la misma respuesta.
        for (const alias of [String(pokemon.id), pokemon.name]) {
          if (!this.pokemonCache.has(alias) && this.pokemonCache.size >= 240) {
            const oldest = this.pokemonCache.keys().next().value;
            if (oldest !== undefined) this.pokemonCache.delete(oldest);
          }
          this.pokemonCache.set(alias, of(pokemon));
        }
        return pokemon;
      }),
    ), 240);
  }

  getPokemonPage(offset = 0, limit = 24): Observable<PokemonPage> {
    const safeOffset = Math.max(0, Math.floor(offset));
    const safeLimit = Math.min(24, Math.max(1, Math.floor(limit)));
    return this.list(`/pokemon?offset=${safeOffset}&limit=${safeLimit}`).pipe(
      switchMap((page) => this.getPokemonSummaries(page.results.map((entry) => entry.name)).pipe(
        map((items) => ({ items, total: page.count })),
      )),
    );
  }

  searchPokemon(query: string, limit = 24): Observable<PokemonPage> {
    const term = query.trim().toLowerCase();
    if (/^\d+$/.test(term)) {
      return this.getPokemon(term).pipe(map(pokemon => ({ items: [toSummary(pokemon)], total: 1 })));
    }
    if (!term) return of({ items: [], total: 0 });
    // Solo se descarga el índice de nombres. Los detalles se obtienen por tandas.
    return this.list('/pokemon?limit=1').pipe(
      switchMap(first => this.list(`/pokemon?limit=${first.count}`)),
      map(index => index.results.filter(item => item.name.includes(term))
        .sort((a, b) => Number(b.name === term) - Number(a.name === term))),
      switchMap(matches => this.getPokemonSummaries(matches.slice(0, Math.max(1, limit)).map(item => item.name))
        .pipe(map(items => ({ items, total: matches.length })))),
    );
  }

  getAbility(name: string): Observable<{ name: string; description: string; language: string }> {
    return this.cached(this.abilityCache, name, () => this.http.get<unknown>(`${this.baseUrl}/ability/${encodeURIComponent(name)}`).pipe(
      timeout(15000),
      map(value => {
        if (!isRecord(value) || !Array.isArray(value['names']) || !Array.isArray(value['flavor_text_entries'])) {
          throw new PokemonApiError('La habilidad recibida no tiene un formato válido.', 502);
        }
        const translated = value['names'].find((item: unknown) => isRecord(item) && isRecord(item['language']) && item['language']['name'] === 'es');
        const entries = [...value['flavor_text_entries']].reverse();
        const findLanguage = (language: string) => entries.find((item: unknown) => isRecord(item) && isRecord(item['language']) && item['language']['name'] === language && typeof item['flavor_text'] === 'string');
        const spanish = findLanguage('es');
        const entry = spanish ?? findLanguage('en');
        return {
          name: isRecord(translated) && typeof translated['name'] === 'string' ? translated['name'] : name.replaceAll('-', ' '),
          description: isRecord(entry) ? String(entry['flavor_text']).replace(/\s+/g, ' ').trim() : 'No hay descripción disponible en PokéAPI.',
          language: spanish ? 'es' : entry ? 'en' : '',
        };
      }),
    ), 120);
  }

  getPokemonSummaries(names: string[]): Observable<PokemonSummary[]> {
    // mergeMap limita la concurrencia; el índice restaura el orden de PokéAPI.
    return from(names.map((name, index) => ({ name, index }))).pipe(
      mergeMap(({ name, index }) => this.getPokemon(name).pipe(
        map((pokemon) => ({ index, summary: toSummary(pokemon) })),
      ), 6),
      toArray(),
      map((items) => items.sort((a, b) => a.index - b.index).map((entry) => entry.summary)),
    );
  }

  getTypes(): Observable<NamedApiResource[]> {
    return this.list('/type?limit=100').pipe(map((page) => page.results));
  }

  getGenerations(): Observable<NamedApiResource[]> {
    return this.list('/generation?limit=100').pipe(map(page => page.results));
  }

  getGenerationPokemon(name: string, query = '', limit = 24, type = ''): Observable<PokemonPage> {
    const generation = this.cached(this.generationCache, name,
      () => this.request(`/generation/${encodeURIComponent(name)}`, isGeneration), 30);
    const term = query.trim().toLowerCase();
    return forkJoin({ generation, type: type ? this.getType(type) : of(null) }).pipe(
      map(({ generation: data, type: selectedType }) => {
        // Los IDs nacionales de los Pokémon base cruzan ambos índices de PokéAPI.
        // Las formas alternativas tienen otros IDs y no sustituyen la variedad predeterminada.
        const typeIds = selectedType ? new Set(selectedType.pokemon.map(entry => Number(entry.pokemon.url.match(/\/pokemon\/(\d+)\/?$/)?.[1]))) : null;
        return [...data.pokemon_species]
        .filter(species => !typeIds || typeIds.has(speciesId(species)))
        .filter(species => /^\d+$/.test(term) ? speciesId(species) === Number(term) : species.name.includes(term))
        .sort((a, b) => speciesId(a) - speciesId(b));
      }),
      switchMap(matches => from(matches.slice(0, Math.max(1, limit)).map((species, index) => ({ species, index }))).pipe(
        // La especie declara su variedad predeterminada: no suponemos que sus nombres coincidan.
        mergeMap(({ species, index }) => this.cached(this.speciesCache, species.name,
          () => this.request(`/pokemon-species/${encodeURIComponent(species.name)}`, isSpecies), 240).pipe(
          switchMap(data => this.getPokemon(data.varieties.find(variety => variety.is_default)!.pokemon.name)),
          map(pokemon => ({ index, item: toSummary(pokemon) })),
        ), 6),
        toArray(),
        map(results => ({ items: results.sort((a, b) => a.index - b.index).map(result => result.item), total: matches.length })),
      )),
    );
  }

  getTypePokemon(name: string, query = '', limit = 24): Observable<PokemonPage> {
    const term = query.trim().toLowerCase();
    return this.getType(name).pipe(
      map(type => type.pokemon.map(entry => entry.pokemon).filter(item => /^\d+$/.test(term)
        ? Number(item.url.match(/\/pokemon\/(\d+)\/?$/)?.[1]) === Number(term) : item.name.includes(term))),
      switchMap(matches => this.getPokemonSummaries(matches.slice(0, limit).map(item => item.name))
        .pipe(map(items => ({ items, total: matches.length })))),
    );
  }

  getDefaultPokemon(species: string): Observable<Pokemon> {
    return this.cached(this.speciesCache, species,
      () => this.request(`/pokemon-species/${encodeURIComponent(species)}`, isSpecies), 240).pipe(
      switchMap(data => this.getPokemon(data.varieties.find(variety => variety.is_default)!.pokemon.name)),
    );
  }

  getType(name: string): Observable<PokemonType> {
    const key = name.trim().toLowerCase();
    return this.cached(this.typeCache, key, () => this.request(`/type/${encodeURIComponent(key)}`, isType), 100);
  }

  private list(path: string): Observable<ApiResourceList> {
    return this.cached(this.listCache, path, () => this.request(path, isList), 40);
  }

  private cached<T>(cache: Map<string, Observable<T>>, key: string, fetch: () => Observable<T>, limit: number): Observable<T> {
    const existing = cache.get(key);
    if (existing) return existing;
    const result = fetch().pipe(
      catchError((error: unknown) => {
        cache.delete(key); // Los errores no impiden que Reintentar consulte otra vez.
        return throwError(() => error);
      }),
      shareReplay({ bufferSize: 1, refCount: true }),
    );
    if (cache.size >= limit) {
      const oldest = cache.keys().next().value;
      if (oldest !== undefined) cache.delete(oldest);
    }
    cache.set(key, result);
    return result;
  }

  private request<T>(path: string, validate: (value: unknown) => value is T): Observable<T> {
    return this.http.get<unknown>(`${this.baseUrl}${path}`).pipe(
      timeout(15000),
      map((response) => {
        if (!validate(response)) throw new PokemonApiError('PokéAPI devolvió datos inesperados. Intentá nuevamente.', 502);
        return response;
      }),
      catchError((error: unknown) => {
        if (error instanceof PokemonApiError) return throwError(() => error);
        if (error instanceof TimeoutError) {
          return throwError(() => new PokemonApiError('La conexión tardó demasiado. Revisá tu conexión y reintentá.'));
        }
        if (error instanceof HttpErrorResponse) {
          const message = error.status === 404 ? 'No encontramos ese Pokémon o tipo.'
            : error.status === 0 ? 'No pudimos conectar con PokéAPI. Revisá tu conexión a Internet.'
              : 'PokéAPI no pudo completar la consulta. Intentá nuevamente.';
          return throwError(() => new PokemonApiError(message, error.status));
        }
        return throwError(() => new PokemonApiError('No se pudo cargar la información. Intentá nuevamente.'));
      }),
    );
  }
}
