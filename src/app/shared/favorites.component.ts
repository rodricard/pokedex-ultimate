import { Component, computed, signal } from '@angular/core';
import { IonSearchbar, IonSelect, IonSelectOption, IonGrid, IonRow, IonCol } from '@ionic/angular';
import { FavoritesService } from '../services/favorites.service';
import { PokemonCardComponent } from './pokemon-card.component';
import { typeLabel } from './type-theme';

@Component({
  selector: 'app-favorites', standalone: true,
  imports: [IonSearchbar, IonSelect, IonSelectOption, IonGrid, IonRow, IonCol, PokemonCardComponent],
  template: `
    <details class="favorites" (toggle)="expanded.set($any($event.target).open)">
      <summary>Mis favoritos <span>{{ favorites.members().length }} / 200</span></summary>
      @if (expanded()) {
        <p>Tu colección personal, independiente del equipo y de los filtros del catálogo. Marcá el corazón de cualquier tarjeta para agregar o quitar un favorito.</p>
        @if (favorites.error()) { <p role="alert">{{ favorites.error() }}</p> }
        @if (favorites.members().length) {
          <div class="filters">
            <ion-searchbar aria-label="Buscar en favoritos" placeholder="Nombre o número" [value]="query()" (ionInput)="query.set($event.detail.value ?? '')" />
            <ion-select label="Tipo favorito" labelPlacement="stacked" [value]="type()" (ionChange)="type.set($event.detail.value)" cancelText="Cancelar" okText="Aplicar">
              <ion-select-option value="">Todos los tipos</ion-select-option>
              @for (item of types(); track item) { <ion-select-option [value]="item">{{ typeLabel(item) }}</ion-select-option> }
            </ion-select>
          </div>
          <p role="status">{{ filtered().length }} favoritos encontrados</p>
          <ion-grid><ion-row>@for (item of filtered(); track item.id) {
            <ion-col size="6" size-md="4" size-lg="3"><app-pokemon-card [pokemon]="item" /></ion-col>
          } @empty { <p>No hay favoritos que coincidan. Probá otro nombre o tipo.</p> }</ion-row></ion-grid>
        } @else { <p>Todavía no marcaste favoritos. Buscá un Pokémon y tocá su corazón.</p> }
      }
    </details>
  `,
  styles: [`
    .favorites { margin: 20px 0; border: 1px solid var(--app-border); border-radius: 18px; padding: 16px; background: var(--ion-card-background); }
    summary { cursor: pointer; font-weight: 700; padding: 4px 0; } summary span { font-size: .85rem; margin-left: 8px; }
    summary:focus-visible { outline: 2px solid var(--ion-color-primary); outline-offset: 3px; }
    p { font-size: .9rem; color: var(--app-muted); line-height: 1.6; } [role=alert] { color: var(--ion-color-danger); }
    .filters { display: flex; flex-wrap: wrap; gap: 12px; align-items: center; } ion-searchbar { flex: 1 1 220px; padding: 0; }
    ion-select { flex: 1 1 180px; } ion-grid { padding: 0; margin: 0 -8px; }
    @media(max-width: 380px) { .favorites { padding: 10px; } }
  `],
})
export class FavoritesComponent {
  readonly expanded = signal(false); readonly query = signal(''); readonly type = signal('');
  readonly typeLabel = typeLabel;
  readonly types = computed(() => [...new Set(this.favorites.members().flatMap(item => item.types))].sort());
  readonly filtered = computed(() => {
    const term = this.query().trim().toLowerCase().replace(/^#/, '');
    return this.favorites.members().filter(item => (!this.type() || item.types.includes(this.type()))
      && (/^\d+$/.test(term) ? item.id === Number(term) : item.name.includes(term)));
  });
  constructor(public readonly favorites: FavoritesService) {}
}
