import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FavoritesService, FAVORITES_KEY } from './favorites.service';
import { TeamService } from './team.service';
import { PokemonSummary } from '../models/pokemon.model';
import { FavoritesComponent } from '../shared/favorites.component';
const member = (id: number): PokemonSummary => ({ id, name: `pokemon-${id}`, image: 'assets/pokemon-placeholder.svg', types: ['normal'] });
describe('Favoritos independientes', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => { vi.restoreAllMocks(); localStorage.clear(); });
  it('persiste favoritos sin ocupar lugares del equipo y permite desmarcarlos', () => {
    const team = new TeamService(); const favorites = new FavoritesService();
    for (let i = 1; i <= 7; i++) expect(favorites.toggle(member(i))).toBe(true);
    expect(team.members()).toHaveLength(0);
    expect(new FavoritesService().members()).toHaveLength(7);
    favorites.toggle(member(1));
    expect(new FavoritesService().contains(1)).toBe(false);
  });
  it('conserva el estado anterior si falla el almacenamiento', () => {
    const favorites = new FavoritesService(); favorites.toggle(member(1));
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('Quota'); });
    expect(favorites.toggle(member(1))).toBe(false);
    expect(favorites.toggle(member(2))).toBe(false);
    expect(favorites.members().map(item => item.id)).toEqual([1]);
  });
  it('preserva datos corruptos en vez de sobrescribirlos', () => {
    localStorage.setItem(FAVORITES_KEY, JSON.stringify([member(1), member(1)]));
    const stored = localStorage.getItem(FAVORITES_KEY); const favorites = new FavoritesService();
    expect(favorites.toggle(member(2))).toBe(false);
    expect(favorites.error()).toContain('Conservamos');
    expect(localStorage.getItem(FAVORITES_KEY)).toBe(stored);
  });
  it('filtra toda la colección local por nombre, número y tipo', () => {
    const favorites = new FavoritesService();
    favorites.toggle({ ...member(25), name: 'pikachu', types: ['electric'] });
    favorites.toggle({ ...member(6), name: 'charizard', types: ['fire', 'flying'] });
    const view = new FavoritesComponent(favorites);
    view.query.set('PIKA'); expect(view.filtered()[0].id).toBe(25);
    view.query.set('#006'); expect(view.filtered()[0].id).toBe(6);
    view.type.set('electric'); expect(view.filtered()).toHaveLength(0);
    view.query.set(''); expect(view.filtered()[0].id).toBe(25);
  });
});
