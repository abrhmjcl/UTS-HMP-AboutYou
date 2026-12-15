import { Component, OnInit, ChangeDetectorRef, ChangeDetectionStrategy } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { LoadingController, ToastController } from '@ionic/angular/lazy';
import { CameraSource } from '@capacitor/camera';
import { ProductService } from '../../services/product.service';
import { PhotoService } from '../../services/photo.service';
import { Dexieservice } from '../../services/dexie.service';
import { Product } from '../../models/product.model';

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
  selectedPhotoPreview: string | null = null;
  isUploadingImage: boolean = false;

  categories: string[] = ['Makanan Pokok', 'Makanan Instan', 'Minuman', 'Bumbu Dapur', 'Kebutuhan Rumah', 'Snack', 'Lainnya'];

  constructor(
    private fb: FormBuilder,
    private productService: ProductService,
    private photoService: PhotoService,
    private dexieService: Dexieservice,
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
        this.selectedPhotoPreview = null;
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

  private applyProductToForm(product: Product): void {
    this.productForm.patchValue({
      name: product.name,
      category: product.category,
      description: product.description,
      purchasePrice: product.purchasePrice,
      sellingPrice: product.sellingPrice,
      stock: product.stock,
      imageUrl: product.imageUrl
    });
    this.selectedPhotoPreview = product.imageUrl || null;
  }

  async loadProductForEdit(id: number) {
    if (!navigator.onLine) {
      const cached = await this.dexieService.getCachedProductById(id);
      if (cached) {
        this.applyProductToForm(cached);
        const toast = await this.toastCtrl.create({
          message: 'Mode Offline: Data produk dimuat dari cache lokal (simpan perubahan membutuhkan internet).',
          duration: 3000,
          color: 'warning',
          position: 'top'
        });
        await toast.present();
      } else {
        const toast = await this.toastCtrl.create({
          message: 'Mode Offline: Data produk tidak tersedia di cache lokal.',
          duration: 3000,
          color: 'danger',
          position: 'top'
        });
        await toast.present();
      }
      this.cdr.markForCheck();
      this.cdr.detectChanges();
      return;
    }

    const loading = await this.loadingCtrl.create({
      message: 'Memuat data produk...',
      spinner: 'circles'
    });
    await loading.present();

    this.productService.getProductById(id).subscribe({
      next: async (product) => {
        if (product) {
          this.applyProductToForm(product);
          await this.dexieService.cacheSingleProduct(product);
        }
        await loading.dismiss();
        this.cdr.markForCheck();
        this.cdr.detectChanges();
      },
      error: async (err) => {
        console.error(err);
        await loading.dismiss();
        const cached = await this.dexieService.getCachedProductById(id);
        if (cached) {
          this.applyProductToForm(cached);
          const toast = await this.toastCtrl.create({
            message: 'Server tidak terjangkau: Data produk dimuat dari cache lokal.',
            duration: 3000,
            color: 'warning',
            position: 'top'
          });
          await toast.present();
        } else {
          const toast = await this.toastCtrl.create({
            message: 'Gagal memuat data produk untuk diedit.',
            duration: 3000,
            color: 'danger',
            position: 'top'
          });
          await toast.present();
        }
        this.cdr.markForCheck();
        this.cdr.detectChanges();
      }
    });
  }

  async selectProductPhoto() {
    if (!navigator.onLine) {
      const toast = await this.toastCtrl.create({
        message: 'Mode Offline: Unggah foto produk ke server membutuhkan koneksi internet.',
        duration: 3000,
        color: 'warning',
        position: 'top'
      });
      await toast.present();
      return;
    }

    const captured = await this.photoService.getPhoto(CameraSource.Prompt);
    if (!captured) {
      return;
    }

    this.selectedPhotoPreview = captured.dataUrl;
    this.isUploadingImage = true;
    this.cdr.markForCheck();
    this.cdr.detectChanges();

    const loading = await this.loadingCtrl.create({
      message: 'Mengunggah foto produk...',
      spinner: 'circles'
    });
    await loading.present();

    const rawName = this.productForm.get('name')?.value?.trim() || 'produk';

    this.productService.uploadImage(rawName, captured.base64).subscribe({
      next: async (res: any) => {
        await loading.dismiss();
        this.isUploadingImage = false;

        if (res && res.result === 'success' && res.url) {
          this.productForm.patchValue({ imageUrl: res.url });
          this.selectedPhotoPreview = res.url;

          const toast = await this.toastCtrl.create({
            message: 'Foto produk berhasil diunggah!',
            duration: 2000,
            color: 'success',
            position: 'top'
          });
          await toast.present();
        } else {
          const toast = await this.toastCtrl.create({
            message: res?.message || 'Gagal mengunggah foto ke server.',
            duration: 3000,
            color: 'danger',
            position: 'top'
          });
          await toast.present();
        }

        this.cdr.markForCheck();
        this.cdr.detectChanges();
      },
      error: async (err) => {
        console.error(err);
        await loading.dismiss();
        this.isUploadingImage = false;

        const toast = await this.toastCtrl.create({
          message: 'Gagal terhubung ke server saat mengunggah foto.',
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

  clearPhoto() {
    this.selectedPhotoPreview = null;
    this.productForm.patchValue({ imageUrl: '' });
    this.cdr.markForCheck();
    this.cdr.detectChanges();
  }

  async onSubmit() {
    if (this.productForm.invalid || this.isUploadingImage) {
      this.productForm.markAllAsTouched();
      this.cdr.markForCheck();
      this.cdr.detectChanges();
      return;
    }

    if (!navigator.onLine) {
      const toast = await this.toastCtrl.create({
        message: 'Mode Offline: Tambah atau ubah master produk membutuhkan koneksi internet.',
        duration: 3000,
        color: 'warning',
        position: 'top'
      });
      await toast.present();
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
          this.router.navigate(['/tabs/products'], { queryParams: { refresh: Date.now() } });
        } else {
          const toast = await this.toastCtrl.create({
            message: res.message || 'Gagal menyimpan produk.',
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
          message: 'Gagal terhubung ke server saat menyimpan produk.',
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
}