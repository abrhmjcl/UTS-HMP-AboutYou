import { Component, ChangeDetectorRef, ChangeDetectionStrategy } from '@angular/core';
import { Router } from '@angular/router';
import { AlertController, LoadingController, ToastController } from '@ionic/angular/lazy';
import { CartService } from '../../services/cart.service';
import { TransactionService } from '../../services/transaction.service';
import { CartItem } from '../../models/cart-item.model';
import { Customer } from '../../models/transaction.model';
import { Dexieservice } from '../../services/dexie.service';
import { SyncService } from '../../services/sync.service';

@Component({
  selector: 'app-cart',
  templateUrl: './cart.page.html',
  styleUrls: ['./cart.page.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false,
})
export class CartPage {
  cartItems: CartItem[] = [];
  cartTotal: number = 0;

  customerName: string = '';
  customerPhone: string = '';
  customerAddress: string = '';
  pendingCount: number = 0;

  constructor(
    private cartService: CartService,
    private transactionService: TransactionService,
    private router: Router,
    private alertController: AlertController,
    private loadingCtrl: LoadingController,
    private toastCtrl: ToastController,
    private cdr: ChangeDetectorRef,
    private dexieService: Dexieservice,
    public syncService: SyncService
  ) { }

  async ionViewWillEnter() {
    this.loadCart();
    this.pendingCount = await this.syncService.refreshPendingCount();
    this.syncService.setOnSyncFinished(() => {
      this.pendingCount = this.syncService.pendingCount;
      this.cdr.markForCheck();
      this.cdr.detectChanges();
    });
    this.cdr.markForCheck();
    this.cdr.detectChanges();
  }

  ionViewWillLeave() {
    this.syncService.setOnSyncFinished(null);
  }

  onImageError(event: any) {
    event.target.src = 'assets/images/default-product.png';
  }

  private async saveOfflineCheckout(customerPayload: Customer, loading?: HTMLIonLoadingElement) {
    await this.dexieService.queueTransaction({
      customer: customerPayload,
      items: [...this.cartItems],
      totalAmount: this.cartTotal,
      paymentStatus: 'PAID',
      createdAt: new Date().toISOString(),
      synced: 0
    });

    await this.dexieService.decrementCachedStock(this.cartItems);
    this.cartService.clearCart();
    this.customerName = '';
    this.customerPhone = '';
    this.customerAddress = '';
    this.loadCart();
    this.pendingCount = await this.syncService.refreshPendingCount();
    if (loading) await loading.dismiss();

    this.cdr.markForCheck();
    this.cdr.detectChanges();

    const toast = await this.toastCtrl.create({
      message: 'Offline: Transaksi masuk antrian lokal dan akan otomatis terkirim saat online.',
      duration: 3000,
      color: 'warning',
      position: 'top'
    });
    await toast.present();
  }

  trackByItemId(index: number, item: CartItem): number {
    return item.product.id;
  }

  loadCart() {
    this.cartItems = [...this.cartService.getCartItems()];
    this.cartTotal = this.cartService.getCartTotal();
    this.cdr.markForCheck();
    this.cdr.detectChanges();
  }

  async increaseQty(productId: number) {
    const item = this.cartItems.find(i => i.product.id === productId);
    if (item) {
      const updated = this.cartService.updateQuantity(productId, item.quantity + 1);
      if (!updated) {
        const toast = await this.toastCtrl.create({
          message: `Stok ${item.product.name} hanya tersisa ${item.product.stock}!`,
          duration: 2000,
          color: 'danger',
          position: 'top'
        });
        await toast.present();
      }
      this.loadCart();
    }
  }

  decreaseQty(productId: number) {
    const item = this.cartItems.find(i => i.product.id === productId);
    if (item) {
      this.cartService.updateQuantity(productId, item.quantity - 1);
      this.loadCart();
    }
  }

  removeItem(productId: number) {
    this.cartService.removeFromCart(productId);
    this.loadCart();
  }

  async confirmCheckout() {
    if (this.cartItems.length === 0) return;
    const namaPembeli = this.customerName.trim() || 'Pelanggan Kasir';
    const alert = await this.alertController.create({
      header: 'Konfirmasi Checkout',
      message: `Pelanggan: ${namaPembeli}. Total belanja Rp ${this.cartTotal.toLocaleString('id-ID')}. Lanjutkan?`,
      buttons: [
        { text: 'Batal', role: 'cancel' },
        {
          text: 'Checkout',
          handler: () => {
            this.processCheckout();
          }
        }
      ]
    });

    await alert.present();
  }

  async processCheckout() {
    if (this.cartItems.length === 0) return;

    const loading = await this.loadingCtrl.create({
      message: 'Memproses transaksi ke server...',
      spinner: 'circles'
    });
    await loading.present();

    const customerPayload: Customer = this.customerName.trim()
      ? {
        id: 0,
        name: this.customerName.trim(),
        phone: this.customerPhone.trim() || '-',
        address: this.customerAddress.trim() || 'Surabaya'
      }
      : {
        id: 103,
        name: 'Pelanggan Kasir',
        phone: '-',
        address: 'Toko Bu Marni Surabaya'
      };

    if (!navigator.onLine) {
      await this.saveOfflineCheckout(customerPayload, loading);
      return;
    }

    this.transactionService.createTransaction(customerPayload, this.cartItems, this.cartTotal, 'PAID').subscribe({
      next: async (res: any) => {
        await loading.dismiss();
        if (res && res.result === 'success') {
          try {
            await this.dexieService.decrementCachedStock(this.cartItems);
          } catch (e) {
            console.error(e);
          }
          this.cartService.clearCart();
          this.customerName = '';
          this.customerPhone = '';
          this.customerAddress = '';
          this.loadCart();
          const toast = await this.toastCtrl.create({
            message: `Transaksi ${res.transactionId} berhasil disimpan!`,
            duration: 2500,
            color: 'success',
            position: 'top'
          });
          await toast.present();
          this.router.navigate(['/tabs/transactions']);
        } else {
          const toast = await this.toastCtrl.create({
            message: res?.message || 'Gagal menyimpan transaksi.',
            duration: 3000,
            color: 'danger',
            position: 'top'
          });
          await toast.present();
        }
      },
      error: async (err) => {
        console.error(err);
        await this.saveOfflineCheckout(customerPayload, loading);
      }
    });
  }
}
