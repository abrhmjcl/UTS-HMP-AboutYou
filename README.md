# SIMOBILE — Aplikasi Kasir & Manajemen Toko Sembako Bu Marni

Aplikasi Hybrid Mobile (Ionic 9 + Angular 22 + Capacitor) untuk manajemen stok, kasir POS, transaksi pelanggan (Nested JSON), upload foto produk, dukungan mode offline (`Dexie.js` IndexedDB + `@angular/pwa`), serta peta cabang (`Leaflet`).

## Tim Pengembang & Pembagian Kontribusi (UTS–UAS Hybrid Mobile Programming)
- **Abraham Jeconiah Loasari** (NRP: `160424126`) — Backend PHP & Database Cloud (`ubaya.fun`), manajemen produk, detail produk & integrasi transaksi server.
- **Dylan Xisco Hidayat** (NRP: `160424106`) — UI/UX Katalog, Keranjang Kasir (`CartPage` + `CartService`), penyelarasan mode offline halaman & navigasi.
- **Elgift Antonio Mananti** (NRP: `160424111`) — Kamera & Upload Foto (`PhotoService` + `AlertController`), tema Gelap/Terang (`ThemeService`), riwayat & detail transaksi.
- **Juan Morello Gulo** (NRP: `160424103`) — PWA (`@angular/pwa`, `ngsw-config.json`, `manifest.webmanifest`, halaman `/offline`), basis IndexedDB (`Dexieservice`), auto-sync (`SyncService`), dan Peta Cabang Surabaya (`Leaflet`).

## Fitur Utama
1. **Integrasi REST API & Nested JSON (`ubaya.fun`):** CRUD produk dan transaksi kasir bersarang (transaksi + objek pelanggan + daftar item).
2. **Local Storage Persistence:** Penyimpanan tema Gelap/Terang (`ThemeService`, key `bumarni_theme_preference`) dan keranjang kasir (`CartService`, key `bumarni_cart_items`).
3. **Camera Handling & Upload PHP:** Pengambilan foto via `@capacitor/camera` + `@ionic/pwa-elements` dengan alert penolakan izin dan unggah Base64 ke `upload_image.php`.
4. **Offline Mode & Auto-Sync (`Dexie.js`):** Cache katalog, detail produk, riwayat transaksi, dan antrean checkout offline pada IndexedDB (`BuMarniPOS_DB`), tersinkron otomatis lewat `SyncService` ketika koneksi internet kembali aktif.
5. **Progressive Web App (PWA):** Dapat di-install ke Home Screen (`manifest.webmanifest`, 8 ukuran icon + maskable icon), Service Worker (`ngsw-config.json` `assetGroups` tanpa `dataGroups`), serta halaman fallback `/offline`.
6. **Peta Cabang Surabaya (`Leaflet`):** Menampilkan lokasi Pusat Ngagel dan Cabang Rungkut lengkap dengan marker interaktif, popup detail toko, serta kartu alamat yang tetap tampil saat offline.

## Konfigurasi Backend & Database Cloud
- **Base Endpoint API:** `https://ubaya.fun/hybrid/160424126/simobile/`
- **Database MySQL:** `hybrid_160424126`
  - `simobile_products` (`id`, `name`, `category`, `description`, `purchasePrice`, `sellingPrice`, `stock`, `imageUrl`)
  - `simobile_customers` (`id`, `name`, `phone`, `address`) — pastikan customer default ID `103` (`Pelanggan Kasir`) tersedia di tabel.
  - `simobile_transactions` (`id`, `transactionId`, `customerId`, `totalAmount`, `paymentStatus`, `timestamp`)
  - `simobile_transaction_items` (`id`, `transaction_id`, `productId`, `name`, `qty`, `price`, `subtotal`)
- **Endpoint PHP:**
  - `products.php` (`GET`) — mengambil daftar semua produk.
  - `product_detail.php?id=<id>` (`GET`) — mengambil detail 1 produk.
  - `new_product.php`, `update_product.php`, `delete_product.php` (`POST` form-urlencoded).
  - `upload_image.php` (`POST` `name`, `base64`) — menyimpan file ke `/var/www/html/hybrid/160424126/simobile/images/` (permission `0777`) dan mengembalikan `{ "result": "success", "url": "..." }`.
  - `transactions.php` (`GET`), `transaction_detail.php?id=<id>` (`GET`), `new_transaction.php` (`POST` form-urlencoded berisi `customerId`, `customerName`, `customerPhone`, `customerAddress`, `items` JSON array, `totalAmount`, `paymentStatus`).
- **Cara Menjalankan & Kredensial Backend:**
  - Backend PHP dan database MySQL sudah aktif secara online di server `ubaya.fun` dengan kredensial koneksi tersimpan pada file `koneksi.php` di server, sehingga aplikasi dapat langsung dijalankan tanpa menyalakan server lokal tambahan.
  - Jika ingin menjalankan backend secara lokal (misalnya menggunakan XAMPP/Apache), import database `hybrid_160424126`, salin seluruh file PHP beserta folder `images/` ke direktori web server, sesuaikan host/username/password database di `koneksi.php`, lalu ubah nilai `baseUrl` pada `SIMOBILE-UTS/src/app/services/product.service.ts` dan `SIMOBILE-UTS/src/app/services/transaction.service.ts`.

## Cara Instalasi & Menjalankan

1. Masuk ke folder aplikasi Ionic/Angular:

```bash
cd SIMOBILE-UTS
```

2. Install seluruh dependensi Node.js:

```bash
npm install
```

3. Jalankan mode development (tanpa Service Worker) di `http://localhost:8100`:

```bash
npx ionic serve
```

4. Build production PWA (mengaktifkan Service Worker `ngsw-worker.js` ke folder `www/`) dan jalankan server lokal di `http://localhost:8080` untuk uji install PWA & mode offline:

```bash
npx ng build --configuration production
npx http-server -p 8080 -c-1 www
```
