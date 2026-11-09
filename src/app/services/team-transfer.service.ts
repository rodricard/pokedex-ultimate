import { Injectable } from '@angular/core';
import { Observable, map } from 'rxjs';
import { PokemonSummary } from '../models/pokemon.model';
import { PokemonService } from './pokemon.service';

export interface PortableTeam { format: 'pokedex-ultimate-team'; version: 1; name: string; members: number[] }
export interface ImportPreview { name: string; members: PokemonSummary[] }
export const MAX_TEAM_FILE_BYTES = 64 * 1024;

export function parseTeamFile(text: string): PortableTeam {
  if (new TextEncoder().encode(text).length > MAX_TEAM_FILE_BYTES) throw new Error('El archivo supera el límite de 64 KB.');
  let value: unknown;
  try { value = JSON.parse(text.replace(/^\uFEFF/, '')); } catch { throw new Error('El archivo no contiene JSON válido.'); }
  if (typeof value !== 'object' || value === null || Array.isArray(value)) throw new Error('El archivo no contiene un equipo válido.');
  const data = value as Record<string, unknown>;
  if (data['format'] !== 'pokedex-ultimate-team' || data['version'] !== 1) throw new Error('Usá un archivo de equipo exportado por Pokédex Ultimate (versión 1).');
  if (typeof data['name'] !== 'string' || !data['name'].trim() || data['name'].length > 40) throw new Error('El nombre del equipo debe tener entre 1 y 40 caracteres.');
  const members = data['members'];
  if (!Array.isArray(members) || members.length < 1 || members.length > 6
    || !members.every(id => Number.isSafeInteger(id) && id > 0) || new Set(members).size !== members.length) {
    throw new Error('El equipo debe contener entre 1 y 6 números de Pokémon diferentes.');
  }
  return { format: 'pokedex-ultimate-team', version: 1, name: data['name'].trim(), members: [...members] };
}

export function serializeTeam(name: string, members: readonly PokemonSummary[]): string {
  const portable = parseTeamFile(JSON.stringify({ format: 'pokedex-ultimate-team', version: 1, name, members: members.map(member => member.id) }));
  return JSON.stringify(portable, null, 2);
}

@Injectable({ providedIn: 'root' })
export class TeamTransferService {
  constructor(private readonly api: PokemonService) {}
  preview(text: string): Observable<ImportPreview> {
    const data = parseTeamFile(text);
    // Recuperar nombres, imágenes y tipos de la API conocida, nunca del archivo externo.
    return this.api.getPokemonSummaries(data.members.map(String)).pipe(map(members => {
      if (members.length !== data.members.length || members.some((member, index) => member.id !== data.members[index])) throw new Error('No se pudieron verificar los integrantes del archivo.');
      return { name: data.name, members };
    }));
  }
  download(name: string, members: readonly PokemonSummary[]): void {
    const blob = new Blob([serializeTeam(name, members)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url; link.download = `pokedex-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40) || 'equipo'}.json`;
    document.body.appendChild(link);
    try { link.click(); } finally { link.remove(); setTimeout(() => URL.revokeObjectURL(url), 30000); }
  }
}
