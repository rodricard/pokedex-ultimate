import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AlertController } from '@ionic/angular';
import { TeamService } from '../services/team.service';
import { PokemonActionsService } from '../shared/pokemon-actions.service';
import { Tab3Page } from './tab3.page';

describe('Tab3Page: gestión del equipo', () => {
  let team: TeamService;
  let page: Tab3Page;
  let alertOptions: Parameters<AlertController['create']>[0];
  let present: ReturnType<typeof vi.fn>;
  let notify: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    localStorage.clear();
    team = new TeamService();
    present = vi.fn().mockResolvedValue(undefined);
    notify = vi.fn().mockResolvedValue(undefined);
    const alerts = {
      create: vi.fn((options: Parameters<AlertController['create']>[0]) => {
        alertOptions = options;
        return Promise.resolve({ present });
      }),
    };
    page = new Tab3Page(team, alerts as unknown as AlertController, { notify } as unknown as PokemonActionsService);
  });

  it('calcula los tipos presentes y se actualiza al quitar un integrante', () => {
    team.add({ id: 1, name: 'bulbasaur', image: 'assets/pokemon-placeholder.svg', types: ['grass', 'poison'] });
    team.add({ id: 2, name: 'ivysaur', image: 'assets/pokemon-placeholder.svg', types: ['grass', 'poison'] });
    team.add({ id: 4, name: 'charmander', image: 'assets/pokemon-placeholder.svg', types: ['fire'] });
    expect(page.composition()).toEqual([
      { name: 'grass', count: 2 }, { name: 'poison', count: 2 }, { name: 'fire', count: 1 },
    ]);
    team.remove(4);
    expect(page.composition()).toEqual([{ name: 'grass', count: 2 }, { name: 'poison', count: 2 }]);
  });

  it('conserva el equipo hasta aceptar la confirmación de vaciado', async () => {
    team.add({ id: 1, name: 'bulbasaur', image: 'assets/pokemon-placeholder.svg', types: ['grass'] });
    await page.confirmClear();
    expect(present).toHaveBeenCalledOnce();
    expect(team.members()).toHaveLength(1);
    expect(alertOptions?.buttons?.some(button => typeof button !== 'string' && button.role === 'cancel')).toBe(true);
    const action = alertOptions?.buttons?.find(button => typeof button !== 'string' && button.role === 'destructive');
    if (typeof action === 'string' || !action?.handler) throw new Error('Falta la confirmación de vaciado');
    await action.handler(undefined);
    expect(team.members()).toHaveLength(0);
    expect(notify).toHaveBeenCalledWith('Tu equipo quedó vacío.');
  });
});
