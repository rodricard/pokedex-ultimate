import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { TeamLibraryService, TEAM_LIBRARY_KEY } from './team-library.service';
import { TeamService, TEAM_STORAGE_KEY } from './team.service';
import { PokemonSummary } from '../models/pokemon.model';
const member = (id: number): PokemonSummary => ({ id, name: `pokemon-${id}`, image: 'assets/pokemon-placeholder.svg', types: ['normal'] });

describe('Biblioteca de equipos', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => { vi.restoreAllMocks(); localStorage.clear(); });
  it('guarda copias independientes y conserva el equipo actual al recargar', () => {
    const active = new TeamService(); active.add(member(1)); active.add(member(2));
    const library = new TeamLibraryService();
    expect(library.save(' Exploradores ', active.members())).toBe(true);
    active.reorder(0, 1); active.remove(1);
    const restored = new TeamLibraryService();
    expect(restored.teams()[0].name).toBe('Exploradores');
    expect(restored.teams()[0].members.map(p => p.id)).toEqual([1, 2]);
    expect(active.replace(restored.teams()[0].members)).toBe(true);
    expect(new TeamService().members().map(p => p.id)).toEqual([1, 2]);
    expect(localStorage.getItem(TEAM_STORAGE_KEY)).not.toBeNull();
  });
  it('valida nombres, duplicados, integrantes y límite de copias', () => {
    const library = new TeamLibraryService();
    expect(library.save('', [member(1)])).toBe(false);
    expect(library.save('A', [])).toBe(false);
    expect(library.save('A', [member(1), member(1)])).toBe(false);
    expect(library.save('A', [member(1)])).toBe(true);
    expect(library.save(' a ', [member(2)])).toBe(false);
    for (let i = 1; i < 20; i++) expect(library.save(`Equipo ${i}`, [member(1)])).toBe(true);
    expect(library.save('Extra', [member(1)])).toBe(false);
  });
  it('renombra, actualiza y elimina copias sin modificar el equipo actual', () => {
    const library = new TeamLibraryService(); const active = new TeamService(); active.add(member(3));
    library.save('A', [member(1)]); library.save('B', [member(2)]);
    const id = library.teams()[0].id;
    expect(library.rename(id, 'b')).toBe(false);
    expect(library.rename(id, 'Reserva')).toBe(true);
    expect(library.update(id, [member(2), member(1)])).toBe(true);
    expect(new TeamLibraryService().teams()[0].members.map(p => p.id)).toEqual([2, 1]);
    expect(library.remove(id)).toBe(true);
    expect(active.members()[0].id).toBe(3);
  });
  it('no cambia el estado en memoria si falla la escritura', () => {
    const library = new TeamLibraryService(); library.save('A', [member(1)]);
    const id = library.teams()[0].id;
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('Quota'); });
    expect(library.update(id, [member(2)])).toBe(false);
    expect(library.rename(id, 'B')).toBe(false);
    expect(library.remove(id)).toBe(false);
    expect(library.teams()[0]).toMatchObject({ name: 'A', members: [member(1)] });
    expect(library.error()).toContain('almacenamiento');
  });
  it('conserva datos ilegibles sin sobrescribirlos y mantiene el equipo actual', () => {
    localStorage.setItem(TEAM_LIBRARY_KEY, '{broken');
    const active = new TeamService(); active.add(member(1));
    const library = new TeamLibraryService();
    expect(library.unavailable()).toBe(true);
    expect(library.save('A', [member(2)])).toBe(false);
    expect(localStorage.getItem(TEAM_LIBRARY_KEY)).toBe('{broken');
    expect(new TeamService().members()[0].id).toBe(1);
  });
  it('rechaza equipos reemplazados inválidos y conserva el anterior si el almacenamiento falla', () => {
    const active = new TeamService(); active.add(member(1));
    expect(active.replace([member(2), member(2)])).toBe(false);
    expect(active.replace(Array.from({ length: 7 }, (_, i) => member(i + 1)))).toBe(false);
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('Quota'); });
    expect(active.replace([member(2)])).toBe(false);
    expect(active.members()[0].id).toBe(1);
  });
});
