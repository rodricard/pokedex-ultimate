import { Component, EventEmitter, Input, OnChanges, OnDestroy, Output, computed, signal } from '@angular/core';
import { IonButton, IonSelect, IonSelectOption, IonSpinner, IonBadge } from '@ionic/angular';
import { Subscription } from 'rxjs';
import { Pokemon } from '../models/pokemon.model';
import { LearnMove, MoveInfo, PokemonResearchService, SpeciesInfo, learnset } from '../services/pokemon-research.service';
import { displayName, typeLabel, typeColor } from './type-theme';

@Component({
  selector: 'app-pokemon-research', standalone: true, imports: [IonButton, IonSelect, IonSelectOption, IonSpinner, IonBadge],
  template: `
    <section class="species-info">
      <h2>Sobre esta especie</h2>
      @if (speciesLoading()) { <ion-spinner aria-label="Cargando especie" /> }
      @if (speciesError()) { <p role="alert">{{ speciesError() }}</p><ion-button fill="outline" (click)="loadSpecies()">Reintentar especie</ion-button> }
      @if (info(); as species) {
        <p><strong>{{ species.category }}</strong></p>
        @if (species.descriptions.length) {
          <ion-select class="description-version" label="Descripción del juego" labelPlacement="stacked" [value]="descriptionIndex()" (ionChange)="descriptionIndex.set($event.detail.value)" cancelText="Cancelar" okText="Aplicar">
            @for (entry of species.descriptions; track $index) { <ion-select-option [value]="$index">{{ displayName(entry.version) }}</ion-select-option> }
          </ion-select>
          @if (species.descriptions[descriptionIndex()]; as description) { <p class="species-description" [attr.lang]="description.language">{{ description.text }}</p>@if (description.language !== 'es') { <p>Descripción en inglés: no hay traducción española disponible.</p> } }
        } @else { <p>No hay descripción disponible en español o inglés.</p> }
        @if (species.varieties.length > 1) {
          <ion-select class="variety-select" label="Variedad de esta especie" labelPlacement="stacked" [value]="pokemon.name" [disabled]="navigating" (ionChange)="selectVariety.emit($event.detail.value)" cancelText="Cancelar" okText="Abrir">
            @for (name of species.varieties; track name) { <ion-select-option [value]="name">{{ displayName(name) }}</ion-select-option> }
          </ion-select><p>Las variedades pueden cambiar tipos y estadísticas; no todas están disponibles en todos los juegos.</p>
        }
      }
    </section>
    <details class="moves-section" (toggle)="toggleMoves($any($event.target).open)">
      <summary>Movimientos por juego</summary>
      @if (expanded()) {
        @if (versions().length) {
          <ion-select class="move-version" label="Juego de aprendizaje" labelPlacement="stacked" [value]="version()" (ionChange)="version.set($event.detail.value); method.set(''); resetMoves()" cancelText="Cancelar" okText="Aplicar">
            @for (item of versions(); track item) { <ion-select-option [value]="item">{{ displayName(item) }}</ion-select-option> }
          </ion-select>
          <ion-select class="move-method" label="Método de aprendizaje" labelPlacement="stacked" [value]="method()" (ionChange)="method.set($event.detail.value); resetMoves()" cancelText="Cancelar" okText="Aplicar">
            <ion-select-option value="">Todos los métodos</ion-select-option>
            @for (item of methods(); track item) { <ion-select-option [value]="item">{{ methodLabel(item) }}</ion-select-option> }
          </ion-select>
          <p>El juego filtra cómo se aprende el movimiento. Tipo, categoría, potencia, precisión y PP son los valores actuales de PokéAPI, no una reconstrucción histórica. «—» indica que no hay un valor numérico aplicable o disponible.</p>
          @if (movesLoading()) { <p role="status"><ion-spinner /> Cargando movimientos…</p> }
          @if (movesError()) { <p role="alert">{{ movesError() }}</p><ion-button fill="outline" (click)="loadMoves()">Reintentar movimientos</ion-button> }
          <p role="status">{{ moveInfo().length }} de {{ selectedNames().length }} movimientos</p>
          <ul class="move-list">
            @for (move of moveInfo(); track move.name) {
              <li><h3>{{ move.label }}</h3><ion-badge [style.background]="typeColor(move.type)">{{ typeLabel(move.type) }}</ion-badge> <span>{{ categoryLabel(move.category) }}</span>
                <p>Potencia: {{ move.power ?? '—' }} · Precisión: {{ move.accuracy === null ? '—' : move.accuracy + '%' }} · PP: {{ move.pp ?? '—' }}</p>
                @for (entry of learning(move.name); track $index) { <p>{{ methodLabel(entry.method) }}{{ entry.method === 'level-up' ? ' · Nivel ' + entry.level : '' }}</p> }
              </li>
            }
          </ul>
          @if (!movesLoading() && !movesError() && moveInfo().length < selectedNames().length) { <ion-button class="more-moves" fill="outline" (click)="limit += 12; loadMoves()">Ver más movimientos</ion-button> }
          @if (!selectedNames().length) { <p>No hay movimientos registrados con ese filtro.</p> }
        } @else { <p>No hay datos de aprendizaje disponibles para esta variedad.</p> }
      }
    </details>
  `,
  styles: [`:host { display: block; } section, .moves-section { margin-top: 24px; } h2 { font-size: 1.15rem; } summary { cursor: pointer; font-size: 1.1rem; font-weight: 700; padding: 12px 0; } p { font-size: .9rem; line-height: 1.6; color: var(--ion-color-medium-shade); } ion-select { margin: 12px 0; border-bottom: 1px solid var(--ion-color-light-shade); } ul { list-style: none; padding: 0; } li { padding: 14px 0; border-top: 1px solid var(--ion-color-light-shade); } h3 { font-size: 1rem; margin: 0 0 8px; } li p { margin: 8px 0; } li span { font-size: .85rem; } ion-badge { padding: 6px 8px; } summary:focus-visible { outline: 2px solid var(--ion-color-primary); }`],
})
export class PokemonResearchComponent implements OnChanges, OnDestroy {
  @Input({ required: true }) pokemon!: Pokemon; @Input() navigating = false;
  @Output() selectVariety = new EventEmitter<string>();
  readonly info = signal<SpeciesInfo | null>(null); readonly speciesLoading = signal(false); readonly speciesError = signal(''); readonly descriptionIndex = signal(0);
  readonly entries = signal<LearnMove[]>([]); readonly version = signal(''); readonly method = signal(''); readonly expanded = signal(false);
  readonly moveInfo = signal<MoveInfo[]>([]); readonly movesLoading = signal(false); readonly movesError = signal('');
  readonly versions = computed(() => [...new Set([...this.entries()].sort((a, b) => b.versionId - a.versionId).map(entry => entry.version))]);
  readonly methods = computed(() => [...new Set(this.entries().filter(entry => entry.version === this.version()).map(entry => entry.method))]);
  readonly selected = computed(() => this.entries().filter(entry => entry.version === this.version() && (!this.method() || entry.method === this.method())));
  readonly selectedNames = computed(() => [...new Set([...this.selected()].sort((a, b) => a.level - b.level || a.name.localeCompare(b.name)).map(entry => entry.name))]);
  readonly displayName = displayName; readonly typeLabel = typeLabel; readonly typeColor = typeColor;
  limit = 12; private speciesRequest?: Subscription; private movesRequest?: Subscription; private current?: Pokemon;
  constructor(private readonly research: PokemonResearchService) {}
  ngOnChanges(): void {
    if (this.current === this.pokemon) return; this.current = this.pokemon;
    this.entries.set(learnset(this.pokemon)); this.version.set(this.versions()[0] ?? ''); this.method.set(''); this.loadSpecies(); this.resetMoves();
  }
  loadSpecies(): void {
    this.speciesRequest?.unsubscribe(); this.info.set(null); this.speciesError.set(''); this.speciesLoading.set(true);
    this.speciesRequest = this.research.species(this.pokemon).subscribe({ next: info => { this.info.set(info); this.descriptionIndex.set(Math.max(0, info.descriptions.length - 1)); this.speciesLoading.set(false); }, error: () => { this.speciesError.set('No pudimos cargar la información de la especie.'); this.speciesLoading.set(false); } });
  }
  toggleMoves(open: boolean): void { this.expanded.set(open); if (open) this.loadMoves(); else { this.movesRequest?.unsubscribe(); this.movesLoading.set(false); } }
  resetMoves(): void { this.limit = 12; this.moveInfo.set([]); this.movesRequest?.unsubscribe(); if (this.expanded()) this.loadMoves(); }
  loadMoves(): void {
    this.movesRequest?.unsubscribe(); this.movesError.set(''); this.movesLoading.set(true);
    this.movesRequest = this.research.moves(this.selectedNames().slice(0, this.limit)).subscribe({ next: moves => { this.moveInfo.set(moves); this.movesLoading.set(false); }, error: () => { this.movesError.set('No pudimos cargar los movimientos. Revisá tu conexión.'); this.movesLoading.set(false); } });
  }
  learning(name: string): LearnMove[] { return this.selected().filter(entry => entry.name === name); }
  methodLabel(name: string): string { return ({ 'level-up': 'Por nivel', machine: 'Máquina', egg: 'Crianza', tutor: 'Tutor', 'form-change': 'Cambio de forma' } as Record<string, string>)[name] ?? displayName(name); }
  categoryLabel(name: string): string { return ({ physical: 'Físico', special: 'Especial', status: 'Estado' } as Record<string, string>)[name] ?? name; }
  ngOnDestroy(): void { this.speciesRequest?.unsubscribe(); this.movesRequest?.unsubscribe(); }
}
