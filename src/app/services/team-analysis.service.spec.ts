import { TestBed } from '@angular/core/testing';
import { describe, expect, it, vi } from 'vitest';
import { of, Subject } from 'rxjs';
import { aggregateDefense, TeamAnalysisService } from './team-analysis.service';
import { PokemonInsightsService } from './pokemon-insights.service';
import { TeamService } from './team.service';
import { TeamAnalysisComponent } from '../shared/team-analysis.component';
import { PokemonSummary } from '../models/pokemon.model';
const member = (id: number): PokemonSummary => ({ id, name: `pokemon-${id}`, image: 'assets/pokemon-placeholder.svg', types: ['normal'] });
describe('Análisis defensivo', () => {
  it('cuenta integrantes sin sumar multiplicadores ni confundir inmunidad con resistencia', () => {
    const rows = aggregateDefense([
      { member: member(1), defense: [{ type: 'rock', multiplier: 4 }, { type: 'ground', multiplier: 0 }] },
      { member: member(2), defense: [{ type: 'rock', multiplier: 2 }, { type: 'ground', multiplier: .5 }] },
      { member: member(3), defense: [] },
    ]);
    expect(rows[0]).toMatchObject({ type: 'rock', weak: ['pokemon-1', 'pokemon-2'], severe: ['pokemon-1'], neutral: 1 });
    expect(rows[1]).toMatchObject({ type: 'ground', immune: ['pokemon-1'], resistant: ['pokemon-2'], neutral: 1 });
  });
  it('no hace consultas para un equipo vacío', () => {
    const getDefenseForTypes = vi.fn(() => of([]));
    new TeamAnalysisService({ getDefenseForTypes } as unknown as PokemonInsightsService).analyze([]).subscribe(rows => expect(rows).toEqual([]));
    expect(getDefenseForTypes).not.toHaveBeenCalled();
  });
  it('cancela el análisis anterior cuando cambian integrantes o se cierra la sección', async () => {
    localStorage.clear();
    const pending = new Subject<never[]>(); const newer = new Subject<never[]>();
    const analyze = vi.fn().mockReturnValueOnce(pending).mockReturnValueOnce(newer);
    TestBed.configureTestingModule({ imports: [TeamAnalysisComponent], providers: [{ provide: TeamAnalysisService, useValue: { analyze } }] });
    const team = TestBed.inject(TeamService); team.add(member(1));
    const fixture = TestBed.createComponent(TeamAnalysisComponent);
    await fixture.whenStable(); expect(analyze).not.toHaveBeenCalled();
    fixture.componentInstance.expanded.set(true); await fixture.whenStable(); expect(pending.observed).toBe(true);
    team.add(member(2)); await fixture.whenStable(); expect(pending.observed).toBe(false); expect(newer.observed).toBe(true);
    fixture.componentInstance.expanded.set(false); await fixture.whenStable(); expect(newer.observed).toBe(false);
    fixture.destroy(); localStorage.clear();
  });
});
