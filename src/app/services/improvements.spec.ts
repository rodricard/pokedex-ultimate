import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { ModalController } from '@ionic/angular';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { PokemonService } from './pokemon.service';
import { TeamService } from './team.service';
import { Pokemon } from '../models/pokemon.model';
import { PokemonCompareComponent } from '../pokemon-compare/pokemon-compare.component';
import { environment } from '../../environments/environment';

const pokemon = (id: number, name: string): Pokemon => ({
  id, name, height: 7, weight: 69, sprites: { front_default: null },
  types: [{ slot: 1, type: { name: 'grass', url: '' } }], abilities: [],
  stats: ['speed', 'hp', 'attack', 'defense', 'special-attack', 'special-defense'].map((name, i) => ({ base_stat: 40 + i, effort: 0, stat: { name, url: '' } })),
});
describe('Mejoras de Pokédex', () => {
  let api: PokemonService;
  let http: HttpTestingController;
  const base = environment.pokeApiBaseUrl;
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    api = TestBed.inject(PokemonService);
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => { http.verify(); vi.restoreAllMocks(); localStorage.clear(); });

  it('busca por fragmentos fuera de la página y amplía resultados reutilizando el índice', () => {
    let names: string[] = [];
    api.searchPokemon('char', 1).subscribe(page => { names = page.items.map(p => p.name); expect(page.total).toBe(2); });
    http.expectOne(base + '/pokemon?limit=1').flush({ count: 3, results: [] });
    http.expectOne(base + '/pokemon?limit=3').flush({ count: 3, results: [
      { name: 'charmander', url: '' }, { name: 'charmeleon', url: '' }, { name: 'pikachu', url: '' },
    ] });
    http.expectOne(base + '/pokemon/charmander').flush(pokemon(4, 'charmander'));
    expect(names).toEqual(['charmander']);
    api.searchPokemon('char', 24).subscribe(page => names = page.items.map(p => p.name));
    http.expectOne(base + '/pokemon/charmeleon').flush(pokemon(5, 'charmeleon'));
    expect(names).toEqual(['charmander', 'charmeleon']);
    api.searchPokemon('inexistente').subscribe(page => expect(page.items).toEqual([]));
    http.expectNone(base + '/pokemon?limit=3');
  });

  it('busca números directamente sin descargar el índice', () => {
    api.searchPokemon('150').subscribe(page => expect(page.items[0].id).toBe(150));
    http.expectOne(base + '/pokemon/150').flush(pokemon(150, 'mewtwo'));
    http.expectNone(base + '/pokemon?limit=1');
  });

  it('usa la descripción española más reciente y almacena la habilidad en caché', () => {
    api.getAbility('overgrow').subscribe(info => {
      expect(info.name).toBe('Espesura'); expect(info.description).toBe('Texto reciente.');
      expect(info.language).toBe('es');
    });
    http.expectOne(base + '/ability/overgrow').flush({
      names: [{ name: 'Espesura', language: { name: 'es' } }],
      flavor_text_entries: [
        { flavor_text: 'Texto anterior.', language: { name: 'es' } },
        { flavor_text: 'Texto\nreciente.', language: { name: 'es' } },
      ],
    });
    api.getAbility('overgrow').subscribe();
    http.expectNone(base + '/ability/overgrow');
  });

  it('distingue una descripción inglesa y permite reintentar respuestas inválidas', () => {
    api.getAbility('test').subscribe({ error: error => expect(error.status).toBe(502) });
    http.expectOne(base + '/ability/test').flush({});
    api.getAbility('test').subscribe(info => expect(info.language).toBe('en'));
    http.expectOne(base + '/ability/test').flush({ names: [], flavor_text_entries: [{ flavor_text: 'English.', language: { name: 'en' } }] });
  });

  it('reordena sin perder integrantes y recupera el orden al recargar', () => {
    const team = new TeamService();
    for (let id = 1; id <= 3; id++) team.add({ id, name: 'pokemon-' + id, image: 'assets/pokemon-placeholder.svg', types: ['grass'] });
    expect(team.reorder(0, 2)).toBe(true);
    expect(new TeamService().members().map(p => p.id)).toEqual([2, 3, 1]);
    expect(team.reorder(-1, 0)).toBe(false);
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('full'); });
    expect(team.reorder(0, 1)).toBe(false);
    expect(team.members().map(p => p.id)).toEqual([2, 3, 1]);
  });

  it('compara estadísticas por nombre, detecta duplicados y recupera errores', () => {
    const getPokemon = vi.fn((id: string | number) => of(pokemon(Number(id), 'pokemon-' + id)));
    const component = new PokemonCompareComponent({ getPokemon } as unknown as PokemonService, new TeamService(), {} as ModalController);
    component.ngOnInit();
    expect(component.pair().map(p => p.id)).toEqual([1, 4]);
    expect(component.stat(component.pair()[0], 'hp')).toBe(41);
    expect(component.total(component.pair()[0])).toBe(255);
    component.right = '1'; component.compare();
    expect(component.error()).toContain('diferentes');
    component.right = '4';
    getPokemon.mockReturnValueOnce(throwError(() => new Error('offline')));
    component.compare(); expect(component.error()).toContain('conexión');
    component.compare(); expect(component.pair()).toHaveLength(2);
    component.ngOnDestroy();
  });
});
