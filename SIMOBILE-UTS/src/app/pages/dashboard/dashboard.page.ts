import { Component, ChangeDetectorRef, ChangeDetectionStrategy } from '@angular/core';
import { ToastController } from '@ionic/angular/lazy';
import { ProductService } from '../../services/product.service';
import { TransactionService } from '../../services/transaction.service';

@Component({
  selector: 'app-dashboard',
  templateUrl: './dashboard.page.html',
  styleUrls: ['./dashboard.page.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false,
})
export class DashboardPage {
  totalProducts = 0;
  totalSales = 0;
  todayTransactionCount = 0;
  bestSelling: { productName: string; quantity: number } | null = null;

  constructor(
    private productService: ProductService,
    private transactionService: TransactionService,
    private toastCtrl: ToastController,
    private cdr: ChangeDetectorRef
  ) { }

  ionViewWillEnter() {
    this.loadData();
  }

  loadData(refresher?: any) {
    let completed = 0;
    const finishRefresh = () => {
      completed++;
      if (completed >= 2 && refresher?.target) {
        refresher.target.complete();
      }
    };

    this.productService.getAllProducts().subscribe({
      next: (products) => {
        this.totalProducts = products ? products.length : 0;
        finishRefresh();
        this.cdr.markForCheck();
        this.cdr.detectChanges();
      },
      error: async (err) => {
        console.error(err);
        finishRefresh();
        const toast = await this.toastCtrl.create({
          message: 'Gagal memuat jumlah produk dari server.',
          duration: 2500,
          color: 'danger',
          position: 'top'
        });
        await toast.present();
        this.cdr.markForCheck();
        this.cdr.detectChanges();
      }
    });

    this.transactionService.getAllTransactions().subscribe({
      next: (transactions) => {
        const list = transactions || [];
        this.todayTransactionCount = this.transactionService.getTodayTransactionsFromList(list).length;
        this.totalSales = this.transactionService.getTodayTotalSalesFromList(list);
        this.bestSelling = this.transactionService.getBestSellingProductTodayFromList(list);
        finishRefresh();
        this.cdr.markForCheck();
        this.cdr.detectChanges();
      },
      error: async (err) => {
        console.error(err);
        finishRefresh();
        const toast = await this.toastCtrl.create({
          message: 'Gagal memuat ringkasan transaksi dari server.',
          duration: 2500,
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