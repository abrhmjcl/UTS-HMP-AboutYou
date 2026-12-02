import { Injectable } from '@angular/core';
import { BehaviorSubject, firstValueFrom } from 'rxjs';
import { ToastController } from '@ionic/angular/lazy';
import { Dexieservice } from './dexie.service';
import { ProductService } from './product.service';
import { TransactionService } from './transaction.service';

@Injectable({
  providedIn: 'root'
})
export class SyncService {
  isOnline$ = new BehaviorSubject<boolean>(navigator.onLine);
  pendingCount$ = new BehaviorSubject<number>(0);
  private isSyncing = false;

  constructor(
    private dexieService: Dexieservice,
    private productService: ProductService,
    private transactionService: TransactionService,
    private toastCtrl: ToastController
  ) {
    this.initNetworkListeners();
    this.refreshPendingCount();

    if (navigator.onLine) {
      this.syncAll();
    }
  }

  private initNetworkListeners(): void {
    window.addEventListener('online', async () => {
      this.isOnline$.next(true);
      await this.showToast('Koneksi kembali aktif! Memulai sinkronisasi...', 'primary');
      await this.syncAll();
    });

    window.addEventListener('offline', async () => {
      this.isOnline$.next(false);
      await this.showToast('Anda sedang Offline. Data dialihkan ke penyimpanan lokal.', 'warning');
    });
  }

  async refreshPendingCount(): Promise<void> {
    const count = await this.dexieService.getPendingCount();
    this.pendingCount$.next(count);
  }

  async syncAll(): Promise<void> {
    if (this.isSyncing || !navigator.onLine) {
      return;
    }
    this.isSyncing = true;

    try {
      const pendingList = await this.dexieService.getPendingTransactions();
      let syncedSuccess = 0;

      for (const pending of pendingList) {
        try {
          await firstValueFrom(
            this.transactionService.createTransaction(
              pending.customer,
              pending.items,
              pending.totalAmount,
              pending.paymentStatus
            )
          );
          if (pending.localId !== undefined) {
            await this.dexieService.markTransactionSynced(pending.localId);
          }
          syncedSuccess++;
        } catch (err) {
          console.error('Gagal sync transaksi lokal ID:', pending.localId, err);
        }
      }

      // Segarkan cache produk di IndexedDB agar stok terbaru dari MySQL tersimpan
      try {
        const freshProducts = await firstValueFrom(this.productService.getAllProducts());
        await this.dexieService.cacheProducts(freshProducts);
      } catch (err) {
        console.warn('Gagal refresh cache produk saat sync:', err);
      }

      await this.refreshPendingCount();

      if (syncedSuccess > 0) {
        await this.showToast(
          `${syncedSuccess} transaksi offline berhasil disinkronkan ke server!`,
          'success'
        );
      }
    } finally {
      this.isSyncing = false;
    }
  }

  private async showToast(message: string, color: string): Promise<void> {
    const toast = await this.toastCtrl.create({
      message,
      duration: 2800,
      color,
      position: 'top'
    });
    await toast.present();
  }
}