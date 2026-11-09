import { DestroyRef, inject } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { of, Subject, throwError } from 'rxjs';
import { environment } from '../../environments/environment';
import { Pokemon, PokemonPage } from '../models/pokemon.model';
import { PokemonService } from './pokemon.service';
import { TeamService } from './team.service';
import { PokemonActionsService } from '../shared/pokemon-actions.service';
import { Tab1Page } from '../tab1/tab1.page';

const base = environment.pokeApiBaseUrl;
const resource = (id: number, name: string) => ({ name, url: base + '/pokemon-species/' + id + '/' });
const pokemon = (id: number, name: string): Pokemon => ({
  id, name, height: 7, weight: 69, sprites: { front_default: null }, abilities: [],
  types: [{ slot: 1, type: { name: 'grass', url: '' } }],
  stats: ['hp', 'attack', 'defense', 'special-attack', 'special-defense', 'speed'].map(name => ({ base_stat: 45, effort: 0, stat: { name, url: '' } })),
});

describe('Filtro de generaciones: servicio', () => {
  let api: PokemonService;
  let http: HttpTestingController;
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    api = TestBed.inject(PokemonService); http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());

  it('cruza generación y tipo antes de cargar detalles, excluyendo formas alternativas', () => {
    api.getGenerationPokemon('generation-i', '', 24, 'water').subscribe(page => {
      expect(page.total).toBe(1); expect(page.items[0].id).toBe(7);
    });
    http.expectOne(base + '/generation/generation-i').flush({ id: 1, name: 'generation-i', pokemon_species: [resource(1, 'bulbasaur'), resource(7, 'squirtle')] });
    http.expectOne(base + '/type/water').flush({ id: 11, name: 'water', pokemon: [
      { slot: 1, pokemon: { name: 'squirtle', url: base + '/pokemon/7/' } },
      { slot: 1, pokemon: { name: 'other-form', url: base + '/pokemon/10001/' } },
    ] });
    http.expectOne(base + '/pokemon-species/squirtle').flush({ varieties: [{ is_default: true, pokemon: { name: 'squirtle', url: '' } }] });
    http.expectOne(base + '/pokemon/squirtle').flush(pokemon(7, 'squirtle'));
    http.expectNone(base + '/pokemon-species/bulbasaur');
    http.expectNone(base + '/pokemon/other-form');
  });

  it('obtiene la lista desde la API y permite reintentar si falla', () => {
    api.getGenerations().subscribe({ error: error => expect(error.status).toBe(503) });
    http.expectOne(base + '/generation?limit=100').flush({}, { status: 503, statusText: 'Unavailable' });
    api.getGenerations().subscribe(items => expect(items[0].name).toBe('generation-iii'));
    http.expectOne(base + '/generation?limit=100').flush({ count: 1, results: [{ name: 'generation-iii', url: '' }] });
  });

  it('ordena por número nacional, carga solo el límite y resuelve la variedad predeterminada', () => {
    let result: PokemonPage | undefined;
    api.getGenerationPokemon('generation-iii', '', 1).subscribe(page => result = page);
    http.expectOne(base + '/generation/generation-iii').flush({ id: 3, name: 'generation-iii', pokemon_species: [resource(386, 'deoxys'), resource(252, 'treecko')] });
    http.expectOne(base + '/pokemon-species/treecko').flush({ varieties: [{ is_default: true, pokemon: { name: 'treecko', url: '' } }] });
    http.expectOne(base + '/pokemon/treecko').flush(pokemon(252, 'treecko'));
    expect(result?.items.map(item => item.id)).toEqual([252]);
    expect(result?.total).toBe(2);
    http.expectNone(base + '/pokemon-species/deoxys');

    api.getGenerationPokemon('generation-iii', '', 24).subscribe(page => result = page);
    http.expectOne(base + '/pokemon-species/deoxys').flush({ varieties: [
      { is_default: false, pokemon: { name: 'deoxys-attack', url: '' } },
      { is_default: true, pokemon: { name: 'deoxys-normal', url: '' } },
    ] });
    http.expectOne(base + '/pokemon/deoxys-normal').flush(pokemon(386, 'deoxys-normal'));
    expect(result?.items.map(item => item.name)).toEqual(['treecko', 'deoxys-normal']);
    http.expectNone(base + '/pokemon/deoxys');
  });

  it('combina número y fragmento de nombre con la generación sin consultar especies ajenas', () => {
    api.getGenerationPokemon('generation-i', '0025').subscribe(page => expect(page.items[0].id).toBe(25));
    http.expectOne(base + '/generation/generation-i').flush({ id: 1, name: 'generation-i', pokemon_species: [resource(1, 'bulbasaur'), resource(25, 'pikachu')] });
    http.expectOne(base + '/pokemon-species/pikachu').flush({ varieties: [{ is_default: true, pokemon: { name: 'pikachu', url: '' } }] });
    http.expectOne(base + '/pokemon/pikachu').flush(pokemon(25, 'pikachu'));
    api.getGenerationPokemon('generation-i', 'pika').subscribe(page => expect(page.total).toBe(1));
    api.getGenerationPokemon('generation-i', '152').subscribe(page => expect(page).toEqual({ items: [], total: 0 }));
    http.expectNone(base + '/pokemon-species/bulbasaur');
    http.expectNone(base + '/pokemon/152');
  });

  it('rechaza respuestas de generaciones y especies inválidas con errores recuperables', () => {
    api.getGenerationPokemon('generation-i').subscribe({ error: error => expect(error.status).toBe(502) });
    http.expectOne(base + '/generation/generation-i').flush({ id: 1, name: 'generation-i', pokemon_species: [{ name: 'bad', url: 'invalid' }] });
    api.getGenerationPokemon('generation-i').subscribe({ error: error => expect(error.status).toBe(502) });
    http.expectOne(base + '/generation/generation-i').flush({ id: 1, name: 'generation-i', pokemon_species: [resource(1, 'bulbasaur')] });
    http.expectOne(base + '/pokemon-species/bulbasaur').flush({ varieties: [] });
  });

  it('limita a seis cadenas simultáneas de especie y detalle', () => {
    api.getGenerationPokemon('generation-i').subscribe(page => expect(page.items).toHaveLength(8));
    http.expectOne(base + '/generation/generation-i').flush({ id: 1, name: 'generation-i', pokemon_species: Array.from({ length: 8 }, (_, i) => resource(i + 1, 'pokemon-' + (i + 1))) });
    const first = http.match(req => req.url.includes('/pokemon-species/'));
    expect(first).toHaveLength(6);
    for (let i = 0; i < 6; i++) {
      first[i].flush({ varieties: [{ is_default: true, pokemon: { name: 'pokemon-' + (i + 1), url: '' } }] });
      http.expectOne(base + '/pokemon/pokemon-' + (i + 1)).flush(pokemon(i + 1, 'pokemon-' + (i + 1)));
    }
    for (let id = 7; id <= 8; id++) {
      http.expectOne(base + '/pokemon-species/pokemon-' + id).flush({ varieties: [{ is_default: true, pokemon: { name: 'pokemon-' + id, url: '' } }] });
      http.expectOne(base + '/pokemon/pokemon-' + id).flush(pokemon(id, 'pokemon-' + id));
    }
  });
});

