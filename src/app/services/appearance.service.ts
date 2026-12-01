import { DestroyRef, Injectable, signal } from '@angular/core';
import { Capacitor } from '@capacitor/core';
import { StatusBar, Style } from '@capacitor/status-bar';
export type ThemeMode = 'system' | 'light' | 'dark';
export const THEME_KEY = 'pokedex-ultimate.theme.v1';
@Injectable({ providedIn: 'root' })
export class AppearanceService {
  readonly mode = signal<ThemeMode>('system'); readonly error = signal('');
  private readonly media = typeof matchMedia === 'function' ? matchMedia('(prefers-color-scheme: dark)') : null;
  constructor(destroyRef: DestroyRef) {
    try { const saved = localStorage.getItem(THEME_KEY); if (saved === 'system' || saved === 'light' || saved === 'dark') this.mode.set(saved); } catch { this.error.set('No se pudo leer la preferencia de apariencia.'); }
    const update = () => this.apply(); this.media?.addEventListener('change', update); this.apply();
    destroyRef.onDestroy(() => this.media?.removeEventListener('change', update));
  }
  setMode(value: string): void {
    if (value !== 'system' && value !== 'light' && value !== 'dark') return;
    try { localStorage.setItem(THEME_KEY, value); this.mode.set(value); this.error.set(''); this.apply(); }
    catch { this.error.set('No se pudo guardar la apariencia. Revisá el almacenamiento.'); }
  }
  private apply(): void {
    const dark = this.mode() === 'dark' || (this.mode() === 'system' && Boolean(this.media?.matches));
    document.documentElement.classList.toggle('app-dark', dark);
    document.documentElement.classList.toggle('ion-palette-dark', dark);
    document.documentElement.style.colorScheme = dark ? 'dark' : 'light';
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#111827' : '#f8fafc');
    if (Capacitor.isNativePlatform()) {
      void StatusBar.setStyle({ style: dark ? Style.Dark : Style.Light }).catch(() => {
        this.error.set('El tema se aplicó, pero no se pudo ajustar la barra de estado.');
      });
    }
  }
}
