import { Component, OnInit, ChangeDetectorRef, ChangeDetectionStrategy } from '@angular/core';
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
export class DashboardPage implements OnInit {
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

  ngOnInit() {
    this.loadData();
  }

  ionViewWillEnter() {
    this.loadData();
  }

  loadData() {
    this.productService.getAllProducts().subscribe({
      next: (products) => {
        this.totalProducts = products ? products.length : 0;
        this.cdr.markForCheck();
        this.cdr.detectChanges();
      },
      error: async (err) => {
        console.error(err);
        const toast = await this.toastCtrl.create({
          message: 'Gagal memuat jumlah produk dari server.',
          duration: 2500,
          color: 'danger',
          position: 'top'
        });
        await toast.present();
      }
    });

    this.transactionService.getAllTransactions().subscribe({
      next: (transactions) => {
        const list = transactions || [];
        this.todayTransactionCount = this.transactionService.getTodayTransactionsFromList(list).length;
        this.totalSales = this.transactionService.getTodayTotalSalesFromList(list);
        this.bestSelling = this.transactionService.getBestSellingProductTodayFromList(list);
        this.cdr.markForCheck();
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error(err);
      }
    });
  }
}
