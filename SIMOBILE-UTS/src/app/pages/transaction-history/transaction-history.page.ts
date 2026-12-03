import { Component, ChangeDetectorRef, ChangeDetectionStrategy } from '@angular/core';
import { LoadingController, ToastController } from '@ionic/angular/lazy';
import { TransactionService } from '../../services/transaction.service';
import { Dexieservice } from '../../services/dexie.service';
import { Transaction } from '../../models/transaction.model';

@Component({
  selector: 'app-transaction-history',
  templateUrl: './transaction-history.page.html',
  styleUrls: ['./transaction-history.page.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false,
})
export class TransactionHistoryPage {
  transactions: Transaction[] = [];

  constructor(
    private transactionService: TransactionService,
    private dexieService: Dexieservice,
    private loadingCtrl: LoadingController,
    private toastCtrl: ToastController,
    private cdr: ChangeDetectorRef
  ) { }

  ionViewWillEnter() {
    this.loadTransactions();
  }

  async loadTransactions() {
    const loading = await this.loadingCtrl.create({
      message: 'Memuat riwayat transaksi...',
      spinner: 'circles'
    });
    await loading.present();

    if (!navigator.onLine) {
      await this.loadFromCache(loading);
      return;
    }

    this.transactionService.getAllTransactions().subscribe({
      next: async (data) => {
        this.transactions = data || [];
        await this.dexieService.cacheTransactions(this.transactions);
        await loading.dismiss();
        this.cdr.markForCheck();
        this.cdr.detectChanges();
      },
      error: async (err) => {
        console.error(err);
        await this.loadFromCache(loading);
      }
    });
  }

  private async loadFromCache(loading: HTMLIonLoadingElement): Promise<void> {
    await loading.dismiss();
    const cached = await this.dexieService.getCachedTransactions();
    this.transactions = cached;
    const toast = await this.toastCtrl.create({
      message: cached.length > 0 ? 'Mode Offline: Menampilkan riwayat transaksi dari cache.' : 'Belum ada cache transaksi saat offline.',
      duration: 2500,
      color: cached.length > 0 ? 'warning' : 'danger',
      position: 'top'
    });
    await toast.present();
    this.cdr.markForCheck();
    this.cdr.detectChanges();
  }
}