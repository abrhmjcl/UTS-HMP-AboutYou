import { Component } from '@angular/core';
import { AlertController } from '@ionic/angular/lazy';
import { ThemeService } from './services/theme.service';
import { SyncService } from './services/sync.service';
import { defineCustomElements } from '@ionic/pwa-elements/loader';

@Component({
  selector: 'app-root',
  templateUrl: 'app.component.html',
  styleUrls: ['app.component.scss'],
  standalone: false,
})
export class AppComponent {
  constructor(
    private alertController: AlertController,
    private themeService: ThemeService,
    private syncService: SyncService
  ) {
    this.themeService.loadInitialTheme();
    defineCustomElements(window);
  }

  async logout() {
    const alert = await this.alertController.create({
      header: 'Konfirmasi Logout',
      message: 'Apakah Anda yakin ingin keluar dari aplikasi?',
      buttons: [
        { text: 'Batal', role: 'cancel' },
        {
          text: 'Keluar',
          role: 'destructive',
          handler: () => {
            window.location.reload();
          }
        }
      ]
    });
    await alert.present();
  }
}