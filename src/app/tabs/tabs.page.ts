import { Component } from '@angular/core';
import { IonTabs, IonTabBar, IonTabButton, IonIcon, IonLabel, IonBadge } from '@ionic/angular';
import { addIcons } from 'ionicons';
import { compassOutline, layersOutline, shieldCheckmarkOutline } from 'ionicons/icons';
import { TeamService } from '../services/team.service';
@Component({
  selector: 'app-tabs', standalone: true, templateUrl: 'tabs.page.html', styleUrls: ['tabs.page.scss'],
  imports: [IonTabs, IonTabBar, IonTabButton, IonIcon, IonLabel, IonBadge],
})
export class TabsPage {
  constructor(public team: TeamService) { addIcons({ compassOutline, layersOutline, shieldCheckmarkOutline }); }
}
