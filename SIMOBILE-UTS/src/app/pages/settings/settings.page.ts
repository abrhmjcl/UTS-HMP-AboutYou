import { Component, ChangeDetectorRef, ChangeDetectionStrategy } from '@angular/core';
import { AlertController } from '@ionic/angular/lazy';
import { ThemeService } from '../../services/theme.service';

@Component({
  selector: 'app-settings',
  templateUrl: './settings.page.html',
  styleUrls: ['./settings.page.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false,
})
export class SettingsPage {
  isLightMode: boolean = false;

  constructor(
    private themeService: ThemeService,
    private alertController: AlertController,
    private cdr: ChangeDetectorRef
  ) { }

  ionViewWillEnter() {
    this.isLightMode = !this.themeService.isDarkMode;
    this.cdr.markForCheck();
    this.cdr.detectChanges();
  }

  toggleLightMode(event: any) {
    const isChecked = event.detail.checked;
    this.isLightMode = isChecked;
    this.themeService.toggleTheme(isChecked);
    this.cdr.markForCheck();
    this.cdr.detectChanges();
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