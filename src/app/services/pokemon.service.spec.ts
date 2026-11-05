import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { environment } from '../../environments/environment';
import { Pokemon, PokemonPage, PokemonSummary } from '../models/pokemon.model';
import { PokemonApiError, PokemonService } from './pokemon.service';

// Datos controlados de prueba; la aplicación siempre consulta PokéAPI.
function pokemon(id = 1, name = 'bulbasaur'): Pokemon {
  return {
    id, name, height: 7, weight: 69,
    sprites: { front_default: 'https://example.test/sprite.png', other: { 'official-artwork': { front_default: 'https://example.test/artwork.png' } } },
    types: [{ slot: 1, type: { name: 'grass', url: '' } }],
    abilities: [{ slot: 1, is_hidden: false, ability: { name: 'overgrow', url: '' } }],
    stats: ['hp', 'attack', 'defense', 'special-attack', 'special-defense', 'speed'].map((name) => ({ base_stat: 45, effort: 0, stat: { name, url: '' } })),
  };
}

describe('PokemonService', () => {
  let service: PokemonService;
  let http: HttpTestingController;
  const base = environment.pokeApiBaseUrl;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(PokemonService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('comparte una petición simultánea y reutiliza los datos por nombre y número', () => {
    const received: Pokemon[] = [];
    service.getPokemon('bulbasaur').subscribe((value) => received.push(value));
    service.getPokemon('bulbasaur').subscribe((value) => received.push(value));
    http.expectOne(`${base}/pokemon/bulbasaur`).flush(pokemon());
    service.getPokemon(1).subscribe((value) => received.push(value));
    http.expectNone(`${base}/pokemon/1`);
    expect(received).toHaveLength(3);
  });

  it('consulta un número no cargado y normaliza ceros iniciales', () => {
    service.getPokemon('0025').subscribe();
    http.expectOne(`${base}/pokemon/25`).flush(pokemon(25, 'pikachu'));
  });

  it('permite reintentar después de un error y conserva el estado 404', () => {
    let failure: PokemonApiError | undefined;
    service.getPokemon('missing').subscribe({ error: (error: PokemonApiError) => failure = error });
    http.expectOne(`${base}/pokemon/missing`).flush({}, { status: 404, statusText: 'Not Found' });
    expect(failure?.status).toBe(404);
    service.getPokemon('missing').subscribe();
    http.expectOne(`${base}/pokemon/missing`).flush(pokemon(25, 'missing'));
  });

  it('rechaza respuestas incompletas y comunica fallos de red', () => {
    const errors: PokemonApiError[] = [];
    service.getPokemon(1).subscribe({ error: (error: PokemonApiError) => errors.push(error) });
    http.expectOne(`${base}/pokemon/1`).flush({ id: 1 });
    service.getPokemon(2).subscribe({ error: (error: PokemonApiError) => errors.push(error) });
    http.expectOne(`${base}/pokemon/2`).error(new ProgressEvent('error'));
    expect(errors[0].status).toBe(502);
    expect(errors[1].message).toContain('conexión');
  });

  it('limita a seis solicitudes de detalles y mantiene el orden original', () => {
    let result: PokemonSummary[] = [];
    service.getPokemonSummaries(Array.from({ length: 8 }, (_, index) => `test-${index}`))
      .subscribe((value) => result = value);
    const firstBatch = http.match((request) => request.url.includes('/pokemon/'));
    expect(firstBatch).toHaveLength(6);
    for (let index = 5; index >= 0; index--) firstBatch[index].flush(pokemon(index + 1, `test-${index}`));
    http.expectOne(`${base}/pokemon/test-7`).flush(pokemon(8, 'test-7'));
    http.expectOne(`${base}/pokemon/test-6`).flush(pokemon(7, 'test-6'));
    expect(result.map((item) => item.id)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
  });

  it('pagina desde el environment y usa imágenes oficiales y total real', () => {
    let result: PokemonPage | undefined;
    service.getPokemonPage(24, 100).subscribe((value) => result = value);
    http.expectOne(`${base}/pokemon?offset=24&limit=24`).flush({ count: 1350, next: null, previous: null, results: [{ name: 'pikachu', url: '' }] });
    http.expectOne(`${base}/pokemon/pikachu`).flush(pokemon(25, 'pikachu'));
    expect(result?.total).toBe(1350);
    expect(result?.items[0].image).toBe('https://example.test/artwork.png');
  });

  it('obtiene tipos y sus integrantes de la API sin lista manual', () => {
    let names: string[] = [];
    service.getTypes().subscribe((types) => names = types.map((type) => type.name));
    http.expectOne(`${base}/type?limit=100`).flush({ count: 1, next: null, previous: null, results: [{ name: 'stellar', url: '' }] });
    service.getType('stellar').subscribe((type) => expect(type.pokemon).toEqual([]));
    http.expectOne(`${base}/type/stellar`).flush({ id: 19, name: 'stellar', pokemon: [] });
    expect(names).toEqual(['stellar']);
  });

  it('cancela una petición cuando ya no tiene suscriptores', () => {
    const subscription = service.getPokemon('eevee').subscribe();
    const pending = http.expectOne(`${base}/pokemon/eevee`);
    subscription.unsubscribe();
    expect(pending.cancelled).toBe(true);
  });
});
