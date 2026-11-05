import { beforeEach, describe, expect, it, vi } from 'vitest';
import { of, Subject, throwError } from 'rxjs';
import { NamedApiResource, PokemonSummary } from '../models/pokemon.model';
import { PokemonType } from '../models/pokemon-type.model';
import { PokemonService } from '../services/pokemon.service';
import { Tab2Page } from './tab2.page';

function typeResponse(name: string, count: number): PokemonType {
  return { id: 1, name, pokemon: Array.from({ length: count }, (_, index) => ({
    slot: 1, pokemon: { name: name + '-' + (index + 1), url: 'https://pokeapi.co/api/v2/pokemon/' + (index + 1) },
  })) };
}

function summaries(names: string[]): PokemonSummary[] {
  return names.map((name) => ({
    id: Number(name.split('-').at(-1)), name,
    image: 'assets/pokemon-placeholder.svg', types: ['fire'],
  }));
}

describe('Tab2Page: exploración de tipos', () => {
  let api: {
    getTypes: ReturnType<typeof vi.fn>;
    getType: ReturnType<typeof vi.fn>;
    getPokemonSummaries: ReturnType<typeof vi.fn>;
  };
  let page: Tab2Page;

  beforeEach(() => {
    api = {
      getTypes: vi.fn().mockReturnValue(of([{ name: 'fire', url: 'https://pokeapi.co/api/v2/type/10' }])),
      getType: vi.fn().mockReturnValue(of(typeResponse('fire', 30))),
      getPokemonSummaries: vi.fn((names: string[]) => of(summaries(names))),
    };
    page = new Tab2Page(api as unknown as PokemonService);
  });

  it('consulta los tipos al iniciar y permite reintentar un error', () => {
    api.getTypes.mockReturnValueOnce(throwError(() => new Error('offline')));
    page.ngOnInit();
    expect(page.typesError()).not.toBe('');
    expect(page.loadingTypes()).toBe(false);
    page.loadTypes();
    expect(page.types().map((type: NamedApiResource) => type.name)).toEqual(['fire']);
    expect(page.typesError()).toBe('');
  });

  it('cancela la selección anterior y muestra únicamente el último tipo', () => {
    const fire = new Subject<PokemonType>();
    const water = new Subject<PokemonType>();
    api.getType.mockImplementation((name: string) => name === 'fire' ? fire : water);
    page.selectType('fire');
    page.selectType('water');
    fire.next(typeResponse('fire', 1));
    fire.complete();
    expect(api.getPokemonSummaries).not.toHaveBeenCalled();
    water.next(typeResponse('water', 2));
    water.complete();
    expect(page.selectedType()).toBe('water');
    expect(page.pokemon().map(item => item.name)).toEqual(['water-1', 'water-2']);
    expect(page.loadingPokemon()).toBe(false);
    page.ngOnDestroy();
  });

  it('carga 24 detalles y reintenta una página fallida sin perder ni duplicar resultados', () => {
    page.selectType('fire');
    expect(page.pokemon()).toHaveLength(24);
    expect(page.total()).toBe(30);
    expect(api.getPokemonSummaries.mock.calls[0][0]).toHaveLength(24);
    api.getPokemonSummaries.mockReturnValueOnce(throwError(() => new Error('offline')));
    page.loadMore();
    expect(page.pokemon()).toHaveLength(24);
    expect(page.pokemonError()).not.toBe('');
    page.retryPokemon();
    expect(page.pokemon()).toHaveLength(30);
    expect(new Set(page.pokemon().map(item => item.id)).size).toBe(30);
    expect(page.pokemonError()).toBe('');
    const calls = api.getPokemonSummaries.mock.calls.length;
    page.loadMore();
    expect(api.getPokemonSummaries).toHaveBeenCalledTimes(calls);
  });

  it('reintenta los metadatos cuando falla la consulta del tipo', () => {
    api.getType.mockReturnValueOnce(throwError(() => new Error('offline')));
    page.selectType('fire');
    expect(page.pokemonError()).not.toBe('');
    page.retryPokemon();
    expect(page.pokemon()).toHaveLength(24);
  });

  it('muestra un tipo vacío sin pedir páginas adicionales', () => {
    api.getType.mockReturnValue(of(typeResponse('unknown', 0)));
    page.selectType('unknown');
    expect(page.total()).toBe(0);
    expect(page.pokemon()).toEqual([]);
    expect(page.loadingPokemon()).toBe(false);
    expect(page.pokemonError()).toBe('');
  });
});
