import { Component, Input } from '@angular/core';
import { IonBadge, IonButton, IonCard, IonIcon } from '@ionic/angular';
import { addIcons } from 'ionicons';
import { addOutline, checkmarkOutline, removeOutline, arrowForwardOutline } from 'ionicons/icons';
import { PokemonSummary } from '../models/pokemon.model';
import { FavoriteButtonComponent } from './favorite-button.component';
import { TeamService } from '../services/team.service';
import { PokemonActionsService } from './pokemon-actions.service';
import { dexNumber, displayName, typeColor, typeLabel, typeTint } from './type-theme';

@Component({
  selector: 'app-pokemon-card', standalone: true,
  imports: [FavoriteButtonComponent, IonBadge, IonButton, IonCard, IonIcon],
  templateUrl: './pokemon-card.component.html', styleUrl: './pokemon-card.component.scss',
})
export class PokemonCardComponent {
  @Input({ required: true }) pokemon!: PokemonSummary;
  @Input() teamMode = false;
  readonly typeLabel = typeLabel; readonly typeColor = typeColor;
  readonly typeTint = typeTint; readonly dexNumber = dexNumber; readonly displayName = displayName;
  constructor(public team: TeamService, public actions: PokemonActionsService) {
    addIcons({ addOutline, checkmarkOutline, removeOutline, arrowForwardOutline });
  }
  imageError(event: Event): void {
    const image = event.target as HTMLImageElement;
    if (image.getAttribute('src') === 'assets/pokemon-placeholder.svg') return;
    image.onerror = null;
    image.src = 'assets/pokemon-placeholder.svg';
  }
}
