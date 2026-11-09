import { DestroyRef, inject } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { SearchbarCustomEvent } from '@ionic/angular';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Observable, Subject, of, throwError, map } from 'rxjs';
import { Pokemon, PokemonPage, PokemonSummary, toSummary } from '../models/pokemon.model';
import { PokemonApiError, PokemonService } from '../services/pokemon.service';
import { TeamService } from '../services/team.service';
import { PokemonActionsService } from '../shared/pokemon-actions.service';
import { Tab1Page } from './tab1.page';

function summary(id: number): PokemonSummary {
  return { id, name: 'pokemon-' + id, image: 'assets/pokemon-placeholder.svg', types: ['normal'] };
}

function pokemon(id: number, name: string): Pokemon {
  return {
    id, name, height: 20, weight: 1220, sprites: { front_default: null },
    types: [{ slot: 1, type: { name: 'psychic', url: '' } }],
    abilities: [{ slot: 1, is_hidden: false, ability: { name: 'pressure', url: '' } }],
    stats: ['hp', 'attack', 'defense', 'special-attack', 'special-defense', 'speed'].map(name => ({
      base_stat: 100, effort: 0, stat: { name, url: '' },
    })),
  };
}

describe('Tab1Page: catálogo y búsqueda', () => {
  let page: Tab1Page;
  let getPokemon: ReturnType<typeof vi.fn<(query: string | number) => Observable<Pokemon>>>;
  let getPokemonPage: ReturnType<typeof vi.fn<(offset?: number, limit?: number) => Observable<PokemonPage>>>;

  function search(value: string): void {
    page.search({ detail: { value } } as SearchbarCustomEvent);
  }

  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
    TestBed.configureTestingModule({});
    getPokemon = vi.fn().mockReturnValue(of(pokemon(150, 'mewtwo')));
    getPokemonPage = vi.fn().mockImplementation((offset = 0) => of({
      items: Array.from({ length: 24 }, (_, index) => summary(offset + index + 1)),
      total: 48,
    }));
    const api = { getTypes: () => of([]), getGenerations: () => of([]), getPokemon, getPokemonPage, searchPokemon: (query: string) => getPokemon(query).pipe(map(pokemon => ({ items: [toSummary(pokemon)], total: 1 }))) } as unknown as PokemonService;
    page = TestBed.runInInjectionContext(() => new Tab1Page(api, new TeamService(), inject(DestroyRef), {} as PokemonActionsService));
    page.ngOnInit();
  });

  afterEach(() => {
    TestBed.resetTestingModule();
    vi.useRealTimers();
  });

  it('espera 400 ms y busca por API un número que todavía no está en el catálogo', () => {
    expect(page.pokemon()).toHaveLength(24);
    search(' #150 ');
    expect(page.searching()).toBe(true);
    vi.advanceTimersByTime(399);
    expect(getPokemon).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(getPokemon).toHaveBeenCalledWith('150');
    expect(page.visiblePokemon().map(item => item.id)).toEqual([150]);
    expect(page.pokemon()).toHaveLength(24);
    expect(page.searching()).toBe(false);
  });

  it('agrupa las teclas consecutivas y normaliza el nombre', () => {
    search('m');
    vi.advanceTimersByTime(250);
    search('MEWTWO');
    vi.advanceTimersByTime(399);
    expect(getPokemon).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(getPokemon).toHaveBeenCalledExactlyOnceWith('mewtwo');
  });

  it('cancela la respuesta anterior inmediatamente al modificar la búsqueda', () => {
    const older = new Subject<Pokemon>();
    getPokemon.mockReturnValueOnce(older);
    search('pikachu');
    vi.advanceTimersByTime(400);
    expect(older.observed).toBe(true);
    search('150');
    expect(older.observed).toBe(false);
    older.next(pokemon(25, 'pikachu'));
    older.complete();
    expect(page.searchResult()).toEqual([]);
    vi.advanceTimersByTime(400);
    expect(page.visiblePokemon().map(item => item.id)).toEqual([150]);
  });

  it('distingue un 404 de un error de conexión y permite reintentar la misma consulta', () => {
    getPokemon.mockReturnValueOnce(throwError(() => new PokemonApiError('No existe', 404)));
    search('inexistente');
    vi.advanceTimersByTime(400);
    expect(page.searchResult()).toEqual([]);
    expect(page.searchError()).toBe('');
    expect(page.searching()).toBe(false);

    getPokemon.mockReturnValueOnce(throwError(() => new PokemonApiError('Sin conexión', 0)));
    search('150');
    vi.advanceTimersByTime(400);
    expect(page.searchError()).toContain('conexión');
    page.retrySearch();
    expect(page.searching()).toBe(true);
    vi.advanceTimersByTime(400);
    expect(page.searchError()).toBe('');
    expect(page.visiblePokemon()[0].id).toBe(150);
  });

  it('restaura el catálogo al borrar el buscador y cancela la búsqueda pendiente', () => {
    search('150');
    vi.advanceTimersByTime(200);
    search('');
    vi.advanceTimersByTime(400);
    expect(getPokemon).not.toHaveBeenCalled();
    expect(page.visiblePokemon()).toEqual(page.pokemon());
    expect(page.searching()).toBe(false);
  });

  it('reintenta el mismo offset después de un fallo sin perder ni duplicar Pokémon', () => {
    getPokemonPage.mockReturnValueOnce(throwError(() => new PokemonApiError('Sin conexión')));
    page.loadMore();
    expect(page.pokemon()).toHaveLength(24);
    expect(page.error()).toContain('conexión');
    expect(page.loading()).toBe(false);
    page.loadMore();
    expect(getPokemonPage.mock.calls.map(call => call[0])).toEqual([0, 24, 24]);
    expect(page.pokemon()).toHaveLength(48);
    expect(new Set(page.pokemon().map(item => item.id)).size).toBe(48);
    expect(page.error()).toBe('');
  });

  it('evita solicitudes de páginas simultáneas mientras la primera está pendiente', () => {
    const pending = new Subject<PokemonPage>();
    getPokemonPage.mockReturnValueOnce(pending);
    page.loadMore();
    page.loadMore();
    expect(getPokemonPage).toHaveBeenCalledTimes(2);
    pending.next({ items: [summary(25)], total: 48 });
    pending.complete();
    expect(page.pokemon()).toHaveLength(25);
    expect(page.loading()).toBe(false);
  });
});
