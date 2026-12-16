import { Injectable } from '@angular/core';
import { ToastController } from '@ionic/angular/lazy';
import { Dexieservice, PendingTransaction } from './dexie.service';
import { ProductService } from './product.service';
import { TransactionService } from './transaction.service';

@Injectable({
  providedIn: 'root'
})
export class SyncService {
  isOnline: boolean = navigator.onLine;
  pendingCount: number = 0;
  private isSyncing: boolean = false;
  private onSyncFinishedCallback: (() => void) | null = null;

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
      this.isOnline = true;
      await this.showToast('Koneksi kembali aktif! Memulai sinkronisasi...', 'primary');
      await this.syncAll();
    });

    window.addEventListener('offline', async () => {
      this.isOnline = false;
      await this.showToast('Anda sedang Offline. Data dialihkan ke penyimpanan lokal.', 'warning');
    });
  }

  setOnSyncFinished(callback: (() => void) | null): void {
    this.onSyncFinishedCallback = callback;
  }

  async refreshPendingCount(): Promise<number> {
    this.pendingCount = await this.dexieService.getPendingCount();
    return this.pendingCount;
  }

  async syncAll(triggeredManually: boolean = false): Promise<void> {
    if (!navigator.onLine) {
      if (triggeredManually) {
        await this.showToast('Masih offline. Sinkronisasi berjalan otomatis saat internet menyala.', 'warning');
      }
      return;
    }

    if (this.isSyncing) {
      return;
    }

    this.isSyncing = true;
    try {
      const pendingList = await this.dexieService.getPendingTransactions();
      this.processQueue(pendingList, 0, 0, 0);
    } catch (err) {
      console.error('Gagal membaca antrean sinkronisasi:', err);
      this.isSyncing = false;
    }
  }

  private processQueue(
    pendingList: PendingTransaction[],
    index: number,
    syncedSuccess: number,
    rejectedCount: number
  ): void {
    if (index >= pendingList.length) {
      this.refreshCachesAfterSync(syncedSuccess, rejectedCount);
      return;
    }

    const pending = pendingList[index];
    this.transactionService
      .createTransaction(pending.customer, pending.items, pending.totalAmount, pending.paymentStatus)
      .subscribe({
        next: async (res: any) => {
          if (res && res.result === 'success') {
            if (pending.localId !== undefined) {
              try {
                await this.dexieService.markTransactionSynced(pending.localId);
              } catch (e) {
                console.error(e);
              }
            }
            this.processQueue(pendingList, index + 1, syncedSuccess + 1, rejectedCount);
          } else {
            console.error('Server menolak transaksi offline ID:', pending.localId, res?.message);
            this.processQueue(pendingList, index + 1, syncedSuccess, rejectedCount + 1);
          }
        },
        error: (err) => {
          console.error('Gagal sync transaksi lokal ID:', pending.localId, err);
          this.processQueue(pendingList, index + 1, syncedSuccess, rejectedCount);
        }
      });
  }

  private refreshCachesAfterSync(syncedSuccess: number, rejectedCount: number): void {
    this.productService.getAllProducts().subscribe({
      next: async (freshProducts) => {
        try {
          await this.dexieService.cacheProducts(freshProducts || []);
        } catch (err) {
          console.warn('Gagal update cache produk saat sync:', err);
        }
        this.transactionService.getAllTransactions().subscribe({
          next: async (freshTrx) => {
            try {
              await this.dexieService.cacheTransactions(freshTrx || []);
            } catch (err) {
              console.warn('Gagal update cache transaksi saat sync:', err);
            }
            await this.finishSync(syncedSuccess, rejectedCount);
          },
          error: async () => {
            await this.finishSync(syncedSuccess, rejectedCount);
          }
        });
      },
      error: async (err) => {
        console.warn('Gagal refresh cache produk saat sync:', err);
        await this.finishSync(syncedSuccess, rejectedCount);
      }
    });
  }

  private async finishSync(syncedSuccess: number, rejectedCount: number): Promise<void> {
    try {
      await this.refreshPendingCount();
    } catch (err) {
      console.error(err);
    } finally {
      this.isSyncing = false;
    }

    if (this.onSyncFinishedCallback) {
      this.onSyncFinishedCallback();
    }

    if (syncedSuccess > 0) {
      await this.showToast(
        `${syncedSuccess} transaksi offline berhasil disinkronkan ke server!`,
        'success'
      );
    }

    if (rejectedCount > 0) {
      await this.showToast(
        `${rejectedCount} transaksi offline ditolak server (periksa ketersediaan stok).`,
        'danger'
      );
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
