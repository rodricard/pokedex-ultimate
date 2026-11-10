import { Component, DestroyRef, Input, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { IonButton, IonSpinner } from '@ionic/angular';
import { PokemonService } from '../services/pokemon.service';

@Component({
  selector: 'app-ability-info', standalone: true, imports: [IonButton, IonSpinner],
  template: `
    <article>
      <strong>{{ info()?.name || name.replaceAll('-', ' ') }}</strong>
      @if (hiddenAbility) { <small> · Oculta</small> }
      @if (loading()) { <ion-spinner name="dots" aria-label="Cargando habilidad" /> }
      @if (info(); as ability) {
        <p>{{ ability.description }}</p>
        @if (ability.language === 'en') { <small>Descripción en inglés: PokéAPI no ofrece traducción al español.</small> }
      }
      @if (error()) { <p role="alert">No se pudo cargar la descripción.</p><ion-button size="small" fill="clear" (click)="load()">Reintentar habilidad</ion-button> }
    </article>`,
  styles: [`:host { display: block; width: 100%; } article { background: var(--ion-card-background); border: 1px solid var(--app-border); padding: 12px; border-radius: 12px; } strong { text-transform: capitalize; font-size: 13px; } p, small { font-size: 12px; line-height: 1.6; color: var(--app-muted); } p { margin: 6px 0 0; } ion-spinner { width: 20px; height: 16px; margin-left: 10px; }`],
})
export class AbilityInfoComponent implements OnInit {
  @Input({ required: true }) name!: string;
  @Input() hiddenAbility = false;
  readonly info = signal<{ name: string; description: string; language: string } | null>(null);
  readonly loading = signal(false);
  readonly error = signal(false);
  constructor(private api: PokemonService, private destroyRef: DestroyRef) {}
  ngOnInit(): void { this.load(); }
  load(): void {
    this.loading.set(true); this.error.set(false);
    this.api.getAbility(this.name).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: info => { this.info.set(info); this.loading.set(false); },
      error: () => { this.error.set(true); this.loading.set(false); },
    });
  }
}
