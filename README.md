# SIMOBILE — Aplikasi Kasir & Manajemen Toko Sembako Bu Marni

Aplikasi Hybrid Mobile (Ionic 9 + Angular 22 + Capacitor) untuk manajemen stok, kasir POS, transaksi pelanggan (Nested JSON), upload foto produk, dukungan mode offline (`Dexie.js` IndexedDB + `@angular/pwa`), serta peta cabang (`Leaflet`).

## Tim Pengembang (UTS–UAS Hybrid Mobile Programming)
- **Abraham Jeconiah Loasari** (NRP: `160424126`)
- **Dylan Xisco Hidayat** (NRP: `160424106`)
- **Elgift Antonio Mananti** (NRP: `160424111`)
- **Juan Morello Gulo** (NRP: `160424103`)

## Fitur Utama
1. **Integrasi REST API & Nested JSON (`ubaya.fun`):** CRUD produk (`products.php`, `product_detail.php`, `new_product.php`, `update_product.php`, `delete_product.php`) dan transaksi kasir bersarang (`transactions.php`, `transaction_detail.php`, `new_transaction.php`).
2. **Local Storage Persistence:** Penyimpanan tema Gelap/Terang (`ThemeService`, key `bumarni_theme_preference`) dan keranjang kasir (`CartService`, key `bumarni_cart_items`).
3. **Camera Handling & Upload PHP:** Pengambilan foto via `@capacitor/camera` + `@ionic/pwa-elements` dengan alert penolakan izin dan unggah Base64 ke `upload_image.php`.
4. **Offline Mode & Auto-Sync (`Dexie.js`):** Cache katalog, detail produk, riwayat transaksi, dan antrian checkout offline pada IndexedDB (`BuMarniPOS_DB`), tersinkron otomatis lewat `SyncService` ketika koneksi internet kembali aktif.
5. **Progressive Web App (PWA):** Dapat di-install ke Home Screen (`manifest.webmanifest`, multi-resolusi icon, splash screen otomatis Android/Chrome), Service Worker (`ngsw-config.json`), serta halaman fallback `/offline`.
6. **Peta Cabang Surabaya (`Leaflet`):** Menampilkan lokasi Pusat Ngagel dan Cabang Rungkut lengkap dengan marker interaktif, popup detail toko, serta kartu alamat yang tetap tampil saat offline.

## Konfigurasi Backend & Database Cloud
- **Base Endpoint API:** `https://ubaya.fun/hybrid/160424126/simobile/`
- **Database MySQL:** `hybrid_160424126` (tabel `simobile_products`, `simobile_customers`, `simobile_transactions`, `simobile_transaction_items`).
- **Direktori Upload Gambar:** `/var/www/html/hybrid/160424126/simobile/images/` (permission `0777`, diakses via `upload_image.php`).
- Tidak diperlukan server lokal tambahan karena frontend langsung terhubung ke host `ubaya.fun` (atau sesuaikan `baseUrl` pada `product.service.ts` dan `transaction.service.ts` bila memindahkan host).

## Cara Instalasi & Menjalankan
```bash
# 1. Install dependensi
npm install

# 2. Jalankan mode development (tanpa Service Worker)
npx ionic serve

# 3. Build production PWA (mengaktifkan Service Worker ngsw-worker.js)
npm run build

# 4. Jalankan demo PWA & uji Mode Offline di browser
npx http-server -p 8080 -c-1 www

---

## BAGIAN 6: CHECKLIST VERIFIKASI BUILD & SOP DEMO LIVE OFFLINE

### 6.1 Verifikasi Sebelum Demo (Terminal Project)
Setelah seluruh perbaikan diterapkan ke `SIMOBILE-UTS`, jalankan perintah berikut untuk memastikan **0 error TypeScript / template / bundle**:

```powershell
# 1. Cek kompilasi TypeScript + Angular strictTemplates
npx ngc -p tsconfig.app.json --noEmit

# 2. Build production PWA (termasuk Service Worker)
npm run build

# 3. Serve hasil build www/ melalui HTTP statis
npx http-server -p 8080 -c-1 www
