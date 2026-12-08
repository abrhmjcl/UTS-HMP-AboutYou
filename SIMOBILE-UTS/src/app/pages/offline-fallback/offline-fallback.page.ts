import { Component, OnInit, OnDestroy, ChangeDetectorRef, ChangeDetectionStrategy } from '@angular/core';
import { Router } from '@angular/router';
import { ToastController } from '@ionic/angular/lazy';
import { Dexieservice } from '../../services/dexie.service';

@Component({
  selector: 'app-offline-fallback',
  templateUrl: './offline-fallback.page.html',
  styleUrls: ['./offline-fallback.page.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false,
})
export class OfflineFallbackPage implements OnInit, OnDestroy {
  isOnline: boolean = navigator.onLine;
  hasCachedProducts: boolean = false;
  checking: boolean = false;

  private handleOnline = () => {
    this.isOnline = true;
    this.cdr.markForCheck();
    this.cdr.detectChanges();
  };

  private handleOffline = () => {
    this.isOnline = false;
    this.cdr.markForCheck();
    this.cdr.detectChanges();
  };

  constructor(
    private router: Router,
    private toastCtrl: ToastController,
    private dexieService: Dexieservice,
    private cdr: ChangeDetectorRef
  ) {}

  async ngOnInit() {
    window.addEventListener('online', this.handleOnline);
    window.addEventListener('offline', this.handleOffline);
    await this.checkCacheStatus();
  }

  async ionViewWillEnter() {
    this.isOnline = navigator.onLine;
    await this.checkCacheStatus();
  }

  private async checkCacheStatus(): Promise<void> {
    const cached = await this.dexieService.getCachedProducts();
    this.hasCachedProducts = cached.length > 0;
    this.cdr.markForCheck();
    this.cdr.detectChanges();
  }

  async retryConnection() {
    this.checking = true;
    this.isOnline = navigator.onLine;
    this.cdr.markForCheck();
    this.cdr.detectChanges();

    if (this.isOnline) {
      const toast = await this.toastCtrl.create({
        message: 'Koneksi internet kembali aktif!',
        duration: 2000,
        color: 'success',
        position: 'top'
      });
      await toast.present();
      this.router.navigateByUrl('/tabs/products', { replaceUrl: true });
    } else {
      const toast = await this.toastCtrl.create({
        message: 'Masih offline. Periksa Wi-Fi atau paket data Anda.',
        duration: 2500,
        color: 'warning',
        position: 'top'
      });
      await toast.present();
    }

    this.checking = false;
    this.cdr.markForCheck();
    this.cdr.detectChanges();
  }

  async goToCachedProducts() {
    await this.checkCacheStatus();
    if (this.hasCachedProducts || this.isOnline) {
      this.router.navigateByUrl('/tabs/products', { replaceUrl: true });
    } else {
      const toast = await this.toastCtrl.create({
        message: 'Belum ada cache produk. Membuka informasi Lokasi Cabang.',
        duration: 2500,
        color: 'warning',
        position: 'top'
      });
      await toast.present();
      this.router.navigateByUrl('/tabs/branches', { replaceUrl: true });
    }
  }

  ngOnDestroy() {
    window.removeEventListener('online', this.handleOnline);
    window.removeEventListener('offline', this.handleOffline);
  }
}
