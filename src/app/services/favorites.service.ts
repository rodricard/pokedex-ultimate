import { Injectable, signal } from '@angular/core';
import { PokemonSummary } from '../models/pokemon.model';
import { isMember } from './team.service';

export const FAVORITES_KEY = 'pokedex-ultimate.favorites.v1';
@Injectable({ providedIn: 'root' })
export class FavoritesService {
  private readonly state = signal<readonly PokemonSummary[]>([]);
  readonly members = this.state.asReadonly();
  readonly error = signal('');
  private unavailable = false;
  constructor() {
    try {
      const stored = localStorage.getItem(FAVORITES_KEY);
      if (!stored) return;
      const data: unknown = JSON.parse(stored);
      if (!Array.isArray(data) || data.length > 200 || !data.every(isMember)
        || new Set(data.map(item => item.id)).size !== data.length) throw new Error('Invalid favorites');
      this.state.set(data.map(item => this.copy(item)));
    } catch {
      this.unavailable = true;
      this.error.set('No pudimos leer tus favoritos. Conservamos los datos: revisá el almacenamiento y recargá la aplicación.');
    }
  }
  contains(id: number): boolean { return this.members().some(item => item.id === id); }
  toggle(pokemon: PokemonSummary): boolean {
    if (this.unavailable) return false;
    if (!isMember(pokemon)) { this.error.set('No se pudo guardar este Pokémon. Volvé a consultar su ficha.'); return false; }
    const removing = this.contains(pokemon.id);
    if (!removing && this.members().length >= 200) { this.error.set('Llegaste a 200 favoritos. Quitá uno para guardar otro.'); return false; }
    const members = removing ? this.members().filter(item => item.id !== pokemon.id) : [...this.members(), this.copy(pokemon)];
    try {
      localStorage.setItem(FAVORITES_KEY, JSON.stringify(members));
      this.state.set(members); this.error.set(''); return true;
    } catch { this.error.set('No se pudieron guardar los favoritos. Revisá el almacenamiento del navegador.'); return false; }
  }
  private copy(item: PokemonSummary): PokemonSummary {
    return { id: item.id, name: item.name, image: item.image, types: [...item.types] };
  }
}
