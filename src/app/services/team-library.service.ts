import { Injectable, signal } from '@angular/core';
import { PokemonSummary } from '../models/pokemon.model';
import { isMember } from './team.service';

export interface SavedTeam { id: string; name: string; members: PokemonSummary[] }
export const TEAM_LIBRARY_KEY = 'pokedex-ultimate.saved-teams.v1';
const validMembers = (members: unknown): members is PokemonSummary[] => Array.isArray(members)
  && members.length > 0 && members.length <= 6 && members.every(isMember)
  && new Set(members.map(member => member.id)).size === members.length;
const validName = (name: unknown): name is string => typeof name === 'string' && name.trim().length > 0 && name.length <= 40;
const copyMembers = (members: readonly PokemonSummary[]): PokemonSummary[] => members.map(member => ({ ...member, types: [...member.types] }));

@Injectable({ providedIn: 'root' })
export class TeamLibraryService {
  private readonly state = signal<readonly SavedTeam[]>([]);
  readonly teams = this.state.asReadonly();
  readonly error = signal('');
  readonly unavailable = signal(false);

  constructor() {
    try {
      const stored = localStorage.getItem(TEAM_LIBRARY_KEY);
      if (!stored) return;
      const data: unknown = JSON.parse(stored);
      if (!Array.isArray(data) || data.length > 20 || !data.every((team: unknown): team is SavedTeam => {
        if (typeof team !== 'object' || team === null) return false;
        const entry = team as Record<string, unknown>;
        return typeof entry['id'] === 'string' && /^[a-z0-9-]{1,100}$/.test(entry['id'])
          && validName(entry['name']) && validMembers(entry['members']);
      }) || new Set(data.map(team => team.id)).size !== data.length
        || new Set(data.map(team => team.name.trim().toLocaleLowerCase())).size !== data.length) throw new Error('Invalid data');
      this.state.set(data);
    } catch {
      this.unavailable.set(true);
      this.error.set('No pudimos leer los equipos guardados. Conservamos los datos: revisá el almacenamiento y recargá la aplicación.');
    }
  }

  save(name: string, members: readonly PokemonSummary[]): boolean {
    if (!this.checkName(name) || !this.checkMembers(members)) return false;
    if (this.teams().length >= 20) return this.fail('Podés guardar hasta 20 equipos. Eliminá una copia para liberar espacio.');
    // También funciona en Chrome sobre la red local sin un contexto HTTPS.
    let id: string;
    do { id = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`; }
    while (this.teams().some(team => team.id === id));
    return this.persist([...this.teams(), { id, name: name.trim(), members: copyMembers(members) }]);
  }
  rename(id: string, name: string): boolean {
    if (!this.exists(id) || !this.checkName(name, id)) return false;
    return this.persist(this.teams().map(team => team.id === id ? { ...team, name: name.trim() } : team));
  }
  update(id: string, members: readonly PokemonSummary[]): boolean {
    if (!this.exists(id) || !this.checkMembers(members)) return false;
    return this.persist(this.teams().map(team => team.id === id ? { ...team, members: copyMembers(members) } : team));
  }
  remove(id: string): boolean {
    return this.exists(id) && this.persist(this.teams().filter(team => team.id !== id));
  }
  private exists(id: string): boolean { return this.teams().some(team => team.id === id) || this.fail('Ese equipo ya no está disponible.'); }
  private checkMembers(members: readonly PokemonSummary[]): boolean {
    return validMembers(members) || this.fail('Elegí entre uno y seis Pokémon diferentes para guardar el equipo.');
  }
  private checkName(name: string, exceptId = ''): boolean {
    if (!validName(name)) return this.fail('Escribí un nombre de entre 1 y 40 caracteres.');
    return !this.teams().some(team => team.id !== exceptId && team.name.trim().toLocaleLowerCase() === name.trim().toLocaleLowerCase())
      || this.fail('Ya existe un equipo con ese nombre. Elegí otro.');
  }
  private fail(message: string): false { this.error.set(message); return false; }
  private persist(teams: readonly SavedTeam[]): boolean {
    if (this.unavailable()) return false;
    try {
      localStorage.setItem(TEAM_LIBRARY_KEY, JSON.stringify(teams));
      this.state.set(teams); this.error.set(''); return true;
    } catch { return this.fail('No se pudo guardar el cambio. Revisá el espacio o los permisos de almacenamiento.'); }
  }
}