describe('Filtro de generaciones: página', () => {
  let page: Tab1Page;
  let api: { getTypes: ReturnType<typeof vi.fn>; getTypePokemon: ReturnType<typeof vi.fn>; getGenerations: ReturnType<typeof vi.fn>; getGenerationPokemon: ReturnType<typeof vi.fn>; getPokemonPage: ReturnType<typeof vi.fn>; searchPokemon: ReturnType<typeof vi.fn> };
  beforeEach(() => {
    vi.useFakeTimers(); localStorage.clear();
    api = {
      getTypes: vi.fn(() => of([{ name: 'water', url: '' }])),
      getTypePokemon: vi.fn(() => of({ items: [], total: 0 })),
      getGenerations: vi.fn(() => of([{ name: 'generation-i', url: '' }, { name: 'generation-ii', url: '' }])),
      getGenerationPokemon: vi.fn(() => of({ items: [], total: 0 })),
      getPokemonPage: vi.fn(() => of({ items: [{ id: 1, name: 'bulbasaur', image: 'assets/pokemon-placeholder.svg', types: ['grass'] }], total: 1 })),
      searchPokemon: vi.fn(() => of({ items: [], total: 0 })),
    };
    page = TestBed.runInInjectionContext(() => new Tab1Page(api as unknown as PokemonService, new TeamService(), inject(DestroyRef), {} as PokemonActionsService));
    page.ngOnInit();
  });
  afterEach(() => { TestBed.resetTestingModule(); vi.useRealTimers(); localStorage.clear(); });

  it('combina tipo, generación y texto, y restablece el límite al cambiar filtros', () => {
    page.setType('water'); vi.advanceTimersByTime(0);
    expect(api.getTypePokemon).toHaveBeenLastCalledWith('water', '', 24);
    page.query.set('to'); page.setGeneration('generation-ii'); vi.advanceTimersByTime(400);
    expect(api.getGenerationPokemon).toHaveBeenLastCalledWith('generation-ii', 'to', 24, 'water');
    page.moreSearch(); vi.advanceTimersByTime(400);
    expect(api.getGenerationPokemon).toHaveBeenLastCalledWith('generation-ii', 'to', 48, 'water');
    page.setGeneration('generation-i'); vi.advanceTimersByTime(400);
    expect(api.getGenerationPokemon).toHaveBeenLastCalledWith('generation-i', 'to', 24, 'water');
    page.clearFilters();
    expect(page.selectedType()).toBe(''); expect(page.filtered()).toBe(false);
  });

  it('cancela una generación anterior y restaura el catálogo al limpiar', () => {
    const pending = new Subject<PokemonPage>();
    api.getGenerationPokemon.mockReturnValueOnce(pending);
    page.setGeneration('generation-i'); vi.advanceTimersByTime(0);
    expect(pending.observed).toBe(true);
    page.setGeneration('generation-ii');
    expect(pending.observed).toBe(false);
    vi.advanceTimersByTime(0);
    expect(api.getGenerationPokemon).toHaveBeenLastCalledWith('generation-ii', '', 24);
    page.clearFilters();
    expect(page.generation()).toBe('');
    expect(page.query()).toBe('');
    expect(page.visiblePokemon()).toEqual(page.pokemon());
  });

  it('conserva el texto al cambiar generación y amplía sin perder el filtro', () => {
    page.query.set('pika'); page.setGeneration('generation-i'); vi.advanceTimersByTime(400);
    expect(api.getGenerationPokemon).toHaveBeenLastCalledWith('generation-i', 'pika', 24);
    page.moreSearch(); vi.advanceTimersByTime(400);
    expect(api.getGenerationPokemon).toHaveBeenLastCalledWith('generation-i', 'pika', 48);
    page.setGeneration('generation-ii'); vi.advanceTimersByTime(400);
    expect(api.getGenerationPokemon).toHaveBeenLastCalledWith('generation-ii', 'pika', 24);
  });

  it('mantiene utilizable el catálogo si falla la lista y permite reintentar', () => {
    api.getGenerations.mockReturnValueOnce(throwError(() => new Error('offline')));
    page.loadGenerations();
    expect(page.generationsError()).toContain('catálogo');
    expect(page.visiblePokemon()).toHaveLength(1);
    page.loadGenerations();
    expect(page.generationsError()).toBe('');
    expect(page.generations()).toHaveLength(2);
  });
});
