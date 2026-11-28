import { Component, OnInit, ChangeDetectorRef, ChangeDetectionStrategy } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { AlertController, LoadingController, ToastController } from '@ionic/angular/lazy';
import { ProductService } from '../../services/product.service';
import { CartService } from '../../services/cart.service';
import { Product } from '../../models/product.model';

@Component({
  selector: 'app-product-detail',
  templateUrl: './product-detail.page.html',
  styleUrls: ['./product-detail.page.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false,
})
export class ProductDetailPage implements OnInit {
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
    private cdr: ChangeDetectorRef
  ) { }

  ngOnInit() {
    const idParam = this.route.snapshot.paramMap.get('id');
    if (idParam) {
      this.loadProduct(parseInt(idParam, 10));
    }
  }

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

    this.productService.getProductById(id).subscribe({
      next: async (data) => {
        this.product = data;
        if (this.product) {
          this.profit = this.product.sellingPrice - this.product.purchasePrice;
        }
        await loading.dismiss();
        this.cdr.markForCheck();
        this.cdr.detectChanges();
      },
      error: async (err) => {
        console.error(err);
        await loading.dismiss();
        const toast = await this.toastCtrl.create({
          message: 'Gagal memuat detail produk.',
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

  addToCart() {
    if (this.product && this.product.stock > 0) {
      this.cartService.addToCart(this.product);
      this.router.navigate(['/cart']);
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
    const loading = await this.loadingCtrl.create({
      message: 'Menghapus produk...',
      spinner: 'circles'
    });
    await loading.present();

    this.productService.deleteProduct(this.product.id).subscribe({
      next: async (res: any) => {
        await loading.dismiss();
        if (res.result === 'success') {
          const toast = await this.toastCtrl.create({
            message: 'Produk berhasil dihapus dari database!',
            duration: 2000,
            color: 'success',
            position: 'top'
          });
          await toast.present();
          this.router.navigate(['/tabs/products']);
        } else {
          const toast = await this.toastCtrl.create({
            message: res.message || 'Gagal menghapus produk.',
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
          message: 'Error koneksi saat menghapus produk.',
          duration: 3000,
          color: 'danger',
          position: 'top'
        });
        await toast.present();
      }
    });
  }

  onImageError(event: any) {
    event.target.src = 'assets/images/default-product.png';
  }
}
