import { Component, ChangeDetectorRef, ChangeDetectionStrategy } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { LoadingController, ToastController } from '@ionic/angular/lazy';
import { TransactionService } from '../../services/transaction.service';
import { Dexieservice } from '../../services/dexie.service';
import { Transaction } from '../../models/transaction.model';

@Component({
  selector: 'app-transaction-detail',
  templateUrl: './transaction-detail.page.html',
  styleUrls: ['./transaction-detail.page.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false,
})
export class TransactionDetailPage {
  transaction: Transaction | undefined;

  constructor(
    private route: ActivatedRoute,
    private transactionService: TransactionService,
    private dexieService: Dexieservice,
    private loadingCtrl: LoadingController,
    private toastCtrl: ToastController,
    private cdr: ChangeDetectorRef
  ) { }

  ionViewWillEnter() {
    const idParam = this.route.snapshot.paramMap.get('id');
    if (idParam) {
      this.loadDetail(parseInt(idParam, 10));
    }
  }

  async loadDetail(id: number) {
    const loading = await this.loadingCtrl.create({
      message: 'Memuat detail transaksi...',
      spinner: 'circles'
    });
    await loading.present();

    if (!navigator.onLine) {
      await this.loadFromCache(id, loading);
      return;
    }

    this.transactionService.getTransactionById(id).subscribe({
      next: async (data) => {
        this.transaction = data;
        await loading.dismiss();
        this.cdr.markForCheck();
        this.cdr.detectChanges();
      },
      error: async (err) => {
        console.error(err);
        await this.loadFromCache(id, loading);
      }
    });
  }

  private async loadFromCache(id: number, loading: HTMLIonLoadingElement): Promise<void> {
    await loading.dismiss();
    const cached = await this.dexieService.getCachedTransactionById(id);
    this.transaction = cached;
    const toast = await this.toastCtrl.create({
      message: cached ? 'Menampilkan detail transaksi dari cache offline.' : 'Gagal memuat detail transaksi.',
      duration: 2500,
      color: cached ? 'warning' : 'danger',
      position: 'top'
    });
    await toast.present();
    this.cdr.markForCheck();
    this.cdr.detectChanges();
  }
}