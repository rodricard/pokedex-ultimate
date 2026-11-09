import { Component, Input } from '@angular/core';
import { IonButton, IonIcon } from '@ionic/angular';
import { addIcons } from 'ionicons';
import { heart, heartOutline } from 'ionicons/icons';
import { PokemonSummary } from '../models/pokemon.model';
import { FavoritesService } from '../services/favorites.service';
import { PokemonActionsService } from './pokemon-actions.service';

@Component({
  selector: 'app-favorite-button', standalone: true, imports: [IonButton, IonIcon],
  template: `<ion-button class="favorite-button" fill="clear" (click)="toggle()" [attr.aria-pressed]="favorites.contains(pokemon.id)" [attr.aria-label]="(favorites.contains(pokemon.id) ? 'Quitar de favoritos a ' : 'Marcar como favorito a ') + pokemon.name"><ion-icon slot="icon-only" [name]="favorites.contains(pokemon.id) ? 'heart' : 'heart-outline'" aria-hidden="true" /></ion-button>`,
  styles: [`ion-button { margin: 0; width: 44px; height: 44px; --padding-start: 8px; --padding-end: 8px; --border-radius: 50%; --background: #ffffffed; } ion-icon { font-size: 21px; }`],
})
export class FavoriteButtonComponent {
  @Input({ required: true }) pokemon!: PokemonSummary;
  constructor(public readonly favorites: FavoritesService, private readonly actions: PokemonActionsService) { addIcons({ heart, heartOutline }); }
  toggle(): void { if (!this.favorites.toggle(this.pokemon)) void this.actions.notify(this.favorites.error()); }
}
