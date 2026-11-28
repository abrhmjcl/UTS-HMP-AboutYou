import { Component, OnInit, ChangeDetectorRef, ChangeDetectionStrategy } from '@angular/core';
import { Router } from '@angular/router';
import { ProductService } from '../../services/product.service';
import { CartService } from '../../services/cart.service';
import { Product } from '../../models/product.model';
import { AnimationController, LoadingController, ToastController } from '@ionic/angular/lazy';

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

  constructor(
    private productService: ProductService,
    private cartService: CartService,
    private router: Router,
    private animationCtrl: AnimationController,
    private loadingCtrl: LoadingController,
    private toastCtrl: ToastController,
    private cdr: ChangeDetectorRef
  ) { }

  ngOnInit() {
    this.loadProducts();
  }

  ionViewWillEnter() {
    this.loadProducts();
  }

  async loadProducts() {
    const loading = await this.loadingCtrl.create({
      message: 'Memuat katalog produk...',
      spinner: 'circles'
    });
    await loading.present();

    this.productService.getAllProducts().subscribe({
      next: async (data) => {
        this.products = data || [];
        this.filterProducts();
        await loading.dismiss();
        this.cdr.markForCheck();
        this.cdr.detectChanges();
        this.fadeInProducts();
      },
      error: async (err) => {
        console.error(err);
        await loading.dismiss();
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
  }

  async handleAddToCart(product: Product) {
    this.cartService.addToCart(product);
    const toast = await this.toastCtrl.create({
      message: `${product.name} ditambahkan ke keranjang`,
      duration: 2000,
      color: 'success',
      position: 'top'
    });
    await toast.present();
  }

  handleViewDetail(productId: number) {
    this.router.navigate(['/tabs/product-detail', productId]);
  }

  fadeInProducts() {
    const cards = document.querySelectorAll('.product-card');
    cards.forEach((card, index) => {
      const anim = this.animationCtrl.create()
        .addElement(card as HTMLElement)
        .duration(500)
        .delay(index * 100)
        .iterations(1)
        .keyframes([
          { offset: 0, opacity: '0', transform: 'translateY(20px)' },
          { offset: 1, opacity: '1', transform: 'translateY(0)' }
        ]);
      anim.play();
    });
  }
}
