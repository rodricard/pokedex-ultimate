import { Component, OnDestroy, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { IonHeader, IonToolbar, IonTitle, IonButtons, IonButton, IonContent, IonInput, IonSpinner, IonProgressBar, ModalController } from '@ionic/angular';
import { forkJoin, Subscription } from 'rxjs';
import { Pokemon, toSummary } from '../models/pokemon.model';
import { PokemonService } from '../services/pokemon.service';
import { TeamService } from '../services/team.service';
import { dexNumber, displayName, typeLabel } from '../shared/type-theme';

@Component({
  selector: 'app-pokemon-compare', standalone: true,
  imports: [FormsModule, IonHeader, IonToolbar, IonTitle, IonButtons, IonButton, IonContent, IonInput, IonSpinner, IonProgressBar],
  templateUrl: './pokemon-compare.component.html', styleUrl: './pokemon-compare.component.scss',
})
export class PokemonCompareComponent implements OnInit, OnDestroy {
  left = '1';
  right = '4';
  readonly pair = signal<Pokemon[]>([]);
  readonly loading = signal(false);
  readonly error = signal('');
  readonly displayName = displayName;
  readonly dexNumber = dexNumber;
  readonly toSummary = toSummary;
  readonly typeLabel = typeLabel;
  readonly stats = [
    { name: 'hp', label: 'Vida' }, { name: 'attack', label: 'Ataque' },
    { name: 'defense', label: 'Defensa' }, { name: 'special-attack', label: 'Ataque especial' },
    { name: 'special-defense', label: 'Defensa especial' }, { name: 'speed', label: 'Velocidad' },
  ];
  private request?: Subscription;
  constructor(private api: PokemonService, private team: TeamService, private modalController: ModalController) {}
  ngOnInit(): void {
    const members = this.team.members();
    if (members.length >= 2) { this.left = String(members[0].id); this.right = String(members[1].id); }
    this.compare();
  }
  compare(): void {
    this.request?.unsubscribe();
    this.error.set(''); this.pair.set([]); this.loading.set(false);
    const left = this.left.trim().toLowerCase().replace(/^#/, '');
    const right = this.right.trim().toLowerCase().replace(/^#/, '');
    if (!left || !right) { this.error.set('Completá ambos nombres o números.'); return; }
    this.loading.set(true);
    this.request = forkJoin([this.api.getPokemon(left), this.api.getPokemon(right)]).subscribe({
      next: pair => {
        if (pair[0].id === pair[1].id) this.error.set('Elegí dos Pokémon diferentes para comparar.');
        else this.pair.set(pair);
        this.loading.set(false);
      },
      error: () => { this.error.set('No pudimos comparar. Revisá los nombres completos, los números y tu conexión; luego reintentá.'); this.loading.set(false); },
    });
  }
  stat(pokemon: Pokemon, name: string): number { return pokemon.stats.find(item => item.stat.name === name)?.base_stat ?? 0; }
  total(pokemon: Pokemon): number { return pokemon.stats.reduce((sum, item) => sum + item.base_stat, 0); }
  close(): void { void this.modalController.dismiss(); }
  imageError(event: Event): void { const image = event.target as HTMLImageElement; image.onerror = null; image.src = 'assets/pokemon-placeholder.svg'; }
  ngOnDestroy(): void { this.request?.unsubscribe(); }
}
