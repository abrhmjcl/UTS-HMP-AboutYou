import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { CartItem } from '../models/cart-item.model';
import { Customer, Transaction, TransactionItem } from '../models/transaction.model';

@Injectable({
    providedIn: 'root'
})
export class TransactionService {
    private baseUrl = 'https://ubaya.fun/hybrid/160424126/simobile/';

    constructor(private http: HttpClient) { }

    getAllTransactions(): Observable<Transaction[]> {
        return this.http.get<Transaction[]>(this.baseUrl + 'transactions.php');
    }

    getTransactionById(id: number): Observable<Transaction> {
        return this.http.get<Transaction>(this.baseUrl + 'transaction_detail.php?id=' + id);
    }

    createTransaction(
        customer: Customer,
        cartItems: CartItem[],
        totalAmount: number,
        paymentStatus: string = 'PAID'
    ): Observable<any> {
        const itemsPayload: TransactionItem[] = cartItems.map(item => ({
            productId: item.product.id,
            name: item.product.name,
            qty: item.quantity,
            price: item.product.sellingPrice,
            subtotal: item.subtotal
        }));

        const headers = new HttpHeaders({ 'Content-Type': 'application/x-www-form-urlencoded' });
        const body = new URLSearchParams();
        body.set('customerId', customer.id.toString());
        body.set('customerName', customer.name);
        body.set('customerPhone', customer.phone);
        body.set('customerAddress', customer.address);
        body.set('items', JSON.stringify(itemsPayload));
        body.set('totalAmount', totalAmount.toString());
        body.set('paymentStatus', paymentStatus);

        return this.http.post(this.baseUrl + 'new_transaction.php', body.toString(), { headers });
    }

    getTodayTransactionsFromList(transactions: Transaction[]): Transaction[] {
        const today = new Date();
        return transactions.filter(t => {
            const tDate = new Date(t.timestamp);
            return tDate.getFullYear() === today.getFullYear() &&
                tDate.getMonth() === today.getMonth() &&
                tDate.getDate() === today.getDate();
        });
    }

    getTodayTotalSalesFromList(transactions: Transaction[]): number {
        return this.getTodayTransactionsFromList(transactions).reduce(
            (total, t) => total + t.totalAmount, 0
        );
    }

    getBestSellingProductTodayFromList(transactions: Transaction[]): { productName: string; quantity: number } | null {
        const todayTransactions = this.getTodayTransactionsFromList(transactions);
        if (todayTransactions.length === 0) {
            return null;
        }

        const productSales: { [key: string]: number } = {};
        for (const transaction of todayTransactions) {
            for (const item of transaction.items) {
                if (productSales[item.name]) {
                    productSales[item.name] += item.qty;
                } else {
                    productSales[item.name] = item.qty;
                }
            }
        }

        let bestProduct = '';
        let maxQuantity = 0;
        for (const [name, qty] of Object.entries(productSales)) {
            if (qty > maxQuantity) {
                maxQuantity = qty;
                bestProduct = name;
            }
        }

        return bestProduct ? { productName: bestProduct, quantity: maxQuantity } : null;
    }
}
