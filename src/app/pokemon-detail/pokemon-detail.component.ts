import { Component, DestroyRef, Input, OnInit, computed, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AbilityInfoComponent } from '../shared/ability-info.component';
import { PokemonInsightsComponent } from '../shared/pokemon-insights.component';
import { DecimalPipe } from '@angular/common';
import { IonHeader, IonToolbar, IonTitle, IonButtons, IonButton, IonContent, IonIcon, IonBadge, IonSpinner, IonProgressBar, ModalController } from '@ionic/angular';
import { addIcons } from 'ionicons';
import { closeOutline, addOutline, removeOutline } from 'ionicons/icons';
import { Pokemon, toSummary } from '../models/pokemon.model';
import { PokemonService } from '../services/pokemon.service';
import { TeamService } from '../services/team.service';
import { PokemonActionsService } from '../shared/pokemon-actions.service';
import { dexNumber, displayName, typeColor, typeLabel, typeTint } from '../shared/type-theme';

@Component({
  selector: 'app-pokemon-detail', standalone: true,
  imports: [PokemonInsightsComponent, AbilityInfoComponent, DecimalPipe, IonHeader, IonToolbar, IonTitle, IonButtons, IonButton, IonContent, IonIcon, IonBadge, IonSpinner, IonProgressBar],
  templateUrl: './pokemon-detail.component.html', styleUrl: './pokemon-detail.component.scss',
})
export class PokemonDetailComponent implements OnInit {
  @Input({ required: true }) pokemonId!: number;
  readonly pokemon = signal<Pokemon | null>(null);
  readonly summary = computed(() => this.pokemon() ? toSummary(this.pokemon()!) : null);
  readonly loading = signal(false);
  readonly error = signal('');
  readonly navigating = signal(false);
  readonly navigationError = signal('');
  readonly typeLabel = typeLabel; readonly typeColor = typeColor; readonly typeTint = typeTint;
  readonly dexNumber = dexNumber; readonly displayName = displayName;
  readonly statLabels: Record<string, string> = { hp: 'HP · Vida', attack: 'Ataque', defense: 'Defensa', 'special-attack': 'Ataque especial', 'special-defense': 'Defensa especial', speed: 'Velocidad' };
  constructor(private api: PokemonService, public team: TeamService, public actions: PokemonActionsService, private modalController: ModalController, private destroyRef: DestroyRef) {
    addIcons({ closeOutline, addOutline, removeOutline });
  }
  ngOnInit(): void { this.load(); }
  load(): void {
    this.loading.set(true); this.error.set('');
    this.api.getPokemon(this.pokemonId).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: pokemon => { this.pokemon.set(pokemon); this.loading.set(false); },
      error: () => { this.error.set('No pudimos cargar los detalles. Revisá tu conexión e intentá otra vez.'); this.loading.set(false); },
    });
  }
  close(): void { void this.modalController.dismiss(); }
  openSpecies(name: string): void {
    if (this.navigating()) return;
    this.navigating.set(true); this.navigationError.set('');
    this.api.getDefaultPokemon(name).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: pokemon => { this.pokemonId = pokemon.id; this.pokemon.set(pokemon); this.navigating.set(false); },
      error: () => { this.navigationError.set('No pudimos abrir esa ficha. Revisá tu conexión y volvé a intentarlo.'); this.navigating.set(false); },
    });
  }
  progress(value: number): number { return Math.min(1, value / 255); }
  imageError(event: Event): void {
    const image = event.target as HTMLImageElement; image.onerror = null; image.src = 'assets/pokemon-placeholder.svg';
  }
}
