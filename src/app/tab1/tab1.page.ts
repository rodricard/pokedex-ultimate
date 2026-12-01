import { AppearanceComponent } from '../shared/appearance.component';
import { Component, DestroyRef, OnInit, computed, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { IonContent, IonHeader, IonToolbar, IonButton, IonSearchbar, IonGrid, IonRow, IonCol, IonSpinner, IonInfiniteScroll, IonInfiniteScrollContent, IonIcon, IonSelect, IonSelectOption, InfiniteScrollCustomEvent, SearchbarCustomEvent } from '@ionic/angular';
import { addIcons } from 'ionicons';
import { arrowForwardOutline, searchOutline, shieldCheckmarkOutline } from 'ionicons/icons';
import { Subject, catchError, map, of, switchMap, timer } from 'rxjs';
import { NamedApiResource, PokemonSummary } from '../models/pokemon.model';
import { PokemonActionsService } from '../shared/pokemon-actions.service';
import { PokemonApiError, PokemonService } from '../services/pokemon.service';
import { TeamService } from '../services/team.service';
import { PokemonCardComponent } from '../shared/pokemon-card.component';
import { typeLabel } from '../shared/type-theme';
import { FavoritesComponent } from '../shared/favorites.component';
import { inject, viewChild } from '@angular/core';
import { CatalogOrder, CatalogPreferencesService } from '../services/catalog-preferences.service';
import { VisitedPokemonComponent } from '../shared/visited-pokemon.component';

@Component({
  selector: 'app-tab1', standalone: true, templateUrl: 'tab1.page.html', styleUrl: 'tab1.page.scss',
  imports: [AppearanceComponent, VisitedPokemonComponent, FavoritesComponent, IonContent, IonHeader, IonToolbar, IonButton, IonSearchbar, IonGrid, IonRow, IonCol, IonSpinner, IonInfiniteScroll, IonInfiniteScrollContent, IonIcon, IonSelect, IonSelectOption, RouterLink, PokemonCardComponent],
})
export class Tab1Page implements OnInit {
  readonly pokemon = signal<PokemonSummary[]>([]);
  readonly total = signal(0);
  readonly loading = signal(false);
  readonly error = signal('');
  readonly query = signal('');
  readonly searching = signal(false);
  readonly searchResult = signal<PokemonSummary[]>([]);
  readonly searchError = signal('');
  readonly searchTotal = signal(0);
  readonly generations = signal<NamedApiResource[]>([]);
  readonly generation = signal('');
  readonly loadingGenerations = signal(false);
  readonly generationsError = signal('');
  readonly types = signal<NamedApiResource[]>([]);
  readonly selectedType = signal('');
  readonly typesError = signal('');
  readonly loadingTypes = signal(false);
  readonly typeLabel = typeLabel;
  readonly filtered = computed(() => Boolean(this.query() || this.generation() || this.selectedType()));
  private searchLimit = 24;
  readonly preferences = inject(CatalogPreferencesService);
  readonly content = viewChild(IonContent);
  readonly order = signal<CatalogOrder>('api');
  private scrollPosition = 0;
  readonly visiblePokemon = computed(() => {
    const items = this.filtered() ? this.searchResult() : this.pokemon();
    const order = this.order(); if (order === 'api') return items;
    return [...items].sort((a, b) => order === 'number-asc' ? a.id - b.id : order === 'number-desc' ? b.id - a.id
      : order === 'name-asc' ? a.name.localeCompare(b.name) : b.name.localeCompare(a.name));
  });
  private readonly searches = new Subject<string>();
  private offset = 0;
  constructor(private api: PokemonService, public team: TeamService, private destroyRef: DestroyRef, public actions: PokemonActionsService) {
    addIcons({ arrowForwardOutline, searchOutline, shieldCheckmarkOutline });
  }

  ngOnInit(): void {
    const saved = this.preferences.read();
    this.query.set(saved.query); this.generation.set(saved.generation); this.selectedType.set(saved.type); this.order.set(saved.order);
    // switchMap cancela la consulta anterior inmediatamente, incluso durante el debounce.
    this.searches.pipe(
      switchMap(query => this.filtered() ? timer(query ? 400 : 0).pipe(
        switchMap(() => this.generation()
          ? this.selectedType() ? this.api.getGenerationPokemon(this.generation(), query, this.searchLimit, this.selectedType())
            : this.api.getGenerationPokemon(this.generation(), query, this.searchLimit)
          : this.selectedType() ? this.api.getTypePokemon(this.selectedType(), query, this.searchLimit)
          : this.api.searchPokemon(query, this.searchLimit)),
        map(page => ({ ...page, error: '' })),
        catchError((error: unknown) => of({ items: [], total: 0, error: error instanceof PokemonApiError && error.status === 404 ? '' : 'No pudimos buscar. Revisá tu conexión e intentá de nuevo.' })),
      ) : of({ items: [], total: 0, error: '' })),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe(result => {
      this.searchResult.set(result.items);
      this.searchTotal.set(result.total);
      this.searchError.set(result.error);
      this.searching.set(false);
    });
    this.loadMore();
    this.loadGenerations();
    this.loadTypes();
    if (this.filtered()) this.retrySearch();
  }

  setOrder(value: string): void {
    if (!['api', 'number-asc', 'number-desc', 'name-asc', 'name-desc'].includes(value)) return;
    this.order.set(value as CatalogOrder); this.savePreferences();
  }
  private savePreferences(): void { this.preferences.save({ query: this.query(), generation: this.generation(), type: this.selectedType(), order: this.order() }); }
  rememberScroll(top: number): void { this.scrollPosition = top; }
  ionViewDidEnter(): void { if (this.scrollPosition) void this.content()?.scrollToPoint(0, this.scrollPosition, 0); }

  loadTypes(): void {
    if (this.loadingTypes()) return;
    this.loadingTypes.set(true); this.typesError.set('');
    this.api.getTypes().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: types => { this.types.set(types); this.loadingTypes.set(false); },
      error: () => { this.typesError.set('No pudimos cargar los tipos.'); this.loadingTypes.set(false); },
    });
  }

  setType(name: string): void {
    if (name && !this.types().some(type => type.name === name)) return;
    this.selectedType.set(name); this.resetSearch();
  }

  loadGenerations(): void {
    if (this.loadingGenerations()) return;
    this.loadingGenerations.set(true); this.generationsError.set('');
    this.api.getGenerations().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: generations => { this.generations.set(generations); this.loadingGenerations.set(false); },
      error: () => { this.generationsError.set('No pudimos cargar las generaciones. Podés seguir usando el catálogo.'); this.loadingGenerations.set(false); },
    });
  }

  generationLabel(name: string): string {
    return name ? `Generación ${name.replace('generation-', '').toUpperCase()}` : 'Todas las generaciones';
  }

  setGeneration(name: string): void {
    if (name && !this.generations().some(generation => generation.name === name)) return;
    this.generation.set(name);
    this.resetSearch();
  }

  clearFilters(): void { this.generation.set(''); this.selectedType.set(''); this.query.set(''); this.resetSearch(); }

  search(event: SearchbarCustomEvent): void {
    const query = (event.detail.value ?? '').trim().toLowerCase().replace(/^#/, '');
    this.query.set(query);
    this.resetSearch();
  }

  private resetSearch(): void {
    this.savePreferences(); this.scrollPosition = 0;
    this.searchLimit = 24;
    this.searchTotal.set(0);
    this.searchResult.set([]);
    this.searchError.set('');
    this.searching.set(this.filtered());
    this.searches.next(this.query());
  }

  retrySearch(): void { this.searching.set(true); this.searchError.set(''); this.searches.next(this.query()); }
  moreSearch(): void { this.searchLimit += 24; this.retrySearch(); }

  loadMore(event?: InfiniteScrollCustomEvent): void {
    if (this.loading()) { void event?.target.complete(); return; }
    this.loading.set(true);
    this.error.set('');
    this.api.getPokemonPage(this.offset, 24).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: page => {
        this.pokemon.update(items => [...items, ...page.items]);
        this.offset += page.items.length;
        this.total.set(page.total);
        this.loading.set(false);
        void event?.target.complete();
      },
      error: () => {
        this.error.set('No pudimos cargar los Pokémon. Revisá tu conexión e intentá nuevamente.');
        this.loading.set(false);
        void event?.target.complete();
      },
    });
  }
}
