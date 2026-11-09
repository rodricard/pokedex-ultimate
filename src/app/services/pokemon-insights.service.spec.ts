import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { beforeEach, afterEach, describe, it, expect } from 'vitest';
import { defenseMultipliers, evolutionMethod, evolutionStages, PokemonInsightsService } from './pokemon-insights.service';
import { Pokemon } from '../models/pokemon.model';
import { environment } from '../../environments/environment';

const relations = (double: string[], half: string[], none: string[] = []) => ({
  double_damage_from: double.map(name => ({ name })), half_damage_from: half.map(name => ({ name })), no_damage_from: none.map(name => ({ name })),
});
const node = (name: string, children: unknown[] = [], details: unknown[] = []) => ({ species: { name }, evolves_to: children, evolution_details: details });

describe('Afinidades y evoluciones', () => {
  it('multiplica tipos dobles, cancela neutralidades y conserva inmunidades', () => {
    expect(defenseMultipliers([
      relations(['rock', 'water'], ['grass', 'ice']), relations(['rock', 'ice', 'ground'], ['grass', 'water'], ['ground']),
    ])).toEqual([{ type: 'rock', multiplier: 4 }, { type: 'grass', multiplier: .25 }, { type: 'ground', multiplier: 0 }]);
  });
  it('rechaza relaciones incompletas en vez de mostrar afinidades incorrectas', () => {
    expect(() => defenseMultipliers([{}])).toThrow();
  });
  it('conserva ramas, padres y métodos alternativos', () => {
    const stages = evolutionStages({ chain: node('eevee', [
      node('vaporeon', [], [{ trigger: { name: 'use-item' }, item: { name: 'water-stone' } }]),
      node('espeon', [], [{ trigger: { name: 'level-up' }, min_happiness: 160, time_of_day: 'day' }, { trigger: { name: 'other' } }]),
    ]) });
    expect(stages.map(stage => stage.parent)).toEqual(['', 'eevee', 'eevee']);
    expect(stages[1].methods[0]).toContain('water stone');
    expect(stages[2].methods).toHaveLength(2);
    expect(stages[2].methods[0]).toContain('día');
  });
  it('conserva condiciones con valor cero y omite campos no aplicables', () => {
    expect(evolutionMethod({ relative_physical_stats: 0, min_level: 20, needs_overworld_rain: false, item: null })).toBe('Ataque = defensa · Nivel mínimo: 20');
    expect(evolutionStages({ chain: node('ditto') })).toHaveLength(1);
    expect(() => evolutionStages({ chain: { species: { name: 'bad' } } })).toThrow();
  });
});

describe('Consultas de información adicional', () => {
  let api: PokemonInsightsService; let http: HttpTestingController;
  const base = environment.pokeApiBaseUrl;
  const pokemon = { id: 10001, name: 'deoxys-attack', species: { name: 'deoxys', url: '' }, types: [{ type: { name: 'psychic' } }] } as Pokemon;
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    api = TestBed.inject(PokemonInsightsService); http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());
  it('resuelve la especie de una forma y construye la URL de cadena con la base conocida', () => {
    api.getEvolution(pokemon).subscribe(stages => expect(stages[0].name).toBe('deoxys'));
    http.expectOne(base + '/pokemon-species/deoxys').flush({ evolution_chain: { url: 'https://untrusted.example/evolution-chain/202/' } });
    http.expectOne(base + '/evolution-chain/202').flush({ chain: node('deoxys') });
  });
  it('permite reconsultar después de recibir datos de tipos inválidos', () => {
    api.getDefense(pokemon).subscribe({ error: error => expect(error).toBeInstanceOf(Error) });
    http.expectOne(base + '/type/psychic').flush({ damage_relations: {} });
    api.getDefense(pokemon).subscribe(entries => expect(entries[0]).toEqual({ type: 'dark', multiplier: 2 }));
    http.expectOne(base + '/type/psychic').flush({ damage_relations: relations(['dark'], []) });
  });
  it('permite reintentar una cadena inválida sin conservar una respuesta corrupta', () => {
    api.getEvolution(pokemon).subscribe({ error: error => expect(error).toBeInstanceOf(Error) });
    http.expectOne(base + '/pokemon-species/deoxys').flush({ evolution_chain: { url: base + '/evolution-chain/202/' } });
    http.expectOne(base + '/evolution-chain/202').flush({ chain: {} });
    api.getEvolution(pokemon).subscribe(stages => expect(stages).toHaveLength(1));
    http.expectOne(base + '/pokemon-species/deoxys').flush({ evolution_chain: { url: base + '/evolution-chain/202/' } });
    http.expectOne(base + '/evolution-chain/202').flush({ chain: node('deoxys') });
  });
});
