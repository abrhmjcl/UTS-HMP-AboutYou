import { Component, ChangeDetectorRef, ChangeDetectionStrategy } from '@angular/core';
import { Router } from '@angular/router';
import { ProductService } from '../../services/product.service';
import { CartService } from '../../services/cart.service';
import { Product } from '../../models/product.model';
import { AnimationController, LoadingController, ToastController } from '@ionic/angular/lazy';
import { fadeInProductsAnimation } from '../../animations/product-fade-in.animation';

@Component({
  selector: 'app-product-list',
  templateUrl: './product-list.page.html',
  styleUrls: ['./product-list.page.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false,
})
export class ProductListPage {
  products: Product[] = [];
  filteredProducts: Product[] = [];
  searchTerm: string = '';

  constructor(
    private productService: ProductService,
    private cartService: CartService,
    private router: Router,
    private animationCtrl: AnimationController,
    private loadingCtrl: LoadingController,
    private toastCtrl: ToastController,
    private cdr: ChangeDetectorRef
  ) { }

  ionViewWillEnter() {
    this.loadProducts();
  }

  async loadProducts(refresher?: any) {
    let loading: HTMLIonLoadingElement | null = null;
    if (!refresher) {
      loading = await this.loadingCtrl.create({
        message: 'Memuat katalog produk...',
        spinner: 'circles'
      });
      await loading.present();
    }

    this.productService.getAllProducts().subscribe({
      next: async (data) => {
        this.products = data || [];
        this.filterProducts();
        if (loading) await loading.dismiss();
        if (refresher?.target) refresher.target.complete();
        this.cdr.markForCheck();
        this.cdr.detectChanges();
        fadeInProductsAnimation(this.animationCtrl);
      },
      error: async (err) => {
        console.error(err);
        if (loading) await loading.dismiss();
        if (refresher?.target) refresher.target.complete();
        const toast = await this.toastCtrl.create({
          message: 'Gagal mengambil produk dari server.',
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

  filterProducts() {
    if (!this.searchTerm || this.searchTerm.trim() === '') {
      this.filteredProducts = [...this.products];
    } else {
      const term = this.searchTerm.toLowerCase();
      this.filteredProducts = this.products.filter(p =>
        p.name.toLowerCase().includes(term) ||
        p.category.toLowerCase().includes(term)
      );
    }
    this.cdr.markForCheck();
    this.cdr.detectChanges();
  }

  async handleAddToCart(product: Product) {
    const added = this.cartService.addToCart(product);
    if (added) {
      const toast = await this.toastCtrl.create({
        message: `${product.name} ditambahkan ke keranjang`,
        duration: 2000,
        color: 'success',
        position: 'top'
      });
      await toast.present();
    } else {
      const toast = await this.toastCtrl.create({
        message: `Stok ${product.name} habis atau sudah maksimal di keranjang!`,
        duration: 2500,
        color: 'danger',
        position: 'top'
      });
      await toast.present();
    }
  }

  handleViewDetail(productId: number) {
    this.router.navigate(['/tabs/product-detail', productId]);
  }
}