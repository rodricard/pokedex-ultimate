import { Injectable, computed, signal } from '@angular/core';
import { PokemonSummary } from '../models/pokemon.model';

export type AddTeamResult = 'added' | 'duplicate' | 'full' | 'storage-error';
export const TEAM_STORAGE_KEY = 'pokedex-ultimate.team.v1';

export function isMember(value: unknown): value is PokemonSummary {
  if (typeof value !== 'object' || value === null) return false;
  const candidate = value as Record<string, unknown>;
  return Number.isInteger(candidate['id']) && Number(candidate['id']) > 0
    && typeof candidate['name'] === 'string' && /^[a-z0-9-]+$/.test(candidate['name'])
    && typeof candidate['image'] === 'string'
    && (candidate['image'].startsWith('https://') || candidate['image'] === 'assets/pokemon-placeholder.svg')
    && Array.isArray(candidate['types']) && candidate['types'].length > 0 && candidate['types'].length <= 2
    && candidate['types'].every((type: unknown) => typeof type === 'string' && /^[a-z0-9-]+$/.test(type));
}

@Injectable({ providedIn: 'root' })
export class TeamService {
  private readonly state = signal<readonly PokemonSummary[]>([]);
  readonly members = this.state.asReadonly();
  readonly full = computed(() => this.members().length >= 6);
  readonly storageError = signal('');

  constructor() {
    this.restore();
  }

  contains(id: number): boolean {
    return this.members().some((member) => member.id === id);
  }

  add(pokemon: PokemonSummary): AddTeamResult {
    if (this.contains(pokemon.id)) return 'duplicate';
    if (this.full()) return 'full';
    if (!isMember(pokemon)) {
      this.storageError.set('Los datos del Pokémon no son válidos. Volvé a consultarlo antes de agregarlo.');
      return 'storage-error';
    }
    return this.persist([...this.members(), this.copy(pokemon)]) ? 'added' : 'storage-error';
  }

  remove(id: number): boolean {
    return this.persist(this.members().filter((member) => member.id !== id));
  }

  clear(): boolean {
    return this.persist([]);
  }

  replace(members: readonly PokemonSummary[]): boolean {
    if (members.length > 6 || !members.every(isMember) || new Set(members.map(member => member.id)).size !== members.length) {
      this.storageError.set('El equipo no es válido. Debe contener hasta seis Pokémon diferentes.');
      return false;
    }
    return this.persist(members.map(member => this.copy(member)));
  }

  reorder(from: number, to: number): boolean {
    const members = [...this.members()];
    if (!Number.isInteger(from) || !Number.isInteger(to) || from < 0 || to < 0 || from >= members.length || to >= members.length) return false;
    if (from === to) return true;
    const [member] = members.splice(from, 1);
    members.splice(to, 0, member);
    return this.persist(members);
  }

  private restore(): void {
    try {
      const stored = localStorage.getItem(TEAM_STORAGE_KEY);
      if (!stored) return;
      const value: unknown = JSON.parse(stored);
      if (!Array.isArray(value) || value.length > 6 || !value.every(isMember)
        || new Set(value.map((member) => member.id)).size !== value.length) {
        this.storageError.set('El equipo guardado no tiene un formato válido. Podés crear un equipo nuevo.');
        return;
      }
      this.state.set(value.map((member) => this.copy(member)));
    } catch {
      this.storageError.set('No se pudo recuperar el equipo guardado. Revisá el almacenamiento del navegador.');
    }
  }

  private persist(members: readonly PokemonSummary[]): boolean {
    try {
      // Primero se guarda: si el navegador falla, la pantalla conserva el equipo anterior.
      localStorage.setItem(TEAM_STORAGE_KEY, JSON.stringify(members));
      this.state.set(members);
      this.storageError.set('');
      return true;
    } catch {
      this.storageError.set('No se pudo guardar el equipo. Revisá el espacio y los permisos del navegador e intentá nuevamente.');
      return false;
    }
  }

  private copy(member: PokemonSummary): PokemonSummary {
    return { id: member.id, name: member.name, image: member.image, types: [...member.types] };
  }
}
