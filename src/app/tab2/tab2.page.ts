import { Component, OnDestroy, OnInit, signal } from '@angular/core';
import {
  IonBadge, IonButton, IonChip, IonCol, IonContent, IonGrid,
  IonHeader, IonIcon, IonRow, IonSpinner, IonTitle, IonToolbar,
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import { layersOutline, refreshOutline, arrowDownOutline } from 'ionicons/icons';
import { finalize, Subscription, switchMap } from 'rxjs';
import { NamedApiResource, PokemonSummary } from '../models/pokemon.model';
import { PokemonService } from '../services/pokemon.service';
import { PokemonCardComponent } from '../shared/pokemon-card.component';
import { typeColor, typeLabel, typeTint } from '../shared/type-theme';

@Component({
  selector: 'app-tab2',
  templateUrl: 'tab2.page.html',
  styleUrls: ['tab2.page.scss'],
  imports: [IonBadge, IonButton, IonChip, IonCol, IonContent, IonGrid,
    IonHeader, IonIcon, IonRow, IonSpinner, IonTitle, IonToolbar, PokemonCardComponent],
})
export class Tab2Page implements OnInit, OnDestroy {
  readonly types = signal<NamedApiResource[]>([]);
  readonly selectedType = signal('');
  readonly pokemon = signal<PokemonSummary[]>([]);
  readonly total = signal(0);
  readonly loadingTypes = signal(false);
  readonly loadingPokemon = signal(false);
  readonly typesError = signal('');
  readonly pokemonError = signal('');
  readonly typeLabel = typeLabel;
  readonly typeColor = typeColor;
  readonly typeTint = typeTint;
  private readonly pageSize = 24;
  private memberNames: string[] = [];
  private typeLoaded = false;
  private typesRequest?: Subscription;
  private pokemonRequest?: Subscription;

  constructor(private readonly api: PokemonService) {
    addIcons({ layersOutline, refreshOutline, arrowDownOutline });
  }

  ngOnInit(): void {
    this.loadTypes();
  }

  loadTypes(): void {
    this.typesRequest?.unsubscribe();
    this.loadingTypes.set(true);
    this.typesError.set('');
    this.typesRequest = this.api.getTypes().pipe(
      finalize(() => this.loadingTypes.set(false)),
    ).subscribe({
      next: types => this.types.set(types),
      error: () => this.typesError.set('No pudimos cargar los tipos. Revisá tu conexión y volvé a intentar.'),
    });
  }

  selectType(name: string): void {
    if (name === this.selectedType() && (this.typeLoaded || this.loadingPokemon())) return;
    this.pokemonRequest?.unsubscribe();
    this.selectedType.set(name);
    this.pokemon.set([]);
    this.memberNames = [];
    this.total.set(0);
    this.typeLoaded = false;
    this.loadSelectedType();
  }

  private loadSelectedType(): void {
    this.pokemonRequest?.unsubscribe();
    this.loadingPokemon.set(true);
    this.pokemonError.set('');
    this.pokemonRequest = this.api.getType(this.selectedType()).pipe(
      switchMap(type => {
        // La API aporta la lista completa de nombres; los detalles se piden de a 24.
        this.memberNames = [...new Set(type.pokemon.map(item => item.pokemon.name))];
        this.total.set(this.memberNames.length);
        this.typeLoaded = true;
        return this.api.getPokemonSummaries(this.memberNames.slice(0, this.pageSize));
      }),
      finalize(() => this.loadingPokemon.set(false)),
    ).subscribe({
      next: pokemon => this.pokemon.set(pokemon),
      error: () => this.pokemonError.set('No pudimos cargar estos Pokémon. Podés reintentar sin cambiar de tipo.'),
    });
  }

  loadMore(): void {
    if (this.loadingPokemon() || !this.typeLoaded || this.pokemon().length >= this.total()) return;
    const offset = this.pokemon().length;
    this.loadingPokemon.set(true);
    this.pokemonError.set('');
    this.pokemonRequest = this.api.getPokemonSummaries(
      this.memberNames.slice(offset, offset + this.pageSize),
    ).pipe(finalize(() => this.loadingPokemon.set(false))).subscribe({
      next: pokemon => this.pokemon.update(current => [...current, ...pokemon]),
      error: () => this.pokemonError.set('No pudimos cargar la siguiente página. Tus resultados anteriores siguen disponibles.'),
    });
  }

  retryPokemon(): void {
    if (this.typeLoaded) this.loadMore();
    else this.loadSelectedType();
  }

  ngOnDestroy(): void {
    this.typesRequest?.unsubscribe();
    this.pokemonRequest?.unsubscribe();
  }
}
