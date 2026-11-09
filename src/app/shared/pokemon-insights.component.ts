import { Component, EventEmitter, Input, OnChanges, OnDestroy, Output, signal } from '@angular/core';
import { IonBadge, IonButton, IonSpinner } from '@ionic/angular';
import { Subscription } from 'rxjs';
import { Pokemon } from '../models/pokemon.model';
import { DefenseEntry, EvolutionStage, PokemonInsightsService } from '../services/pokemon-insights.service';
import { displayName, typeColor, typeLabel } from './type-theme';

@Component({
  selector: 'app-pokemon-insights', standalone: true,
  imports: [IonBadge, IonButton, IonSpinner],
  template: `
    <section aria-labelledby="defense-title">
      <h2 id="defense-title">Debilidades y resistencias</h2>
      <p>Daño recibido según los tipos actuales. No incluye habilidades, objetos ni reglas de juegos anteriores.</p>
      @if (defenseLoading()) { <ion-spinner aria-label="Cargando afinidades de tipos" /> }
      @if (defenseError()) { <p role="alert">{{ defenseError() }}</p><ion-button fill="outline" (click)="loadDefense()">Reintentar tipos</ion-button> }
      @if (!defenseLoading() && !defenseError()) {
        @for (group of groups; track group.label) {
          <h3>{{ group.label }}</h3><div class="badges">
            @for (entry of entries(group.kind); track entry.type) {
              <ion-badge [style.background]="typeColor(entry.type)">{{ typeLabel(entry.type) }} ×{{ entry.multiplier }}</ion-badge>
            } @empty { <span>Ninguna por sus tipos.</span> }
          </div>
        }
      }
    </section>
    <section aria-labelledby="evolution-title">
      <h2 id="evolution-title">Cadena de evolución</h2>
      <p>Condiciones registradas en PokéAPI; pueden variar según el juego. Las fichas muestran la variedad predeterminada de cada especie.</p>
      @if (evolutionLoading()) { <ion-spinner aria-label="Cargando evoluciones" /> }
      @if (evolutionError()) { <p role="alert">{{ evolutionError() }}</p><ion-button fill="outline" (click)="loadEvolution()">Reintentar evoluciones</ion-button> }
      @if (stages().length === 1) { <p>Esta especie no tiene evoluciones registradas.</p> }
      <ul class="evolutions">
        @for (stage of stages(); track stage.name) {
          <li>
            <strong>{{ displayName(stage.name) }}</strong>
            <p>{{ stage.parent ? 'Evoluciona de ' + displayName(stage.parent) : 'Forma inicial' }}</p>
            @if (stage.parent) {
              <details><summary>Ver condiciones{{ stage.methods.length > 1 ? ' alternativas' : '' }}</summary>
                <ul>@for (method of stage.methods; track method) { <li>{{ method }}</li> } @empty { <li>Condiciones no especificadas.</li> }</ul>
              </details>
            }
            <ion-button size="small" fill="outline" [disabled]="navigating || stage.name === pokemon.species?.name || stage.name === pokemon.name" (click)="selectSpecies.emit(stage.name)" [attr.aria-label]="'Ver ficha de ' + displayName(stage.name)">Ver ficha</ion-button>
          </li>
        }
      </ul>
    </section>
  `,
  styles: [`
    :host { display: block; } section { margin-top: 28px; } h2 { font-size: 1.15rem; font-weight: 750; }
    h3 { font-size: .95rem; margin: 16px 0 8px; } p, summary, li { line-height: 1.5; }
    p { color: var(--ion-color-medium-shade); font-size: .9rem; } .badges { display: flex; flex-wrap: wrap; gap: 8px; }
    ion-badge { padding: 7px 10px; } .evolutions { list-style: none; padding: 0; display: grid; gap: 12px; }
    .evolutions > li { border: 1px solid var(--ion-color-light-shade); border-radius: 14px; padding: 14px; }
    .evolutions p { margin: 4px 0; } summary { cursor: pointer; padding: 8px 0; }
    summary:focus-visible { outline: 2px solid var(--ion-color-primary); outline-offset: 3px; }
    details ul { padding-left: 20px; font-size: .88rem; overflow-wrap: anywhere; } details li + li { margin-top: 8px; }
  `],
})
export class PokemonInsightsComponent implements OnChanges, OnDestroy {
  @Input({ required: true }) pokemon!: Pokemon;
  @Input() navigating = false;
  @Output() selectSpecies = new EventEmitter<string>();
  readonly defense = signal<DefenseEntry[]>([]);
  readonly stages = signal<EvolutionStage[]>([]);
  readonly defenseLoading = signal(false); readonly evolutionLoading = signal(false);
  readonly defenseError = signal(''); readonly evolutionError = signal('');
  readonly displayName = displayName; readonly typeColor = typeColor; readonly typeLabel = typeLabel;
  readonly groups = [{ label: 'Débil frente a', kind: 'weak' }, { label: 'Resistente frente a', kind: 'resist' }, { label: 'Inmune frente a', kind: 'immune' }];
  private defenseRequest?: Subscription; private evolutionRequest?: Subscription;
  private currentPokemon?: Pokemon;
  constructor(private readonly insights: PokemonInsightsService) {}
  ngOnChanges(): void {
    if (this.currentPokemon === this.pokemon) return;
    this.currentPokemon = this.pokemon; this.loadDefense(); this.loadEvolution();
  }
  entries(kind: string): DefenseEntry[] {
    return this.defense().filter(entry => kind === 'weak' ? entry.multiplier > 1 : kind === 'immune' ? entry.multiplier === 0 : entry.multiplier > 0 && entry.multiplier < 1);
  }
  loadDefense(): void {
    this.defenseRequest?.unsubscribe(); this.defense.set([]); this.defenseError.set(''); this.defenseLoading.set(true);
    this.defenseRequest = this.insights.getDefense(this.pokemon).subscribe({
      next: entries => { this.defense.set(entries); this.defenseLoading.set(false); },
      error: () => { this.defenseError.set('No pudimos cargar las relaciones de tipos.'); this.defenseLoading.set(false); },
    });
  }
  loadEvolution(): void {
    this.evolutionRequest?.unsubscribe(); this.stages.set([]); this.evolutionError.set(''); this.evolutionLoading.set(true);
    this.evolutionRequest = this.insights.getEvolution(this.pokemon).subscribe({
      next: stages => { this.stages.set(stages); this.evolutionLoading.set(false); },
      error: () => { this.evolutionError.set('No pudimos cargar la cadena de evolución.'); this.evolutionLoading.set(false); },
    });
  }
  ngOnDestroy(): void { this.defenseRequest?.unsubscribe(); this.evolutionRequest?.unsubscribe(); }
}
