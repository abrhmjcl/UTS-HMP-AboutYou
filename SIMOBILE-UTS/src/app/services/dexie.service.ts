import { Injectable } from '@angular/core';
import Dexie from 'dexie';
import { Product } from '../models/product.model';
import { Customer, Transaction } from '../models/transaction.model';
import { CartItem } from '../models/cart-item.model';

export interface PendingTransaction {
  localId?: number;
  customer: Customer;
  items: CartItem[];
  totalAmount: number;
  paymentStatus: string;
  createdAt: string;
  synced: number;
}

@Injectable({
  providedIn: 'root'
})
export class Dexieservice extends Dexie {
  productsTable: Dexie.Table<Product, number>;
  transactionsTable: Dexie.Table<Transaction, number>;
  pendingTransactionsTable: Dexie.Table<PendingTransaction, number>;

  constructor() {
    super('BuMarniPOS_DB');
    this.version(1).stores({
      productsTable: 'id, name, category, stock',
      transactionsTable: 'id, transactionId, timestamp',
      pendingTransactionsTable: '++localId, createdAt, synced'
    });
    this.productsTable = this.table('productsTable');
    this.transactionsTable = this.table('transactionsTable');
    this.pendingTransactionsTable = this.table('pendingTransactionsTable');
  }

  async cacheProducts(products: Product[]): Promise<void> {
    const list = (products || []).map(p => ({ ...p, id: Number(p.id) }));
    await this.transaction('rw', this.productsTable, async () => {
      await this.productsTable.clear();
      if (list.length > 0) {
        await this.productsTable.bulkPut(list);
      }
    });
  }

  async cacheSingleProduct(product: Product): Promise<void> {
    if (product && product.id !== undefined) {
      await this.productsTable.put({ ...product, id: Number(product.id) });
    }
  }

  async getCachedProducts(): Promise<Product[]> {
    return await this.productsTable.toArray();
  }

  async getCachedProductById(id: number): Promise<Product | undefined> {
    return await this.productsTable.get(Number(id));
  }

  async removeCachedProduct(id: number): Promise<void> {
    await this.productsTable.delete(Number(id));
  }

  async decrementCachedStock(items: CartItem[]): Promise<void> {
    for (const item of items) {
      const productId = Number(item.product.id);
      const existing = await this.productsTable.get(productId);
      if (existing) {
        const nextStock = Math.max(0, Number(existing.stock) - Number(item.quantity));
        await this.productsTable.update(productId, { stock: nextStock });
      }
    }
  }

  async cacheTransactions(transactions: Transaction[]): Promise<void> {
    await this.transactionsTable.clear();
    if (transactions && transactions.length > 0) {
      for (const trx of transactions) {
        if (trx && trx.id !== undefined) {
          await this.transactionsTable.put(trx);
        }
      }
    }
  }

  async getCachedTransactions(): Promise<Transaction[]> {
    return await this.transactionsTable.toArray();
  }

  async getCachedTransactionById(id: number): Promise<Transaction | undefined> {
    return await this.transactionsTable.get(id);
  }

  async queueTransaction(tx: PendingTransaction): Promise<number> {
    return await this.pendingTransactionsTable.add({
      ...tx,
      synced: 0
    });
  }

  async getPendingTransactions(): Promise<PendingTransaction[]> {
    return await this.pendingTransactionsTable
      .where('synced')
      .equals(0)
      .toArray();
  }

  async getPendingCount(): Promise<number> {
    return await this.pendingTransactionsTable
      .where('synced')
      .equals(0)
      .count();
  }

  async markTransactionSynced(localId: number): Promise<void> {
    await this.pendingTransactionsTable.delete(localId);
  }
}
