import { Component, signal } from '@angular/core';
import { AlertController, IonButton, IonInput } from '@ionic/angular';
import { TeamService } from '../services/team.service';
import { SavedTeam, TeamLibraryService } from '../services/team-library.service';
import { PokemonActionsService } from './pokemon-actions.service';
import { displayName } from './type-theme';
import { ExportTeamComponent, TeamTransferComponent } from './team-transfer.component';

@Component({
  selector: 'app-saved-teams', standalone: true, imports: [ExportTeamComponent, TeamTransferComponent, IonButton, IonInput],
  template: `
    <details class="library">
      <summary>Equipos guardados <span>{{ library.teams().length }} / 20</span></summary>
      <p>Guardá copias con nombre en este dispositivo. Los cambios del equipo actual se guardan en una copia solo cuando elegís Actualizar.</p>
      <div class="save-form">
        <ion-input label="Nombre del equipo" labelPlacement="stacked" placeholder="Por ejemplo: Exploradores" maxlength="40" [value]="name()" (ionInput)="name.set($event.detail.value ?? '')" />
        <ion-button class="save-team" [disabled]="!name().trim() || !team.members().length || library.unavailable()" (click)="save()">Guardar copia</ion-button>
      </div>
      @if (!team.members().length) { <p>Agregá al menos un Pokémon para guardar una copia.</p> }
      @if (library.error()) { <p role="alert">{{ library.error() }}</p> }
      <p role="status">{{ message() }}</p>
      <ul>
        @for (saved of library.teams(); track saved.id) {
          <li class="saved-team">
            <h3>{{ saved.name }}</h3><p>{{ memberNames(saved) }}</p>
            <div class="actions">
              <ion-button class="load-team" size="small" (click)="load(saved)" [attr.aria-label]="'Cargar equipo ' + saved.name">Cargar</ion-button>
              <ion-button class="rename-team" size="small" fill="outline" (click)="rename(saved)" [attr.aria-label]="'Renombrar equipo ' + saved.name">Renombrar</ion-button>
              <ion-button class="update-team" size="small" fill="outline" [disabled]="!team.members().length" (click)="update(saved)" [attr.aria-label]="'Actualizar equipo ' + saved.name">Actualizar</ion-button>
              <ion-button class="delete-team" size="small" fill="clear" color="danger" (click)="remove(saved)" [attr.aria-label]="'Eliminar equipo ' + saved.name">Eliminar</ion-button>
              <app-export-team [name]="saved.name" [members]="saved.members" />
            </div>
          </li>
        } @empty { <li>Todavía no guardaste ningún equipo con nombre.</li> }
      </ul>
      <app-team-transfer />
    </details>
  `,
  styles: [`
    .library { margin: 24px 0; padding: 20px; border: 1px solid var(--ion-color-light-shade); border-radius: 18px; background: var(--ion-background-color, #fff); }
    summary { cursor: pointer; font-size: 1.1rem; font-weight: 700; line-height: 1.6; } summary span { font-size: .85rem; white-space: nowrap; margin-left: 8px; }
    summary:focus-visible { outline: 2px solid var(--ion-color-primary); outline-offset: 4px; }
    p { color: var(--ion-color-medium-shade); line-height: 1.6; font-size: .9rem; } p[role=alert] { color: var(--ion-color-danger); }
    .save-form { display: flex; align-items: end; flex-wrap: wrap; gap: 12px; } ion-input { flex: 1 1 180px; }
    ul { list-style: none; padding: 0; } .saved-team { border-top: 1px solid var(--ion-color-light-shade); padding: 16px 0; }
    h3 { margin: 0; font-size: 1rem; overflow-wrap: anywhere; } .actions { display: flex; flex-wrap: wrap; gap: 4px; }
  `],
})
export class SavedTeamsComponent {
  readonly name = signal(''); readonly message = signal('');
  constructor(public readonly team: TeamService, public readonly library: TeamLibraryService,
    private readonly alerts: AlertController, private readonly actions: PokemonActionsService) {}
  memberNames(saved: SavedTeam): string { return saved.members.map(member => displayName(member.name)).join(', '); }
  save(): void {
    this.message.set('');
    if (this.library.save(this.name(), this.team.members())) { this.message.set('Copia guardada.'); this.name.set(''); }
  }
  async load(saved: SavedTeam): Promise<void> {
    await this.confirm('¿Cargar este equipo?', 'Reemplazará los integrantes y el orden del equipo actual. Guardá una copia antes si querés conservarlo.', 'Cargar', () => {
      const ok = this.team.replace(saved.members);
      if (!ok) void this.actions.notify(this.team.storageError());
      return ok;
    }, 'Equipo cargado. Las copias guardadas no se modificaron.');
  }
  async update(saved: SavedTeam): Promise<void> {
    await this.confirm('¿Actualizar la copia?', 'Se reemplazarán sus integrantes por los del equipo actual, conservando el nombre.', 'Actualizar', () => this.library.update(saved.id, this.team.members()), 'Copia actualizada.');
  }
  async remove(saved: SavedTeam): Promise<void> {
    await this.confirm('¿Eliminar la copia?', 'Se eliminará el equipo guardado. El equipo actual se conservará.', 'Eliminar', () => this.library.remove(saved.id), 'Copia eliminada.');
  }
  async rename(saved: SavedTeam): Promise<void> {
    const alert = await this.alerts.create({ header: 'Renombrar equipo',
      inputs: [{ name: 'name', type: 'text', value: saved.name, placeholder: 'Nombre del equipo', attributes: { maxlength: 40, 'aria-label': 'Nuevo nombre del equipo' } }],
      buttons: [{ text: 'Cancelar', role: 'cancel' }, { text: 'Guardar', handler: (data: { name: string }) => {
        const ok = this.library.rename(saved.id, data.name);
        if (ok) this.message.set('Nombre actualizado.'); else void this.actions.notify(this.library.error());
        return ok;
      } }],
    });
    await alert.present();
  }
  private async confirm(header: string, message: string, action: string, operation: () => boolean, success: string): Promise<void> {
    const alert = await this.alerts.create({ header, message, buttons: [
      { text: 'Cancelar', role: 'cancel' }, { text: action, handler: () => {
        const ok = operation();
        if (ok) this.message.set(success); else if (this.library.error()) void this.actions.notify(this.library.error());
        return ok;
      } },
    ] });
    await alert.present();
  }
}
