import { DestroyRef, inject } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PokemonResearchService, learnset, speciesInfo } from './pokemon-research.service';
import { VisitedPokemonService, VISITED_KEY } from './visited-pokemon.service';
import { CatalogPreferencesService, CATALOG_KEY } from './catalog-preferences.service';
import { AppearanceService, THEME_KEY } from './appearance.service';
import { Pokemon, toSummary } from '../models/pokemon.model';
import { environment } from '../../environments/environment';
import { Tab1Page } from '../tab1/tab1.page';
import { TeamService } from './team.service';
import { PokemonService } from './pokemon.service';
import { PokemonActionsService } from '../shared/pokemon-actions.service';
import { of } from 'rxjs';
const pokemon = (id = 1): Pokemon => ({ id, name: `pokemon-${id}`, height: 7, weight: 69, sprites: { front_default: null }, abilities: [],
  types: [{ slot: 1, type: { name: 'grass', url: '' } }], stats: ['hp', 'attack', 'defense', 'special-attack', 'special-defense', 'speed'].map(name => ({ stat: { name, url: '' }, base_stat: 45, effort: 0 })) });

describe('Información de especies y movimientos', () => {
  it('prioriza descripciones españolas y conserva el juego de cada texto', () => {
    const data = speciesInfo({ genera: [{ genus: 'Semilla', language: { name: 'es' } }], varieties: [{ pokemon: { name: 'bulbasaur' } }], flavor_text_entries: [
      { language: { name: 'en' }, version: { name: 'red' }, flavor_text: 'English' },
      { language: { name: 'es' }, version: { name: 'x' }, flavor_text: 'Una\nsemilla.' },
    ] });
    expect(data).toEqual({ category: 'Semilla', varieties: ['bulbasaur'], descriptions: [{ language: 'es', version: 'x', text: 'Una semilla.' }] });
  });
  it('identifica el texto inglés cuando falta español y rechaza estructuras inválidas', () => {
    expect(speciesInfo({ genera: [], varieties: [], flavor_text_entries: [{ language: { name: 'en' }, version: { name: 'red' }, flavor_text: 'English' }] }).descriptions[0].language).toBe('en');
    expect(() => speciesInfo({})).toThrow();
  });
  it('separa métodos y niveles por juego sin mezclar versiones', () => {
    const data = pokemon(); data.moves = [{ move: { name: 'tackle', url: '' }, version_group_details: [
      { level_learned_at: 1, version_group: { name: 'red-blue', url: '/version-group/1/' }, move_learn_method: { name: 'level-up', url: '' } },
      { level_learned_at: 5, version_group: { name: 'scarlet-violet', url: '/version-group/25/' }, move_learn_method: { name: 'level-up', url: '' } },
    ] }];
    expect(learnset(data).map(entry => [entry.version, entry.level])).toEqual([['red-blue', 1], ['scarlet-violet', 5]]);
    expect(learnset(pokemon())).toEqual([]);
  });
  it('conserva valores no aplicables y vuelve a consultar movimientos corruptos', () => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    const api = TestBed.inject(PokemonResearchService); const http = TestBed.inject(HttpTestingController);
    api.moves(['growl']).subscribe({ error: error => expect(error).toBeInstanceOf(Error) });
    http.expectOne(environment.pokeApiBaseUrl + '/move/growl').flush({});
    api.moves(['growl']).subscribe(moves => expect(moves[0]).toMatchObject({ label: 'Gruñido', power: null, accuracy: 100, pp: 40 }));
    http.expectOne(environment.pokeApiBaseUrl + '/move/growl').flush({ type: { name: 'normal' }, damage_class: { name: 'status' }, names: [{ name: 'Gruñido', language: { name: 'es' } }], power: null, accuracy: 100, pp: 40 });
    http.verify();
  });
});

