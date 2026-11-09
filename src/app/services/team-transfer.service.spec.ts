import { beforeEach, describe, expect, it, vi } from 'vitest';
import { of, Subject } from 'rxjs';
import { MAX_TEAM_FILE_BYTES, parseTeamFile, serializeTeam, TeamTransferService } from './team-transfer.service';
import { PokemonService } from './pokemon.service';
import { TeamLibraryService } from './team-library.service';
import { TeamService } from './team.service';
import { TeamTransferComponent } from '../shared/team-transfer.component';
import { PokemonSummary } from '../models/pokemon.model';
const member = (id: number): PokemonSummary => ({ id, name: `pokemon-${id}`, image: 'assets/pokemon-placeholder.svg', types: ['normal'] });
const portable = (members: unknown = [6, 25]) => ({ format: 'pokedex-ultimate-team', version: 1, name: 'Viajeros', members });
const fileEvent = (text: string, size = text.length): Event => ({ target: { files: [{ size, text: () => Promise.resolve(text) }], value: 'file.json' } }) as unknown as Event;
describe('Archivos de equipos', () => {
  beforeEach(() => localStorage.clear());
  it('exporta una representación mínima versionada y conserva el orden', () => {
    const data = serializeTeam('Viajeros', [member(6), member(25)]);
    expect(JSON.parse(data)).toEqual(portable());
    expect(parseTeamFile('\uFEFF' + data).members).toEqual([6, 25]);
  });
  it('rechaza JSON malformado, versiones ajenas, duplicados y tamaños excesivos', () => {
    for (const value of ['{broken', 'null', JSON.stringify({ ...portable(), version: 2 }), JSON.stringify(portable([])), JSON.stringify(portable([1, 1])), JSON.stringify(portable(['25'])), JSON.stringify(portable([-1])), JSON.stringify(portable([1, 2, 3, 4, 5, 6, 7])), ' '.repeat(MAX_TEAM_FILE_BYTES + 1)]) expect(() => parseTeamFile(value)).toThrow();
  });
  it('obtiene todos los datos de la API y no utiliza URLs externas del archivo', () => {
    const getPokemonSummaries = vi.fn(() => of([member(6), member(25)]));
    const transfer = new TeamTransferService({ getPokemonSummaries } as unknown as PokemonService);
    transfer.preview(JSON.stringify({ ...portable(), image: 'https://external.example/track' })).subscribe(draft => expect(draft.members[0].image).toBe('assets/pokemon-placeholder.svg'));
    expect(getPokemonSummaries).toHaveBeenCalledExactlyOnceWith(['6', '25']);
  });
  it('solo guarda después de confirmar, exige nombre único y conserva el equipo actual', async () => {
    const transfer = new TeamTransferService({ getPokemonSummaries: () => of([member(6), member(25)]) } as unknown as PokemonService);
    const team = new TeamService(); team.add(member(1)); const library = new TeamLibraryService(); library.save('Viajeros', [member(1)]);
    const component = new TeamTransferComponent(team, library, transfer);
    await component.readFile(fileEvent(JSON.stringify(portable())));
    expect(library.teams()).toHaveLength(1); expect(component.preview()?.members).toHaveLength(2);
    component.confirm(); expect(library.teams()).toHaveLength(1); expect(component.error()).toContain('nombre');
    component.name.set('Importado'); component.confirm();
    expect(library.teams()).toHaveLength(2); expect(library.teams()[1].members.map(p => p.id)).toEqual([6, 25]);
    expect(team.members()[0].id).toBe(1); expect(component.preview()).toBeNull();
  });
  it('cancela consultas y no guarda una respuesta tardía', async () => {
    const pending = new Subject<PokemonSummary[]>();
    const transfer = new TeamTransferService({ getPokemonSummaries: () => pending } as unknown as PokemonService);
    const library = new TeamLibraryService(); const component = new TeamTransferComponent(new TeamService(), library, transfer);
    await component.readFile(fileEvent(JSON.stringify(portable()))); expect(pending.observed).toBe(true);
    component.cancel(); expect(pending.observed).toBe(false);
    pending.next([member(6), member(25)]); component.confirm();
    expect(library.teams()).toHaveLength(0); expect(component.preview()).toBeNull();
  });
  it('rechaza archivos grandes antes de leerlos o consultar la API', async () => {
    const preview = vi.fn(); const component = new TeamTransferComponent(new TeamService(), new TeamLibraryService(), { preview } as unknown as TeamTransferService);
    await component.readFile(fileEvent('', MAX_TEAM_FILE_BYTES + 1));
    expect(preview).not.toHaveBeenCalled(); expect(component.error()).toContain('64 KB');
  });
});
