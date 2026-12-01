import { Component, DestroyRef, Input, OnInit, computed, effect, signal } from '@angular/core';
import { OfflineImagesService } from '../services/offline-images.service';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AbilityInfoComponent } from '../shared/ability-info.component';
import { PokemonInsightsComponent } from '../shared/pokemon-insights.component';
import { inject, viewChild } from '@angular/core';
import { PokemonResearchComponent } from '../shared/pokemon-research.component';
import { VisitedPokemonService } from '../services/visited-pokemon.service';
import { DatePipe } from '@angular/common';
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
  imports: [DatePipe, PokemonResearchComponent, PokemonInsightsComponent, AbilityInfoComponent, DecimalPipe, IonHeader, IonToolbar, IonTitle, IonButtons, IonButton, IonContent, IonIcon, IonBadge, IonSpinner, IonProgressBar],
  templateUrl: './pokemon-detail.component.html', styleUrl: './pokemon-detail.component.scss',
})
export class PokemonDetailComponent implements OnInit {
  @Input({ required: true }) pokemonId!: number;
  @Input() savedOnly = false;
  readonly offlineImages = inject(OfflineImagesService);
  readonly localImages = signal<{ normal: string; shiny: string }>({ normal: '', shiny: '' });
  readonly imageRevision = signal(0);
  readonly downloadMessage = signal('');
  readonly pokemon = signal<Pokemon | null>(null);
  readonly summary = computed(() => this.pokemon() ? toSummary(this.pokemon()!) : null);
  readonly loading = signal(false);
  readonly error = signal('');
  readonly navigating = signal(false);
  readonly navigationError = signal('');
  readonly visited = inject(VisitedPokemonService);
  readonly content = viewChild(IonContent);
  readonly savedAt = signal(''); readonly shiny = signal(false);
  readonly shinyImage = computed(() => {
    if (this.savedAt()) return this.localImages().shiny;
    const sprite = this.pokemon()?.sprites; const image = sprite?.other?.['official-artwork']?.front_shiny ?? sprite?.front_shiny;
    return typeof image === 'string' && image.startsWith('https://') ? image : '';
  });
  readonly image = computed(() => this.shiny() && this.shinyImage() ? this.shinyImage() : this.savedAt() ? this.localImages().normal || 'assets/pokemon-placeholder.svg' : this.summary()?.image ?? 'assets/pokemon-placeholder.svg');
  readonly typeLabel = typeLabel; readonly typeColor = typeColor; readonly typeTint = typeTint;
  readonly dexNumber = dexNumber; readonly displayName = displayName;
  readonly statLabels: Record<string, string> = { hp: 'HP · Vida', attack: 'Ataque', defense: 'Defensa', 'special-attack': 'Ataque especial', 'special-defense': 'Defensa especial', speed: 'Velocidad' };
  constructor(private api: PokemonService, public team: TeamService, public actions: PokemonActionsService, private modalController: ModalController, private destroyRef: DestroyRef) {
    addIcons({ closeOutline, addOutline, removeOutline });
    effect(onCleanup => {
      const id = this.pokemon()?.id; this.imageRevision();
      this.localImages.set({ normal: '', shiny: '' });
      let cancelled = false;
      const urls: string[] = [];
      onCleanup(() => { cancelled = true; urls.forEach(url => URL.revokeObjectURL(url)); });
      if (!id) return;
      void this.offlineImages.read(id).then(images => {
        if (cancelled || !images) return;
        const normal = URL.createObjectURL(images.normal); urls.push(normal);
        const shiny = images.shiny ? URL.createObjectURL(images.shiny) : ''; if (shiny) urls.push(shiny);
        this.localImages.set({ normal, shiny });
      }).catch(() => { if (!cancelled) this.downloadMessage.set('No se pudieron consultar las imágenes guardadas.'); });
    });
  }
  ngOnInit(): void { if (!this.savedOnly || !this.restoreSaved()) this.load(); }
  async downloadImages(): Promise<void> {
    const pokemon = this.pokemon(); if (!pokemon) return;
    this.downloadMessage.set('');
    if (await this.offlineImages.save(pokemon)) {
      this.imageRevision.update(value => value + 1);
      this.downloadMessage.set('Imágenes guardadas para consultar sin conexión.');
    }
  }
  load(): void {
    this.loading.set(true); this.error.set('');
    this.savedAt.set(''); this.shiny.set(false);
    if (!navigator.onLine && this.restoreSaved()) return;
    this.api.getPokemon(this.pokemonId).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: pokemon => { this.pokemon.set(pokemon); this.visited.save(pokemon); this.loading.set(false); },
      error: () => { if (!this.restoreSaved()) { this.error.set('No pudimos cargar los detalles. Revisá tu conexión e intentá otra vez.'); this.loading.set(false); } },
    });
  }
  close(): void { void this.modalController.dismiss(); }
  private restoreSaved(): boolean {
    const entry = this.visited.find(this.pokemonId); if (!entry) return false;
    this.pokemon.set(entry.pokemon); this.savedAt.set(entry.savedAt); this.loading.set(false); return true;
  }
  openVariety(name: string): void {
    if (this.navigating() || name === this.pokemon()?.name) return;
    this.navigating.set(true); this.navigationError.set('');
    this.api.getPokemon(name).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: pokemon => this.showPokemon(pokemon),
      error: () => { this.navigationError.set('No pudimos abrir esa variedad. Revisá tu conexión.'); this.navigating.set(false); },
    });
  }
  private showPokemon(pokemon: Pokemon): void {
    this.pokemonId = pokemon.id; this.pokemon.set(pokemon); this.visited.save(pokemon);
    this.savedAt.set(''); this.shiny.set(false); this.navigating.set(false); void this.content()?.scrollToTop(0);
  }
  openSpecies(name: string): void {
    if (this.navigating()) return;
    this.navigating.set(true); this.navigationError.set('');
    this.api.getDefaultPokemon(name).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: pokemon => this.showPokemon(pokemon),
      error: () => { this.navigationError.set('No pudimos abrir esa ficha. Revisá tu conexión y volvé a intentarlo.'); this.navigating.set(false); },
    });
  }
  progress(value: number): number { return Math.min(1, value / 255); }
  imageError(event: Event): void {
    const image = event.target as HTMLImageElement;
    if (image.getAttribute('src') === 'assets/pokemon-placeholder.svg') return;
    image.onerror = null; image.src = 'assets/pokemon-placeholder.svg';
  }
}
