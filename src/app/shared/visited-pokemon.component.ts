import { Component, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { AlertController, IonButton } from '@ionic/angular';
import { Capacitor } from '@capacitor/core';
import { VisitedPokemonService } from '../services/visited-pokemon.service';
import { PokemonActionsService } from './pokemon-actions.service';
import { displayName } from './type-theme';
@Component({
  selector: 'app-visited-pokemon', standalone: true, imports: [DatePipe, IonButton],
  template: `<details class="visited"><summary>Fichas básicas guardadas ({{ visited.entries().length }} / 30)</summary>
    <p>Guardamos las últimas 30 fichas: tipos, medidas, habilidades por nombre y estadísticas. {{ native ? 'En la APK podés volver a abrirlas incluso sin Internet.' : 'En la web podés consultarlas mientras la aplicación siga abierta; el inicio sin conexión no está garantizado.' }} Las imágenes y las secciones adicionales necesitan Internet.</p>
    <p>{{ visited.sizeKiB() }} KiB de datos aproximados. Quitar estas copias no cambia tu equipo ni tus favoritos.</p>
    @if (visited.error()) { <p role="alert">{{ visited.error() }}</p> }
    <ul>@for (entry of visited.entries(); track entry.pokemon.id) { <li><ion-button fill="clear" (click)="actions.openDetails(entry.pokemon.id)">{{ displayName(entry.pokemon.name) }}</ion-button><small>Guardada: {{ entry.savedAt | date:'dd/MM/yyyy HH:mm' }}</small><ion-button fill="clear" color="danger" [attr.aria-label]="'Quitar copia de ' + displayName(entry.pokemon.name)" (click)="remove(entry.pokemon.id)">Quitar copia</ion-button></li> } @empty { <li>Abrí una ficha para guardar sus datos básicos.</li> }</ul>
    @if (visited.entries().length || visited.error()) { <ion-button fill="outline" color="danger" (click)="confirmClear()">Borrar fichas guardadas</ion-button> }
    <p role="status">{{ message() }}</p>
  </details>`,
  styles: [`.visited { padding: 16px; margin: 20px 0; border: 1px solid var(--ion-color-light-shade); border-radius: 16px; background: var(--ion-card-background); } summary { cursor: pointer; font-weight: 700; } summary:focus-visible { outline: 2px solid var(--ion-color-primary); } p, small { font-size: .85rem; line-height: 1.6; color: var(--ion-color-medium-shade); } ul { padding: 0; list-style: none; } li { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; }`],
})
export class VisitedPokemonComponent {
  readonly displayName = displayName;
  readonly native = Capacitor.isNativePlatform();
  readonly message = signal('');
  constructor(public readonly visited: VisitedPokemonService, public readonly actions: PokemonActionsService, private readonly alerts: AlertController) {
    // Después de recargar, preparar el código del modal mientras todavía hay conexión.
    if (visited.entries().length && navigator.onLine) void actions.prepareDetails().catch(() => undefined);
  }
  async remove(id: number): Promise<void> {
    const alert = await this.alerts.create({
      header: '¿Quitar esta copia?',
      message: 'Para volver a guardar esta ficha tendrás que abrirla con conexión. Tu equipo y tus favoritos se conservarán.',
      buttons: [{ text: 'Cancelar', role: 'cancel' }, {
        text: 'Quitar copia', role: 'destructive', handler: () => {
          const removed = this.visited.remove(id);
          this.message.set(removed ? 'Copia eliminada.' : '');
          return removed;
        },
      }],
    });
    await alert.present();
  }
  async confirmClear(): Promise<void> {
    const alert = await this.alerts.create({
      header: '¿Borrar las fichas guardadas?',
      message: 'Se eliminarán las copias para consultar sin conexión. Tu equipo y tus favoritos se conservarán.',
      buttons: [{ text: 'Cancelar', role: 'cancel' }, {
        text: 'Borrar fichas', role: 'destructive', handler: () => {
          const cleared = this.visited.clear();
          this.message.set(cleared ? 'Fichas guardadas eliminadas.' : '');
          return cleared;
        },
      }],
    });
    await alert.present();
  }
}
