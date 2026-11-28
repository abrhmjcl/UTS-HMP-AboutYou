import { Component, OnInit, ChangeDetectorRef, ChangeDetectionStrategy } from '@angular/core';
import { Router } from '@angular/router';
import { AlertController, LoadingController, ToastController } from '@ionic/angular/lazy';
import { CartService } from '../../services/cart.service';
import { TransactionService } from '../../services/transaction.service';
import { CartItem } from '../../models/cart-item.model';
import { Customer } from '../../models/transaction.model';

@Component({
  selector: 'app-cart',
  templateUrl: './cart.page.html',
  styleUrls: ['./cart.page.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false,
})
export class CartPage implements OnInit {
  cartItems: CartItem[] = [];
  cartTotal: number = 0;

  constructor(
    private cartService: CartService,
    private transactionService: TransactionService,
    private router: Router,
    private alertController: AlertController,
    private loadingCtrl: LoadingController,
    private toastCtrl: ToastController,
    private cdr: ChangeDetectorRef
  ) { }

  ngOnInit() {
    this.loadCart();
  }

  ionViewWillEnter() {
    this.loadCart();
  }

  loadCart() {
    this.cartItems = [...this.cartService.getCartItems()];
    this.cartTotal = this.cartService.getCartTotal();
    this.cdr.markForCheck();
    this.cdr.detectChanges();
  }

  increaseQty(productId: number) {
    const item = this.cartItems.find(i => i.product.id === productId);
    if (item) {
      this.cartService.updateQuantity(productId, item.quantity + 1);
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
    const alert = await this.alertController.create({
      header: 'Konfirmasi Checkout',
      message: `Total belanja Anda Rp ${this.cartTotal.toLocaleString('id-ID')}. Lanjutkan?`,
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
    const loading = await this.loadingCtrl.create({
      message: 'Memproses transaksi ke server...',
      spinner: 'circles'
    });
    await loading.present();

    const defaultCustomer: Customer = {
      id: 103,
      name: 'Pelanggan Kasir',
      phone: '-',
      address: 'Toko Bu Marni Surabaya'
    };

    this.transactionService.createTransaction(defaultCustomer, this.cartItems, this.cartTotal, 'PAID').subscribe({
      next: async (res: any) => {
        await loading.dismiss();
        if (res.result === 'success') {
          this.cartService.clearCart();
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
            message: res.message || 'Gagal menyimpan transaksi.',
            duration: 3000,
            color: 'danger',
            position: 'top'
          });
          await toast.present();
        }
      },
      error: async (err) => {
        console.error(err);
        await loading.dismiss();
        const toast = await this.toastCtrl.create({
          message: 'Koneksi gagal! Tidak dapat menyelesaikan checkout.',
          duration: 3000,
          color: 'danger',
          position: 'top'
        });
        await toast.present();
      }
    });
  }
}
