import { Component, computed, effect, signal } from '@angular/core';
import { IonBadge, IonButton, IonSpinner } from '@ionic/angular';
import { TeamService } from '../services/team.service';
import { TeamAnalysisService, TeamDefenseRow } from '../services/team-analysis.service';
import { displayName, typeColor, typeLabel } from './type-theme';

@Component({
  selector: 'app-team-analysis', standalone: true, imports: [IonBadge, IonButton, IonSpinner],
  template: `
    <details class="analysis" (toggle)="expanded.set($any($event.target).open)">
      <summary>Análisis defensivo del equipo</summary>
      @if (expanded()) {
        <p>Daño recibido según los tipos actuales. No incluye habilidades, objetos, teracristalización ni reglas de juegos anteriores.</p>
        @if (!team.members().length) { <p>Agregá integrantes para analizar tu equipo.</p> }
        @if (loading()) { <p role="status"><ion-spinner /> Analizando los tipos del equipo…</p> }
        @if (error()) { <p role="alert">{{ error() }}</p><ion-button fill="outline" (click)="retry.update(increment)">Reintentar análisis</ion-button> }
        @if (!loading() && !error() && team.members().length) {
          <h3>Debilidades compartidas</h3>
          @for (row of shared(); track row.type) {
            <p class="shared-weakness"><strong>{{ row.weak.length }} de {{ team.members().length }} integrantes</strong> son débiles a {{ typeLabel(row.type) }}.</p>
          } @empty { <p>No hay debilidades de tipo compartidas por dos o más integrantes.</p> }
          <p>Solo se muestran tipos con alguna debilidad, resistencia o inmunidad en el equipo. Abrí cada tipo para ver los integrantes.</p>
          <div class="defense-rows">
            @for (row of rows(); track row.type) {
              <details class="defense-row">
                <summary><ion-badge [style.background]="typeColor(row.type)">{{ typeLabel(row.type) }}</ion-badge><span>{{ row.weak.length }} débiles · {{ row.resistant.length }} resistentes · {{ row.immune.length }} inmunes</span></summary>
                <p><strong>Débiles (×2 o ×4):</strong> {{ names(row.weak) }}</p>
                @if (row.severe.length) { <p><strong>Debilidad ×4:</strong> {{ names(row.severe) }}</p> }
                <p><strong>Resistentes (×0.5 o ×0.25):</strong> {{ names(row.resistant) }}</p>
                <p><strong>Inmunes (×0):</strong> {{ names(row.immune) }}</p>
                <p>Daño normal (×1): {{ row.neutral }} integrantes.</p>
              </details>
            }
          </div>
        }
      }
    </details>
  `,
  styles: [`
    .analysis { margin: 24px 0; padding: 20px; border: 1px solid var(--app-border); border-radius: 18px; background: var(--ion-card-background); }
    summary { cursor: pointer; font-weight: 700; line-height: 1.6; } summary:focus-visible { outline: 2px solid var(--ion-color-primary); outline-offset: 3px; }
    p { color: var(--app-muted); font-size: .9rem; line-height: 1.6; } h3 { font-size: 1rem; } .shared-weakness { color: var(--ion-text-color); }
    [role=alert] { color: var(--ion-color-danger); } ion-spinner { width: 20px; height: 20px; vertical-align: middle; }
    .defense-row { border-top: 1px solid var(--app-border); padding: 12px 0; } .defense-row summary span { display: block; font-size: .8rem; font-weight: 500; margin-top: 6px; }
    ion-badge { padding: 6px 10px; vertical-align: middle; } .defense-row p { margin: 8px 0; overflow-wrap: anywhere; }
  `],
})
export class TeamAnalysisComponent {
  readonly expanded = signal(false); readonly retry = signal(0);
  readonly loading = signal(false); readonly error = signal(''); readonly rows = signal<TeamDefenseRow[]>([]);
  readonly shared = computed(() => this.rows().filter(row => row.weak.length >= 2));
  readonly typeLabel = typeLabel; readonly typeColor = typeColor;
  readonly increment = (value: number): number => value + 1;
  constructor(public readonly team: TeamService, private readonly analysis: TeamAnalysisService) {
    effect(onCleanup => {
      const members = this.team.members(); const expanded = this.expanded(); this.retry();
      this.rows.set([]); this.error.set(''); this.loading.set(false);
      if (!expanded || !members.length) return;
      this.loading.set(true);
      const request = this.analysis.analyze(members).subscribe({
        next: rows => { this.rows.set(rows); this.loading.set(false); },
        error: () => { this.error.set('No pudimos completar el análisis. Revisá tu conexión y reintentá.'); this.loading.set(false); },
      });
      onCleanup(() => request.unsubscribe());
    });
  }
  names(values: string[]): string { return values.length ? values.map(displayName).join(', ') : 'Ninguno'; }
}
