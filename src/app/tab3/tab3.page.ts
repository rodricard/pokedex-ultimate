import { Component, computed, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  AlertController, IonBadge, IonButton, IonCol, IonContent, IonGrid,
  IonHeader, IonIcon, IonRow, IonTitle, IonToolbar, IonReorder, IonReorderGroup, IonItem, IonLabel, ReorderEndCustomEvent,
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import { arrowForwardOutline, shieldCheckmarkOutline, trashOutline } from 'ionicons/icons';
import { TeamService } from '../services/team.service';
import { SavedTeamsComponent } from '../shared/saved-teams.component';
import { TeamAnalysisComponent } from '../shared/team-analysis.component';
import { AppearanceComponent } from '../shared/appearance.component';
import { PokemonCardComponent } from '../shared/pokemon-card.component';
import { PokemonActionsService } from '../shared/pokemon-actions.service';
import { typeColor, typeLabel, typeTint } from '../shared/type-theme';

@Component({
  selector: 'app-tab3',
  templateUrl: 'tab3.page.html',
  styleUrls: ['tab3.page.scss'],
  imports: [AppearanceComponent, TeamAnalysisComponent, SavedTeamsComponent, RouterLink, IonBadge, IonButton, IonCol, IonContent, IonGrid,
    IonHeader, IonIcon, IonRow, IonTitle, IonToolbar, IonReorder, IonReorderGroup, IonItem, IonLabel, PokemonCardComponent],
})
export class Tab3Page {
  readonly ordering = signal(false);
  readonly orderMessage = signal('');
  reorder(event: ReorderEndCustomEvent): void {
    this.move(event.detail.from, event.detail.to);
    event.detail.complete(false);
  }
  move(from: number, to: number): void {
    if (this.team.reorder(from, to)) this.orderMessage.set('Orden del equipo guardado.');
    else void this.actions.notify(this.team.storageError() || 'No se pudo cambiar el orden.');
  }
  readonly typeLabel = typeLabel;
  readonly typeColor = typeColor;
  readonly typeTint = typeTint;
  readonly slots = [1, 2, 3, 4, 5, 6];
  readonly composition = computed(() => {
    const counts = new Map<string, number>();
    for (const member of this.team.members()) {
      for (const type of member.types) counts.set(type, (counts.get(type) ?? 0) + 1);
    }
    return [...counts.entries()].map(([name, count]) => ({ name, count }));
  });

  constructor(
    public readonly team: TeamService,
    private readonly alerts: AlertController,
    private readonly actions: PokemonActionsService,
  ) {
    addIcons({ arrowForwardOutline, shieldCheckmarkOutline, trashOutline });
  }

  async confirmClear(): Promise<void> {
    const alert = await this.alerts.create({
      header: '¿Vaciar tu equipo?',
      message: 'Se quitarán todos los integrantes. Podés volver a agregarlos desde Pokémon o Tipos.',
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        {
          text: 'Vaciar equipo', role: 'destructive',
          handler: () => {
            const cleared = this.team.clear();
            void this.actions.notify(cleared ? 'Tu equipo quedó vacío.' : this.team.storageError());
            return cleared;
          },
        },
      ],
    });
    await alert.present();
  }
}
