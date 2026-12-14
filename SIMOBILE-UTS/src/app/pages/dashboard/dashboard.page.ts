import { Component, ChangeDetectorRef, ChangeDetectionStrategy } from '@angular/core';
import { ToastController } from '@ionic/angular/lazy';
import { ProductService } from '../../services/product.service';
import { TransactionService } from '../../services/transaction.service';
import { Dexieservice } from '../../services/dexie.service';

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
  isLoading = false;

  constructor(
    private productService: ProductService,
    private transactionService: TransactionService,
    private dexieService: Dexieservice,
    private toastCtrl: ToastController,
    private cdr: ChangeDetectorRef
  ) { }

  ionViewWillEnter() {
    this.loadData();
  }

  async loadData(refresher?: any) {
    this.isLoading = !refresher;
    this.cdr.markForCheck();
    this.cdr.detectChanges();

    if (!navigator.onLine) {
      await this.loadDashboardFromCache(refresher);
      return;
    }

    let completed = 0;
    const finishRefresh = () => {
      completed++;
      if (completed >= 2) {
        this.isLoading = false;
        if (refresher?.target) refresher.target.complete();
        this.cdr.markForCheck();
        this.cdr.detectChanges();
      }
    };

    this.productService.getAllProducts().subscribe({
      next: async (products) => {
        const list = products || [];
        this.totalProducts = list.length;
        await this.dexieService.cacheProducts(list);
        finishRefresh();
      },
      error: async (err) => {
        console.error(err);
        const cachedProducts = await this.dexieService.getCachedProducts();
        this.totalProducts = cachedProducts.length;
        finishRefresh();
        if (cachedProducts.length === 0) {
          const toast = await this.toastCtrl.create({
            message: 'Gagal memuat data produk dari server.',
            duration: 2500,
            color: 'warning',
            position: 'top'
          });
          await toast.present();
        }
      }
    });

    this.transactionService.getAllTransactions().subscribe({
      next: async (transactions) => {
        const list = transactions || [];
        await this.dexieService.cacheTransactions(list);
        this.applyTransactionStats(list);
        finishRefresh();
      },
      error: async (err) => {
        console.error(err);
        const cachedTrx = await this.dexieService.getCachedTransactions();
        this.applyTransactionStats(cachedTrx);
        finishRefresh();
        if (cachedTrx.length === 0) {
          const toast = await this.toastCtrl.create({
            message: 'Gagal memuat ringkasan dari server.',
            duration: 2500,
            color: 'warning',
            position: 'top'
          });
          await toast.present();
        }
      }
    });
  }

  private async loadDashboardFromCache(refresher?: any): Promise<void> {
    const cachedProducts = await this.dexieService.getCachedProducts();
    const cachedTrx = await this.dexieService.getCachedTransactions();
    this.totalProducts = cachedProducts.length;
    this.applyTransactionStats(cachedTrx);
    this.isLoading = false;
    if (refresher?.target) refresher.target.complete();
    this.cdr.markForCheck();
    this.cdr.detectChanges();
  }

  private applyTransactionStats(list: any[]): void {
    this.todayTransactionCount = this.transactionService.getTodayTransactionsFromList(list).length;
    this.totalSales = this.transactionService.getTodayTotalSalesFromList(list);
    this.bestSelling = this.transactionService.getBestSellingProductTodayFromList(list);
  }
}