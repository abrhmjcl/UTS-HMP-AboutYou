import { Component, OnInit, ChangeDetectorRef, ChangeDetectionStrategy } from '@angular/core';
import { LoadingController, ToastController } from '@ionic/angular/lazy';
import { TransactionService } from '../../services/transaction.service';
import { Transaction } from '../../models/transaction.model';

@Component({
  selector: 'app-transaction-history',
  templateUrl: './transaction-history.page.html',
  styleUrls: ['./transaction-history.page.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false,
})
export class TransactionHistoryPage implements OnInit {
  transactions: Transaction[] = [];

  constructor(
    private transactionService: TransactionService,
    private loadingCtrl: LoadingController,
    private toastCtrl: ToastController,
    private cdr: ChangeDetectorRef
  ) { }

  ngOnInit() {
    this.loadTransactions();
  }

  ionViewWillEnter() {
    this.loadTransactions();
  }

  async loadTransactions() {
    const loading = await this.loadingCtrl.create({
      message: 'Memuat riwayat transaksi...',
      spinner: 'circles'
    });
    await loading.present();

    this.transactionService.getAllTransactions().subscribe({
      next: async (data) => {
        this.transactions = data || [];
        await loading.dismiss();
        this.cdr.markForCheck();
        this.cdr.detectChanges();
      },
      error: async (err) => {
        console.error(err);
        await loading.dismiss();
        const toast = await this.toastCtrl.create({
          message: 'Gagal memuat transaksi dari server.',
          duration: 3000,
          color: 'danger',
          position: 'top'
        });
        await toast.present();
        this.cdr.markForCheck();
        this.cdr.detectChanges();
      }
    });
  }
}