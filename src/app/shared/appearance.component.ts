import { Component } from '@angular/core';
import { IonSelect, IonSelectOption } from '@ionic/angular';
import { AppearanceService } from '../services/appearance.service';
import { addIcons } from 'ionicons';
import { contrastOutline } from 'ionicons/icons';
@Component({
  selector: 'app-appearance', standalone: true, imports: [IonSelect, IonSelectOption],
  template: `<ion-select class="theme-select" aria-label="Cambiar apariencia" title="Cambiar apariencia" interface="alert" [interfaceOptions]="{ header: 'Apariencia' }" selectedText="" toggleIcon="contrast-outline" [value]="appearance.mode()" (ionChange)="appearance.setMode($event.detail.value)" cancelText="Cancelar" okText="Aplicar"><ion-select-option value="system">Según el dispositivo</ion-select-option><ion-select-option value="light">Clara</ion-select-option><ion-select-option value="dark">Oscura</ion-select-option></ion-select>@if (appearance.error()) { <p role="alert">{{ appearance.error() }}</p> }`,
  styles: [`:host { display: block; flex: 0 0 44px; position: relative; } ion-select { box-sizing: border-box; width: 44px; height: 44px; min-height: 44px; padding: 0; color: var(--ion-text-color); background: var(--app-soft); border: 1px solid var(--app-border); border-radius: 50%; } ion-select::part(container) { justify-content: center; } ion-select::part(text) { display: none; } ion-select::part(icon) { position: absolute; inset: 0; width: 22px; height: 22px; opacity: 1; margin: auto; } ion-select:focus-within { outline: 2px solid var(--ion-color-primary); outline-offset: 2px; } p { position: absolute; right: 0; width: 240px; padding: 12px; background: var(--ion-card-background); border: 1px solid var(--app-border); font-size: .85rem; color: var(--ion-color-danger); z-index: 10; }`],
})
export class AppearanceComponent { constructor(public readonly appearance: AppearanceService) { addIcons({ contrastOutline }); } }
