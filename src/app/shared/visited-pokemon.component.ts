import { Component } from '@angular/core';
import { DatePipe } from '@angular/common';
import { IonButton } from '@ionic/angular';
import { VisitedPokemonService } from '../services/visited-pokemon.service';
import { PokemonActionsService } from './pokemon-actions.service';
import { displayName } from './type-theme';
@Component({
  selector: 'app-visited-pokemon', standalone: true, imports: [DatePipe, IonButton],
  template: `<details class="visited"><summary>Fichas básicas guardadas ({{ visited.entries().length }} / 30)</summary>
    <p>Guardamos las últimas fichas que abriste: tipos, medidas, habilidades por nombre y estadísticas. Podés consultarlas sin conexión mientras la aplicación siga abierta. Las imágenes y las secciones adicionales necesitan Internet; el inicio de la web sin conexión no está garantizado.</p>
    @if (visited.error()) { <p role="alert">{{ visited.error() }}</p> }
    <ul>@for (entry of visited.entries(); track entry.pokemon.id) { <li><ion-button fill="clear" (click)="actions.openDetails(entry.pokemon.id)">{{ displayName(entry.pokemon.name) }}</ion-button><small>Guardada: {{ entry.savedAt | date:'dd/MM/yyyy HH:mm' }}</small></li> } @empty { <li>Abrí una ficha para guardar sus datos básicos.</li> }</ul>
  </details>`,
  styles: [`.visited { padding: 16px; margin: 20px 0; border: 1px solid var(--ion-color-light-shade); border-radius: 16px; background: var(--ion-card-background); } summary { cursor: pointer; font-weight: 700; } summary:focus-visible { outline: 2px solid var(--ion-color-primary); } p, small { font-size: .85rem; line-height: 1.6; color: var(--ion-color-medium-shade); } ul { padding: 0; list-style: none; } li { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; }`],
})
export class VisitedPokemonComponent {
  readonly displayName = displayName;
  constructor(public readonly visited: VisitedPokemonService, public readonly actions: PokemonActionsService) {
    // Después de recargar, preparar el código del modal mientras todavía hay conexión.
    if (visited.entries().length && navigator.onLine) void actions.prepareDetails().catch(() => undefined);
  }
}
