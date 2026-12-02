import { Injectable } from '@angular/core';
import Dexie from 'dexie';
import { Product } from '../models/product.model';
import { Customer } from '../models/transaction.model';
import { CartItem } from '../models/cart-item.model';

export interface PendingTransaction {
  localId?: number;
  customer: Customer;
  items: CartItem[];
  totalAmount: number;
  paymentStatus: string;
  createdAt: string;
  synced: number; // 0 = menunggu sinkronisasi, 1 = sudah terkirim
}

@Injectable({
  providedIn: 'root'
})
export class Dexieservice extends Dexie {
  productsTable!: Dexie.Table<Product, number>;
  pendingTransactionsTable!: Dexie.Table<PendingTransaction, number>;

  constructor() {
    super('BuMarniPOS_DB');
    this.version(1).stores({
      productsTable: 'id, name, category, sku, stock, status',
      pendingTransactionsTable: '++localId, createdAt, synced'
    });
  }

  /** Simpan seluruh daftar produk terbaru dari server ke IndexedDB */
  async cacheProducts(products: Product[]): Promise<void> {
    await this.transaction('rw', this.productsTable, async () => {
      await this.productsTable.clear();
      if (products && products.length > 0) {
        await this.productsTable.bulkPut(products);
      }
    });
  }

  /** Ambil seluruh produk dari cache IndexedDB saat offline */
  async getCachedProducts(): Promise<Product[]> {
    return await this.productsTable.toArray();
  }

  /** Ambil 1 detail produk dari cache IndexedDB berdasarkan ID */
  async getCachedProductById(id: number): Promise<Product | undefined> {
    return await this.productsTable.get(id);
  }

  /** Masukkan transaksi checkout ke antrian offline IndexedDB */
  async queueTransaction(tx: PendingTransaction): Promise<number> {
    return await this.pendingTransactionsTable.add({
      ...tx,
      synced: 0
    });
  }

  /** Ambil semua transaksi yang belum tersinkron ke server */
  async getPendingTransactions(): Promise<PendingTransaction[]> {
    return await this.pendingTransactionsTable
      .where('synced')
      .equals(0)
      .toArray();
  }

  /** Hitung jumlah transaksi yang masih menunggu sinkronisasi */
  async getPendingCount(): Promise<number> {
    return await this.pendingTransactionsTable
      .where('synced')
      .equals(0)
      .count();
  }

  /** Hapus transaksi dari antrian setelah berhasil terkirim ke server */
  async markTransactionSynced(localId: number): Promise<void> {
    await this.pendingTransactionsTable.delete(localId);
  }
}