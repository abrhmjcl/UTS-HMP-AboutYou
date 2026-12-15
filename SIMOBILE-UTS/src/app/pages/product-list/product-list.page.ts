import { Component, OnInit, ChangeDetectorRef, ChangeDetectionStrategy } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ProductService } from '../../services/product.service';
import { CartService } from '../../services/cart.service';
import { Product } from '../../models/product.model';
import { AnimationController, LoadingController, ToastController } from '@ionic/angular/lazy';
import { fadeInProductsAnimation } from '../../animations/product-fade-in.animation';
import { Dexieservice } from '../../services/dexie.service';

@Component({
  selector: 'app-product-list',
  templateUrl: './product-list.page.html',
  styleUrls: ['./product-list.page.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false,
})
export class ProductListPage implements OnInit {
  products: Product[] = [];
  filteredProducts: Product[] = [];
  searchTerm: string = '';
  isOfflineMode: boolean = false;
  private isFetching: boolean = false;

  constructor(
    private productService: ProductService,
    private cartService: CartService,
    private route: ActivatedRoute,
    private router: Router,
    private animationCtrl: AnimationController,
    private loadingCtrl: LoadingController,
    private toastCtrl: ToastController,
    private cdr: ChangeDetectorRef,
    private dexieService: Dexieservice
  ) { }

  ngOnInit() {
    this.route.queryParams.subscribe(() => {
      this.loadProducts();
    });
  }

  ionViewWillEnter() {
    this.loadProducts();
  }

  async loadProducts(refresher?: any) {
    if (this.isFetching && !refresher) {
      return;
    }
    this.isFetching = true;

    let loading: HTMLIonLoadingElement | null = null;
    if (!refresher) {
      loading = await this.loadingCtrl.create({
        message: 'Memuat katalog produk...',
        spinner: 'circles'
      });
      await loading.present();
    }

    if (!navigator.onLine) {
      await this.loadProductsFromCache(loading, refresher, 'Mode Offline: Menampilkan katalog dari IndexedDB.');
      this.isFetching = false;
      return;
    }

    this.productService.getAllProducts().subscribe({
      next: async (data) => {
        this.products = data || [];
        this.isOfflineMode = false;
        this.filterProducts();
        this.cdr.markForCheck();
        this.cdr.detectChanges();
        await this.dexieService.cacheProducts(this.products);
        if (loading) await loading.dismiss();
        if (refresher?.target) refresher.target.complete();
        this.isFetching = false;
        this.cdr.markForCheck();
        this.cdr.detectChanges();
        fadeInProductsAnimation(this.animationCtrl);
      },
      error: async (err) => {
        console.error(err);
        await this.loadProductsFromCache(loading, refresher, 'Gagal konek ke server. Menampilkan katalog cache offline.');
        this.isFetching = false;
      }
    });
  }

  private async loadProductsFromCache(loading: HTMLIonLoadingElement | null, refresher: any, offlineMsg: string): Promise<void> {
    if (loading) await loading.dismiss();
    if (refresher?.target) refresher.target.complete();

    try {
      const cached = await this.dexieService.getCachedProducts();
      if (cached.length > 0) {
        this.products = cached;
        this.isOfflineMode = true;
        this.filterProducts();
        this.cdr.markForCheck();
        this.cdr.detectChanges();
        fadeInProductsAnimation(this.animationCtrl);

        const toast = await this.toastCtrl.create({
          message: offlineMsg,
          duration: 2500,
          color: 'warning',
          position: 'top'
        });
        await toast.present();
        return;
      }
    } catch (err) {
      console.error('Gagal membaca cache IndexedDB:', err);
    }

    if (!navigator.onLine) {
      this.router.navigateByUrl('/offline');
    } else {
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