import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { PokemonSummary } from '../models/pokemon.model';
import { TEAM_STORAGE_KEY, TeamService } from './team.service';

function member(id: number): PokemonSummary {
  return { id, name: `pokemon-${id}`, image: 'https://example.test/pokemon.png', types: ['grass'] };
}

describe('TeamService', () => {
  let service: TeamService;

  beforeEach(() => {
    localStorage.clear();
    service = TestBed.inject(TeamService);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('impide duplicados y limita el equipo a seis integrantes', () => {
    expect(service.add(member(1))).toBe('added');
    expect(service.add(member(1))).toBe('duplicate');
    for (let id = 2; id <= 6; id++) expect(service.add(member(id))).toBe('added');
    expect(service.full()).toBe(true);
    expect(service.add(member(7))).toBe('full');
    expect(service.members()).toHaveLength(6);
    expect(service.remove(3)).toBe(true);
    expect(service.full()).toBe(false);
    expect(service.add(member(7))).toBe('added');
  });

  it('recupera el equipo guardado en una nueva instancia y persiste el vaciado', () => {
    service.add(member(25));
    service.add(member(133));
    const restored = new TeamService();
    expect(restored.members().map((item) => item.id)).toEqual([25, 133]);
    expect(restored.clear()).toBe(true);
    expect(new TeamService().members()).toEqual([]);
  });

  it('conserva el equipo anterior e informa si localStorage falla', () => {
    service.add(member(1));
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new DOMException('Full', 'QuotaExceededError'); });
    expect(service.add(member(2))).toBe('storage-error');
    expect(service.remove(1)).toBe(false);
    expect(service.clear()).toBe(false);
    expect(service.members().map((item) => item.id)).toEqual([1]);
    expect(service.storageError()).toContain('No se pudo guardar');
  });

  it('rechaza JSON corrupto, duplicados, más de seis y estructuras inválidas', () => {
    const badValues = ['{broken', JSON.stringify([member(1), member(1)]), JSON.stringify(Array.from({ length: 7 }, (_, index) => member(index + 1))), JSON.stringify([{ id: 1 }])];
    for (const value of badValues) {
      localStorage.setItem(TEAM_STORAGE_KEY, value);
      const restored = new TeamService();
      expect(restored.members()).toEqual([]);
      expect(restored.storageError()).not.toBe('');
    }
  });

  it('continúa disponible si el navegador impide leer el almacenamiento', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new DOMException('Denied', 'SecurityError'); });
    const restored = new TeamService();
    expect(restored.members()).toEqual([]);
    expect(restored.storageError()).toContain('recuperar');
  });

  it('copia los datos recibidos y limpia el error tras guardar correctamente', () => {
    const original = member(1);
    expect(service.add(original)).toBe('added');
    original.types.push('poison');
    expect(service.members()[0].types).toEqual(['grass']);
    service.storageError.set('Error anterior');
    expect(service.add(member(2))).toBe('added');
    expect(service.storageError()).toBe('');
  });
});
