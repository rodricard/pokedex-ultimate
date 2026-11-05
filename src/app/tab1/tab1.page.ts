import { Component, DestroyRef, OnInit, computed, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { IonContent, IonHeader, IonToolbar, IonButton, IonSearchbar, IonGrid, IonRow, IonCol, IonSpinner, IonInfiniteScroll, IonInfiniteScrollContent, IonIcon, InfiniteScrollCustomEvent, SearchbarCustomEvent } from '@ionic/angular';
import { addIcons } from 'ionicons';
import { arrowForwardOutline, searchOutline, shieldCheckmarkOutline } from 'ionicons/icons';
import { Subject, catchError, map, of, switchMap, timer } from 'rxjs';
import { PokemonSummary, toSummary } from '../models/pokemon.model';
import { PokemonApiError, PokemonService } from '../services/pokemon.service';
import { TeamService } from '../services/team.service';
import { PokemonCardComponent } from '../shared/pokemon-card.component';

@Component({
  selector: 'app-tab1', standalone: true, templateUrl: 'tab1.page.html', styleUrl: 'tab1.page.scss',
  imports: [IonContent, IonHeader, IonToolbar, IonButton, IonSearchbar, IonGrid, IonRow, IonCol, IonSpinner, IonInfiniteScroll, IonInfiniteScrollContent, IonIcon, RouterLink, PokemonCardComponent],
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
  readonly visiblePokemon = computed(() => this.query() ? this.searchResult() : this.pokemon());
  private readonly searches = new Subject<string>();
  private offset = 0;
  constructor(private api: PokemonService, public team: TeamService, private destroyRef: DestroyRef) {
    addIcons({ arrowForwardOutline, searchOutline, shieldCheckmarkOutline });
  }

  ngOnInit(): void {
    // switchMap cancela la consulta anterior inmediatamente, incluso durante el debounce.
    this.searches.pipe(
      switchMap(query => query ? timer(400).pipe(
        switchMap(() => this.api.getPokemon(query)),
        map(pokemon => ({ items: [toSummary(pokemon)], error: '' })),
        catchError((error: unknown) => of({ items: [], error: error instanceof PokemonApiError && error.status === 404 ? '' : 'No pudimos buscar. Revisá tu conexión e intentá de nuevo.' })),
      ) : of({ items: [], error: '' })),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe(result => {
      this.searchResult.set(result.items);
      this.searchError.set(result.error);
      this.searching.set(false);
    });
    this.loadMore();
  }

  search(event: SearchbarCustomEvent): void {
    const query = (event.detail.value ?? '').trim().toLowerCase().replace(/^#/, '');
    this.query.set(query);
    this.searchResult.set([]);
    this.searchError.set('');
    this.searching.set(Boolean(query));
    this.searches.next(query);
  }

  retrySearch(): void { this.searching.set(true); this.searchError.set(''); this.searches.next(this.query()); }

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
