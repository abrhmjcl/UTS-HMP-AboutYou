import { CartItem } from './cart-item.model';

export interface Customer {
    id: number;
    name: string;
    phone: string;
    address: string;
}

export interface TransactionItem {
    productId: number;
    name: string;
    qty: number;
    price: number;
    subtotal: number;
}

export interface Transaction {
    id?: number;
    transactionId: string;
    timestamp: string;
    customer: Customer;
    items: TransactionItem[];
    totalAmount: number;
    paymentStatus: string;
}