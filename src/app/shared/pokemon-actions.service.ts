import { Injectable } from '@angular/core';
import { ModalController, ToastController } from '@ionic/angular';
import { PokemonSummary } from '../models/pokemon.model';
import { TeamService } from '../services/team.service';

@Injectable({ providedIn: 'root' })
export class PokemonActionsService {
  private opening = false;
  constructor(private modal: ModalController, private toast: ToastController, private team: TeamService) {}

  async prepareDetails(): Promise<void> {
    await import('../pokemon-detail/pokemon-detail.component');
  }

  async openDetails(id: number, savedOnly = false): Promise<void> {
    if (this.opening) return;
    this.opening = true;
    try {
      const { PokemonDetailComponent } = await import('../pokemon-detail/pokemon-detail.component');
      const modal = await this.modal.create({ component: PokemonDetailComponent,
        componentProps: { pokemonId: id, savedOnly }, cssClass: 'pokemon-detail-modal' });
      await modal.present();
      await modal.onDidDismiss();
    } catch {
      await this.notify('No se pudieron abrir los detalles. Intentá nuevamente.');
    } finally { this.opening = false; }
  }

  async toggleTeam(pokemon: PokemonSummary): Promise<void> {
    if (this.team.contains(pokemon.id)) {
      await this.notify(this.team.remove(pokemon.id) ? `${pokemon.name} salió de tu equipo.` : this.team.storageError());
      return;
    }
    const result = this.team.add(pokemon);
    const messages = {
      added: `¡${pokemon.name} se sumó a tu equipo!`, duplicate: 'Este Pokémon ya está en tu equipo.',
      full: 'Tu equipo está completo. Quitá un integrante para agregar otro.',
      'storage-error': this.team.storageError(),
    };
    await this.notify(messages[result]);
  }

  async openComparison(): Promise<void> {
    if (this.opening) return;
    this.opening = true;
    try {
      const { PokemonCompareComponent } = await import('../pokemon-compare/pokemon-compare.component');
      const overlay = await this.modal.create({ component: PokemonCompareComponent, cssClass: 'pokemon-compare-modal' });
      await overlay.present();
      await overlay.onDidDismiss();
    } catch {
      await this.notify('No se pudo abrir el comparador. Intentá nuevamente.');
    } finally { this.opening = false; }
  }

  async notify(message: string): Promise<void> {
    const previous = await this.toast.getTop();
    if (previous) await previous.dismiss();
    const toast = await this.toast.create({ message, duration: 2800, position: 'top',
      buttons: [{ text: 'Cerrar', role: 'cancel' }] });
    await toast.present();
  }
}
