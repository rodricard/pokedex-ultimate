import { Injectable } from '@angular/core';
import { Observable, from, map, mergeMap, toArray } from 'rxjs';
import { PokemonSummary } from '../models/pokemon.model';
import { DefenseEntry, PokemonInsightsService } from './pokemon-insights.service';

export interface MemberDefense { member: PokemonSummary; defense: DefenseEntry[] }
export interface TeamDefenseRow { type: string; weak: string[]; severe: string[]; resistant: string[]; immune: string[]; neutral: number }
export function aggregateDefense(members: MemberDefense[]): TeamDefenseRow[] {
  const types = [...new Set(members.flatMap(item => item.defense.map(entry => entry.type)))];
  return types.map(type => {
    const row: TeamDefenseRow = { type, weak: [], severe: [], resistant: [], immune: [], neutral: 0 };
    for (const item of members) {
      const multiplier = item.defense.find(entry => entry.type === type)?.multiplier ?? 1;
      if (multiplier > 1) row.weak.push(item.member.name);
      if (multiplier >= 4) row.severe.push(item.member.name);
      if (multiplier > 0 && multiplier < 1) row.resistant.push(item.member.name);
      if (multiplier === 0) row.immune.push(item.member.name);
      if (multiplier === 1) row.neutral++;
    }
    return row;
  }).sort((a, b) => b.weak.length - a.weak.length || b.severe.length - a.severe.length || a.type.localeCompare(b.type));
}
@Injectable({ providedIn: 'root' })
export class TeamAnalysisService {
  constructor(private readonly insights: PokemonInsightsService) {}
  analyze(members: readonly PokemonSummary[]): Observable<TeamDefenseRow[]> {
    return from(members.map((member, index) => ({ member, index }))).pipe(
      mergeMap(({ member, index }) => this.insights.getDefenseForTypes(member.types).pipe(map(defense => ({ member, defense, index }))), 3),
      toArray(), map(results => aggregateDefense(results.sort((a, b) => a.index - b.index))),
    );
  }
}
