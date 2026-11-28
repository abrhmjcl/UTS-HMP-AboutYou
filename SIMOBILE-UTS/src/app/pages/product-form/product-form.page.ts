import { Component, OnInit, ChangeDetectorRef, ChangeDetectionStrategy } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { LoadingController, ToastController } from '@ionic/angular/lazy';
import { ProductService } from '../../services/product.service';

@Component({
  selector: 'app-product-form',
  templateUrl: './product-form.page.html',
  styleUrls: ['./product-form.page.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false,
})
export class ProductFormPage implements OnInit {
  productForm!: FormGroup;
  isEditMode: boolean = false;
  productIdToEdit: number | null = null;

  categories: string[] = ['Makanan Pokok', 'Makanan Instan', 'Minuman', 'Bumbu Dapur', 'Kebutuhan Rumah', 'Snack', 'Lainnya'];

  constructor(
    private fb: FormBuilder,
    private productService: ProductService,
    private route: ActivatedRoute,
    private router: Router,
    private loadingCtrl: LoadingController,
    private toastCtrl: ToastController,
    private cdr: ChangeDetectorRef
  ) { }

  ngOnInit() {
    this.productForm = this.fb.group({
      name: ['', [Validators.required, Validators.minLength(2)]],
      category: ['', [Validators.required]],
      description: [''],
      purchasePrice: ['', [Validators.required, Validators.min(1)]],
      sellingPrice: ['', [Validators.required, Validators.min(1)]],
      stock: ['', [Validators.required, Validators.min(0)]],
      imageUrl: ['']
    });

    this.route.queryParams.subscribe(params => {
      const idParam = params['id'] || this.route.snapshot.paramMap.get('id');
      if (idParam) {
        this.isEditMode = true;
        this.productIdToEdit = parseInt(idParam, 10);
        this.loadProductForEdit(this.productIdToEdit);
      } else {
        this.isEditMode = false;
        this.productIdToEdit = null;
        this.productForm.reset({
          name: '',
          category: '',
          description: '',
          purchasePrice: '',
          sellingPrice: '',
          stock: '',
          imageUrl: ''
        });
        this.cdr.markForCheck();
        this.cdr.detectChanges();
      }
    });
  }

  get f() {
    return this.productForm.controls;
  }

  async loadProductForEdit(id: number) {
    const loading = await this.loadingCtrl.create({
      message: 'Memuat data produk...',
      spinner: 'circles'
    });
    await loading.present();

    this.productService.getProductById(id).subscribe({
      next: async (product) => {
        if (product) {
          this.productForm.patchValue({
            name: product.name,
            category: product.category,
            description: product.description,
            purchasePrice: product.purchasePrice,
            sellingPrice: product.sellingPrice,
            stock: product.stock,
            imageUrl: product.imageUrl
          });
        }
        await loading.dismiss();
        this.cdr.markForCheck();
        this.cdr.detectChanges();
      },
      error: async (err) => {
        console.error(err);
        await loading.dismiss();
        const toast = await this.toastCtrl.create({
          message: 'Gagal memuat data produk untuk diedit.',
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

  async onSubmit() {
    if (this.productForm.invalid) {
      this.productForm.markAllAsTouched();
      return;
    }

    const loading = await this.loadingCtrl.create({
      message: 'Menyimpan produk...',
      spinner: 'circles'
    });
    await loading.present();

    const formData = this.productForm.value;
    const productData = {
      ...formData,
      purchasePrice: Number(formData.purchasePrice),
      sellingPrice: Number(formData.sellingPrice),
      stock: Number(formData.stock)
    };

    const request$ = (this.isEditMode && this.productIdToEdit)
      ? this.productService.updateProduct(this.productIdToEdit, productData)
      : this.productService.addProduct(productData);

    request$.subscribe({
      next: async (res: any) => {
        await loading.dismiss();
        if (res.result === 'success') {
          const toast = await this.toastCtrl.create({
            message: this.isEditMode ? 'Produk berhasil diperbarui!' : 'Produk baru berhasil disimpan!',
            duration: 2000,
            color: 'success',
            position: 'top'
          });
          await toast.present();
          this.router.navigate(['/tabs/products']);
        } else {
          const toast = await this.toastCtrl.create({
            message: res.message || 'Gagal menyimpan produk.',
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
          message: 'Gagal terhubung ke server saat menyimpan produk.',
          duration: 3000,
          color: 'danger',
          position: 'top'
        });
        await toast.present();
      }
    });
  }
}