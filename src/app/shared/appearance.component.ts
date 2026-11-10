import { Component } from '@angular/core';
import { IonSelect, IonSelectOption } from '@ionic/angular';
import { AppearanceService } from '../services/appearance.service';
@Component({
  selector: 'app-appearance', standalone: true, imports: [IonSelect, IonSelectOption],
  template: `<ion-select class="theme-select" label="Apariencia" labelPlacement="stacked" [value]="appearance.mode()" (ionChange)="appearance.setMode($event.detail.value)" cancelText="Cancelar" okText="Aplicar"><ion-select-option value="system">Según el dispositivo</ion-select-option><ion-select-option value="light">Clara</ion-select-option><ion-select-option value="dark">Oscura</ion-select-option></ion-select>@if (appearance.error()) { <p role="alert">{{ appearance.error() }}</p> }`,
  styles: [`:host { display: block; margin: 20px 0; } ion-select { max-width: 360px; padding: 12px 16px; background: var(--ion-card-background); border: 1px solid var(--app-border); border-radius: 12px; } p { font-size: .85rem; color: var(--ion-color-danger); }`],
})
export class AppearanceComponent { constructor(public readonly appearance: AppearanceService) {} }
