import { Component, Input, OnDestroy, signal } from '@angular/core';
import { IonButton, IonInput, IonSpinner } from '@ionic/angular';
import { Subscription } from 'rxjs';
import { PokemonSummary } from '../models/pokemon.model';
import { TeamService } from '../services/team.service';
import { TeamLibraryService } from '../services/team-library.service';
import { ImportPreview, MAX_TEAM_FILE_BYTES, TeamTransferService } from '../services/team-transfer.service';
import { PokemonActionsService } from './pokemon-actions.service';
import { displayName } from './type-theme';

@Component({
  selector: 'app-export-team', standalone: true, imports: [IonButton],
  template: `<ion-button class="export-team" size="small" fill="outline" [disabled]="!members.length" (click)="download()" [attr.aria-label]="'Exportar ' + name">Exportar JSON</ion-button>`,
})
export class ExportTeamComponent {
  @Input({ required: true }) name!: string;
  @Input({ required: true }) members!: readonly PokemonSummary[];
  constructor(private readonly transfer: TeamTransferService, private readonly actions: PokemonActionsService) {}
  download(): void {
    try { this.transfer.download(this.name, this.members); }
    catch { void this.actions.notify('No se pudo descargar el equipo. Revisá los permisos de descarga del navegador.'); }
  }
}

@Component({
  selector: 'app-team-transfer', standalone: true, imports: [ExportTeamComponent, IonButton, IonInput, IonSpinner],
  template: `
    <section class="transfer" aria-labelledby="transfer-title">
      <h3 id="transfer-title">Respaldar o trasladar equipos</h3>
      <p>Exportá un equipo como archivo JSON. Para importarlo en otro navegador o dispositivo, abrí aquí el archivo y revisá sus integrantes. Importar requiere Internet y agrega una copia nueva.</p>
      <app-export-team name="Equipo actual" [members]="team.members()" />
      <label class="file-label" for="team-import-file">Importar archivo JSON (máximo 64 KB)</label>
      <input id="team-import-file" class="team-import-file" type="file" accept=".json,application/json" (change)="readFile($event)" />
      @if (loading()) { <p role="status"><ion-spinner /> Verificando los Pokémon con PokéAPI…</p><ion-button fill="clear" (click)="cancel()">Cancelar importación</ion-button> }
      @if (error()) { <p role="alert">{{ error() }}</p> }
      @if (preview(); as draft) {
        <div class="import-preview">
          <h4>Revisá el equipo antes de guardarlo</h4>
          <ion-input class="import-name" label="Nombre de la nueva copia" labelPlacement="stacked" maxlength="40" [value]="name()" (ionInput)="name.set($event.detail.value ?? '')" />
          <ol>@for (member of draft.members; track member.id) { <li>{{ displayName(member.name) }} · #{{ member.id }}</li> }</ol>
          <p>Tu equipo actual y las copias existentes se conservarán.</p>
          <ion-button class="confirm-import" [disabled]="!name().trim() || library.unavailable()" (click)="confirm()">Guardar equipo importado</ion-button>
          <ion-button fill="clear" (click)="cancel()">Cancelar importación</ion-button>
        </div>
      }
      <p role="status">{{ message() }}</p>
    </section>
  `,
  styles: [`
    .transfer { border-top: 1px solid var(--app-border); margin-top: 20px; padding-top: 16px; } h3 { font-size: 1rem; }
    p, li { line-height: 1.6; font-size: .9rem; } p { color: var(--app-muted); } [role=alert] { color: var(--ion-color-danger); }
    .file-label { display: block; margin: 16px 0 8px; font-size: .9rem; font-weight: 600; }
    input { display: block; width: 100%; max-width: 100%; font-size: .9rem; padding: 8px 0; }
    input:focus-visible { outline: 2px solid var(--ion-color-primary); outline-offset: 3px; }
    .import-preview { padding: 14px; margin-top: 16px; background: var(--ion-background-color); border: 1px solid var(--app-border); border-radius: 12px; }
    h4 { margin-top: 0; } ion-spinner { width: 20px; height: 20px; vertical-align: middle; }
    ion-button { max-width: 100%; white-space: normal; height: auto; min-height: 44px; }
  `],
})
export class TeamTransferComponent implements OnDestroy {
  readonly preview = signal<ImportPreview | null>(null); readonly name = signal('');
  readonly loading = signal(false); readonly error = signal(''); readonly message = signal(''); readonly displayName = displayName;
  private request?: Subscription; private sequence = 0;
  constructor(public readonly team: TeamService, public readonly library: TeamLibraryService, private readonly transfer: TeamTransferService) {}
  async readFile(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement; const file = input.files?.[0]; input.value = '';
    if (!file) return;
    this.cancel(); this.message.set(''); const sequence = this.sequence;
    if (file.size > MAX_TEAM_FILE_BYTES) { this.error.set('El archivo supera el límite de 64 KB.'); return; }
    this.loading.set(true);
    try {
      const text = await file.text();
      if (sequence !== this.sequence) return;
      this.request = this.transfer.preview(text).subscribe({
        next: draft => { this.preview.set(draft); this.name.set(draft.name); this.loading.set(false); },
        error: () => { this.error.set('No pudimos verificar todos los Pokémon. Revisá tu conexión y volvé a seleccionar un archivo válido. No se guardó ningún cambio.'); this.loading.set(false); },
      });
    } catch (error: unknown) {
      if (sequence !== this.sequence) return;
      this.error.set(error instanceof Error ? error.message : 'No se pudo leer el archivo.'); this.loading.set(false);
    }
  }
  confirm(): void {
    const draft = this.preview(); if (!draft) return;
    if (this.library.save(this.name(), draft.members)) { this.cancel(); this.message.set('Equipo importado como una nueva copia. Podés cargarlo desde Equipos guardados.'); }
    else this.error.set(this.library.error());
  }
  cancel(): void { this.sequence++; this.request?.unsubscribe(); this.preview.set(null); this.loading.set(false); this.error.set(''); }
  ngOnDestroy(): void { this.cancel(); }
}
