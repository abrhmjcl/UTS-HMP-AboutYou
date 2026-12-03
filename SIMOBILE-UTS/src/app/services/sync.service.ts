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
    const pendingList = await this.dexieService.getPendingTransactions();
    this.processQueue(pendingList, 0, 0);
  }

  private processQueue(pendingList: PendingTransaction[], index: number, syncedSuccess: number): void {
    if (index >= pendingList.length) {
      this.refreshCachesAfterSync(syncedSuccess);
      return;
    }

    const pending = pendingList[index];
    this.transactionService
      .createTransaction(pending.customer, pending.items, pending.totalAmount, pending.paymentStatus)
      .subscribe({
        next: async (res: any) => {
          if (res && res.result === 'success') {
            if (pending.localId !== undefined) {
              await this.dexieService.markTransactionSynced(pending.localId);
            }
            this.processQueue(pendingList, index + 1, syncedSuccess + 1);
          } else {
            console.error('Server menolak transaksi offline ID:', pending.localId, res?.message);
            this.processQueue(pendingList, index + 1, syncedSuccess);
          }
        },
        error: (err) => {
          console.error('Gagal sync transaksi lokal ID:', pending.localId, err);
          this.processQueue(pendingList, index + 1, syncedSuccess);
        }
      });
  }

  private refreshCachesAfterSync(syncedSuccess: number): void {
    this.productService.getAllProducts().subscribe({
      next: async (freshProducts) => {
        await this.dexieService.cacheProducts(freshProducts || []);
        this.transactionService.getAllTransactions().subscribe({
          next: async (freshTrx) => {
            await this.dexieService.cacheTransactions(freshTrx || []);
            await this.finishSync(syncedSuccess);
          },
          error: async () => {
            await this.finishSync(syncedSuccess);
          }
        });
      },
      error: async (err) => {
        console.warn('Gagal refresh cache produk saat sync:', err);
        await this.finishSync(syncedSuccess);
      }
    });
  }

  private async finishSync(syncedSuccess: number): Promise<void> {
    await this.refreshPendingCount();
    this.isSyncing = false;

    if (this.onSyncFinishedCallback) {
      this.onSyncFinishedCallback();
    }

    if (syncedSuccess > 0) {
      await this.showToast(
        `${syncedSuccess} transaksi offline berhasil disinkronkan ke server!`,
        'success'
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
