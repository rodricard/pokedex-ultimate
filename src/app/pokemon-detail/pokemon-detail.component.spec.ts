import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ModalController } from '@ionic/angular';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Observable, of, throwError } from 'rxjs';
import { Pokemon } from '../models/pokemon.model';
import { PokemonService } from '../services/pokemon.service';
import { PokemonInsightsService } from '../services/pokemon-insights.service';
import { PokemonResearchService } from '../services/pokemon-research.service';
import { TeamService } from '../services/team.service';
import { PokemonActionsService } from '../shared/pokemon-actions.service';
import { PokemonDetailComponent } from './pokemon-detail.component';

const bulbasaur: Pokemon = {
  id: 1, name: 'bulbasaur', height: 7, weight: 69,
  sprites: { front_default: null },
  types: [{ slot: 1, type: { name: 'grass', url: '' } }, { slot: 2, type: { name: 'poison', url: '' } }],
  abilities: [
    { slot: 1, is_hidden: false, ability: { name: 'overgrow', url: '' } },
    { slot: 3, is_hidden: true, ability: { name: 'chlorophyll', url: '' } },
  ],
  stats: [
    ['hp', 45], ['attack', 49], ['defense', 49],
    ['special-attack', 65], ['special-defense', 65], ['speed', 45],
  ].map(([name, value]) => ({ base_stat: Number(value), effort: 0, stat: { name: String(name), url: '' } })),
};

describe('PokemonDetailComponent: ficha real y acciones', () => {
  let getPokemon: ReturnType<typeof vi.fn<(id: string | number) => Observable<Pokemon>>>;
  let dismiss: ReturnType<typeof vi.fn>;
  let toggleTeam: ReturnType<typeof vi.fn>;
  let fixture: ComponentFixture<PokemonDetailComponent>;

  beforeEach(async () => {
    localStorage.clear();
    getPokemon = vi.fn().mockReturnValue(of(bulbasaur));
    dismiss = vi.fn().mockResolvedValue(true);
    toggleTeam = vi.fn().mockResolvedValue(undefined);
    await TestBed.configureTestingModule({
      imports: [PokemonDetailComponent],
      providers: [
        { provide: PokemonResearchService, useValue: { species: () => of({ category: 'Semilla', descriptions: [], varieties: [] }), moves: () => of([]) } },
        { provide: PokemonInsightsService, useValue: { getDefense: () => of([]), getEvolution: () => of([]) } },
        { provide: PokemonService, useValue: { getPokemon, getAbility: (name: string) => of({ name, description: 'Descripción de prueba', language: 'es' }) } },
        { provide: ModalController, useValue: { dismiss } },
        { provide: PokemonActionsService, useValue: { toggleTeam } },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(PokemonDetailComponent);
    fixture.componentRef.setInput('pokemonId', 1);
  });

  it('consulta el ID recibido y convierte decímetros y hectogramos en metros y kilogramos', () => {
    fixture.detectChanges();
    expect(getPokemon).toHaveBeenCalledExactlyOnceWith(1);
    const measurements = fixture.nativeElement.querySelector('.measurements') as HTMLElement;
    const text = measurements.textContent?.replace(/\s+/g, ' ');
    expect(text).toContain('0.7 m');
    expect(text).toContain('6.9 kg');
    expect(fixture.nativeElement.textContent.toLowerCase()).toContain('overgrow');
    expect(fixture.nativeElement.textContent).toContain('Oculta');
  });

  it('representa las seis estadísticas sobre una escala máxima de 255', () => {
    fixture.detectChanges();
    const bars = fixture.nativeElement.querySelectorAll('ion-progress-bar') as NodeListOf<HTMLIonProgressBarElement>;
    expect(bars).toHaveLength(6);
    expect(bars[0].value).toBeCloseTo(45 / 255);
    expect(bars[3].value).toBeCloseTo(65 / 255);
    expect(bars[0].getAttribute('aria-label')).toContain('45');
    expect(fixture.componentInstance.progress(255)).toBe(1);
    expect(fixture.componentInstance.progress(300)).toBe(1);
  });

  it('muestra un error recuperable y permite volver a consultar el mismo Pokémon', () => {
    getPokemon.mockReturnValueOnce(throwError(() => new Error('offline')));
    fixture.detectChanges();
    expect(fixture.componentInstance.loading()).toBe(false);
    expect(fixture.nativeElement.querySelector('[role="alert"]').textContent).toContain('conexión');
    fixture.componentInstance.load();
    fixture.detectChanges();
    expect(getPokemon).toHaveBeenCalledTimes(2);
    expect(getPokemon).toHaveBeenLastCalledWith(1);
    expect(fixture.nativeElement.querySelector('[role="alert"]')).toBeNull();
    expect(fixture.nativeElement.querySelector('h1').textContent.toLowerCase()).toBe('bulbasaur');
  });

  it('cierra el modal y usa la acción compartida para agregar el Pokémon', () => {
    fixture.detectChanges();
    (fixture.nativeElement.querySelector('.detail-action') as HTMLElement).click();
    expect(toggleTeam).toHaveBeenCalledWith({
      id: 1, name: 'bulbasaur', image: 'assets/pokemon-placeholder.svg', types: ['grass', 'poison'],
    });
    (fixture.nativeElement.querySelector('ion-buttons ion-button') as HTMLElement).click();
    expect(dismiss).toHaveBeenCalledOnce();
  });

  it('muestra una copia guardada cuando falla la consulta y oculta las secciones que necesitan red', async () => {
    fixture.componentInstance.visited.save(bulbasaur);
    getPokemon.mockReturnValueOnce(throwError(() => new Error('offline')));
    await fixture.whenStable();
    expect(fixture.componentInstance.savedAt()).not.toBe('');
    expect(fixture.nativeElement.textContent).toContain('copia básica guardada');
    expect(fixture.nativeElement.querySelectorAll('ion-progress-bar')).toHaveLength(6);
    expect(fixture.nativeElement.querySelector('app-pokemon-research')).toBeNull();
    expect(fixture.nativeElement.querySelector('app-ability-info')).toBeNull();
  });

  it('bloquea incorporaciones al estar completo y permite quitar un integrante existente', () => {
    const team = TestBed.inject(TeamService);
    for (let id = 2; id <= 7; id++) {
      team.add({ id, name: 'pokemon-' + id, image: 'assets/pokemon-placeholder.svg', types: ['normal'] });
    }
    fixture.detectChanges();
    const button = fixture.nativeElement.querySelector('.detail-action') as HTMLIonButtonElement;
    expect(button.disabled).toBe(true);
    expect(fixture.nativeElement.textContent).toContain('Equipo completo');
    team.remove(7);
    team.add({ id: 1, name: 'bulbasaur', image: 'assets/pokemon-placeholder.svg', types: ['grass', 'poison'] });
    fixture.detectChanges();
    expect(button.disabled).toBe(false);
    expect(button.textContent).toContain('Quitar de mi equipo');
  });
});
