import { Injectable } from '@angular/core';
import { CartItem } from '../models/cart-item.model';
import { Product } from '../models/product.model';

@Injectable({
    providedIn: 'root'
})
export class CartService {
    private readonly CART_KEY = 'bumarni_cart_items';
    private cartItems: CartItem[] = [];

    constructor() {
        this.loadCartFromStorage();
    }

    private loadCartFromStorage(): void {
        try {
            const stored = localStorage.getItem(this.CART_KEY);
            if (stored) {
                const parsed = JSON.parse(stored);
                this.cartItems = Array.isArray(parsed) ? parsed : [];
            } else {
                this.cartItems = [];
            }
        } catch (e) {
            console.error('Gagal membaca keranjang dari LocalStorage:', e);
            this.cartItems = [];
        }
    }

    private saveCartToStorage(): void {
        localStorage.setItem(this.CART_KEY, JSON.stringify(this.cartItems));
    }

    getCartItems(): CartItem[] {
        return this.cartItems;
    }

    addToCart(product: Product): boolean {
        const existingItem = this.cartItems.find(item => item.product.id === product.id);

        if (existingItem) {
            if (existingItem.quantity < product.stock) {
                existingItem.quantity += 1;
                existingItem.subtotal = existingItem.quantity * product.sellingPrice;
                this.saveCartToStorage();
                return true;
            } else {
                return false;
            }
        } else {
            if (product.stock > 0) {
                this.cartItems.push({
                    product: product,
                    quantity: 1,
                    subtotal: product.sellingPrice
                });
                this.saveCartToStorage();
                return true;
            } else {
                return false;
            }
        }
    }

    updateQuantity(productId: number, quantity: number): boolean {
        const existingItem = this.cartItems.find(item => item.product.id === productId);

        if (existingItem) {
            if (quantity <= 0) {
                this.removeFromCart(productId);
                return true;
            } else if (quantity <= existingItem.product.stock) {
                existingItem.quantity = quantity;
                existingItem.subtotal = existingItem.quantity * existingItem.product.sellingPrice;
                this.saveCartToStorage();
                return true;
            }
        }
        return false;
    }

    removeFromCart(productId: number): void {
        this.cartItems = this.cartItems.filter(item => item.product.id !== productId);
        this.saveCartToStorage();
    }

    clearCart(): void {
        this.cartItems = [];
        localStorage.removeItem(this.CART_KEY);
    }

    getCartTotal(): number {
        return this.cartItems.reduce((total, item) => total + item.subtotal, 0);
    }

    getCartItemCount(): number {
        return this.cartItems.reduce((count, item) => count + item.quantity, 0);
    }

    increaseQty(productId: number): boolean {
        const item = this.cartItems.find(i => i.product.id === productId);
        if (item) {
            return this.updateQuantity(productId, item.quantity + 1);
        }
        return false;
    }

    decreaseQty(productId: number): void {
        const item = this.cartItems.find(i => i.product.id === productId);
        if (item) {
            this.updateQuantity(productId, item.quantity - 1);
        }
    }
}