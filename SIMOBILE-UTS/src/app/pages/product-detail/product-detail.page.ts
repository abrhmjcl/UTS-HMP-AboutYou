import { Component, ChangeDetectorRef, ChangeDetectionStrategy } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { AlertController, LoadingController, ToastController } from '@ionic/angular/lazy';
import { ProductService } from '../../services/product.service';
import { CartService } from '../../services/cart.service';
import { Product } from '../../models/product.model';
import { Dexieservice } from '../../services/dexie.service';

@Component({
  selector: 'app-product-detail',
  templateUrl: './product-detail.page.html',
  styleUrls: ['./product-detail.page.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false,
})
export class ProductDetailPage {
  product: Product | undefined;
  profit: number = 0;

  constructor(
    private route: ActivatedRoute,
    private productService: ProductService,
    private cartService: CartService,
    private router: Router,
    private alertCtrl: AlertController,
    private loadingCtrl: LoadingController,
    private toastCtrl: ToastController,
    private cdr: ChangeDetectorRef,
    private dexieService: Dexieservice
  ) { }

  ionViewWillEnter() {
    const idParam = this.route.snapshot.paramMap.get('id');
    if (idParam) {
      this.loadProduct(parseInt(idParam, 10));
    }
  }

  async loadProduct(id: number) {
    const loading = await this.loadingCtrl.create({
      message: 'Memuat detail produk...',
      spinner: 'circles'
    });
    await loading.present();

    if (!navigator.onLine) {
      await this.loadProductFromCache(id, loading);
      return;
    }

    this.productService.getProductById(id).subscribe({
      next: async (data) => {
        this.product = data;
        if (this.product) {
          this.profit = this.product.sellingPrice - this.product.purchasePrice;
          await this.dexieService.cacheSingleProduct(this.product);
        }
        await loading.dismiss();
        this.cdr.markForCheck();
        this.cdr.detectChanges();
      },
      error: async (err) => {
        console.error(err);
        await this.loadProductFromCache(id, loading);
      }
    });
  }

  private async loadProductFromCache(id: number, loading: HTMLIonLoadingElement): Promise<void> {
    await loading.dismiss();

    try {
      const cached = await this.dexieService.getCachedProductById(id);
      if (cached) {
        this.product = cached;
        this.profit = cached.sellingPrice - cached.purchasePrice;
        const toast = await this.toastCtrl.create({
          message: 'Menampilkan detail produk dari cache offline.',
          duration: 2200,
          color: 'warning',
          position: 'top'
        });
        await toast.present();
      } else {
        this.product = undefined;
        const toast = await this.toastCtrl.create({
          message: 'Gagal memuat detail produk (tidak tersedia di cache offline).',
          duration: 3000,
          color: 'danger',
          position: 'top'
        });
        await toast.present();
      }
    } catch (err) {
      console.error(err);
      this.product = undefined;
    }

    this.cdr.markForCheck();
    this.cdr.detectChanges();
  }

  async addToCart() {
    if (this.product && this.product.stock > 0) {
      const added = this.cartService.addToCart(this.product);
      if (added) {
        this.router.navigate(['/cart']);
      } else {
        const toast = await this.toastCtrl.create({
          message: 'Jumlah di keranjang sudah mencapai batas stok yang tersedia!',
          duration: 2500,
          color: 'danger',
          position: 'top'
        });
        await toast.present();
      }
    }
  }

  editProduct() {
    if (this.product) {
      this.router.navigate(['/product-form'], { queryParams: { id: this.product.id } });
    }
  }

  async confirmDelete() {
    if (!this.product) return;
    const alert = await this.alertCtrl.create({
      header: 'Hapus Produk',
      message: `Yakin ingin menghapus "${this.product.name}" dari database?`,
      buttons: [
        { text: 'Batal', role: 'cancel' },
        {
          text: 'Hapus',
          role: 'destructive',
          handler: () => {
            this.deleteProduct();
          }
        }
      ]
    });
    await alert.present();
  }

  async deleteProduct() {
    if (!this.product) return;

    if (!navigator.onLine) {
      const toast = await this.toastCtrl.create({
        message: 'Mode Offline: Menghapus produk dari server membutuhkan koneksi internet.',
        duration: 3000,
        color: 'warning',
        position: 'top'
      });
      await toast.present();
      return;
    }

    const loading = await this.loadingCtrl.create({
      message: 'Menghapus produk...',
      spinner: 'circles'
    });
    await loading.present();

    const deletedId = this.product.id;

    this.productService.deleteProduct(deletedId).subscribe({
      next: async (res: any) => {
        await loading.dismiss();
        if (res && res.result === 'success') {
          try {
            await this.dexieService.removeCachedProduct(deletedId);
          } catch (e) {
            console.error(e);
          }
          this.cartService.removeFromCart(deletedId);

          const toast = await this.toastCtrl.create({
            message: 'Produk berhasil dihapus dari database!',
            duration: 2000,
            color: 'success',
            position: 'top'
          });
          await toast.present();
          this.router.navigate(['/tabs/products'], { queryParams: { refresh: Date.now() } });
        } else {
          const toast = await this.toastCtrl.create({
            message: res?.message || 'Gagal menghapus produk.',
            duration: 3000,
            color: 'danger',
            position: 'top'
          });
          await toast.present();
          this.cdr.markForCheck();
          this.cdr.detectChanges();
        }
      },
      error: async (err) => {
        console.error(err);
        await loading.dismiss();
        const toast = await this.toastCtrl.create({
          message: 'Error koneksi saat menghapus produk.',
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


  onImageError(event: any) {
    event.target.src = 'assets/images/default-product.png';
  }
}