describe('Copias básicas y preferencias', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => { vi.restoreAllMocks(); localStorage.clear(); document.documentElement.classList.remove('app-dark', 'ion-palette-dark'); });
  it('guarda las últimas 30 fichas sin duplicados ni datos voluminosos de movimientos', () => {
    const visited = new VisitedPokemonService();
    for (let id = 1; id <= 31; id++) visited.save({ ...pokemon(id), moves: [] });
    expect(visited.entries()).toHaveLength(30); expect(visited.find(1)).toBeUndefined();
    visited.save(pokemon(2)); expect(visited.entries()).toHaveLength(30); expect(visited.entries()[0].pokemon.id).toBe(2);
    const restored = new VisitedPokemonService(); expect(restored.find(2)?.pokemon.moves).toBeUndefined();
    expect(Number.isFinite(Date.parse(restored.find(2)!.savedAt))).toBe(true);
  });
  it('no pierde copias anteriores al fallar la escritura', () => {
    const visited = new VisitedPokemonService(); visited.save(pokemon());
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('Quota'); });
    visited.save(pokemon(2)); expect(visited.entries()).toHaveLength(1); expect(visited.error()).not.toBe('');
  });
  it('preserva una colección corrupta sin sobrescribirla', () => {
    localStorage.setItem(VISITED_KEY, '{broken'); const visited = new VisitedPokemonService(); visited.save(pokemon());
    expect(localStorage.getItem(VISITED_KEY)).toBe('{broken'); expect(visited.error()).not.toBe('');
  });
  it('quita y borra copias sin tocar otros datos, y permite recuperar almacenamiento corrupto', () => {
    localStorage.setItem('pokedex-ultimate.team.v1', 'equipo existente');
    const visited = new VisitedPokemonService(); visited.save(pokemon(1)); visited.save(pokemon(2));
    expect(visited.remove(1)).toBe(true);
    expect(new VisitedPokemonService().entries().map(entry => entry.pokemon.id)).toEqual([2]);
    expect(visited.clear()).toBe(true);
    expect(localStorage.getItem('pokedex-ultimate.team.v1')).toBe('equipo existente');
    localStorage.setItem(VISITED_KEY, '{broken');
    const broken = new VisitedPokemonService(); expect(broken.clear()).toBe(true);
    broken.save(pokemon()); expect(broken.entries()).toHaveLength(1);
  });
  it('conserva las copias cuando falla su eliminación', () => {
    const visited = new VisitedPokemonService(); visited.save(pokemon());
    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => { throw new Error('blocked'); });
    expect(visited.clear()).toBe(false); expect(visited.entries()).toHaveLength(1);
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('blocked'); });
    expect(visited.remove(1)).toBe(false); expect(visited.entries()).toHaveLength(1);
  });
  it('restaura filtros válidos y descarta preferencias inválidas', () => {
    const prefs = new CatalogPreferencesService();
    prefs.save({ query: 'char', generation: 'generation-i', type: 'fire', order: 'name-desc' });
    expect(new CatalogPreferencesService().read().order).toBe('name-desc');
    localStorage.setItem(CATALOG_KEY, '{"query":{},"order":"bad"}'); expect(prefs.read().order).toBe('api');
  });
  it('ordena únicamente los cargados sin mutar el catálogo original', () => {
    const page = TestBed.runInInjectionContext(() => new Tab1Page({} as PokemonService, new TeamService(), inject(DestroyRef), {} as PokemonActionsService));
    page.pokemon.set([toSummary(pokemon(2)), toSummary(pokemon(1))]);
    page.setOrder('number-asc'); expect(page.visiblePokemon().map(item => item.id)).toEqual([1, 2]);
    expect(page.pokemon().map(item => item.id)).toEqual([2, 1]);
    page.setOrder('number-desc'); expect(page.visiblePokemon().map(item => item.id)).toEqual([2, 1]);
  });
  it('reactiva la búsqueda guardada al iniciar la página', () => {
    new CatalogPreferencesService().save({ query: '', generation: 'generation-ii', type: 'water', order: 'number-desc' });
    vi.useFakeTimers();
    try {
      const getGenerationPokemon = vi.fn(() => of({ items: [], total: 0 }));
      const api = { getGenerationPokemon, getPokemonPage: () => of({ items: [], total: 0 }), getGenerations: () => of([]), getTypes: () => of([]) };
      const page = TestBed.runInInjectionContext(() => new Tab1Page(api as unknown as PokemonService, new TeamService(), inject(DestroyRef), {} as PokemonActionsService));
      page.ngOnInit(); vi.advanceTimersByTime(0);
      expect(getGenerationPokemon).toHaveBeenCalledWith('generation-ii', '', 24, 'water'); expect(page.order()).toBe('number-desc');
    } finally { vi.useRealTimers(); }
  });
  it('respeta el modo oscuro explícito, lo persiste y permite volver a claro', () => {
    const appearance = TestBed.inject(AppearanceService);
    appearance.setMode('dark'); expect(document.documentElement.classList.contains('app-dark')).toBe(true);
    expect(localStorage.getItem(THEME_KEY)).toBe('dark');
    appearance.setMode('light'); expect(document.documentElement.classList.contains('app-dark')).toBe(false);
    appearance.setMode('invalid'); expect(appearance.mode()).toBe('light');
  });
});
