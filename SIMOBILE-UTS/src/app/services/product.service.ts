import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Product } from '../models/product.model';


@Injectable({
    providedIn: 'root'
})
export class ProductService {
    private baseUrl = 'https://ubaya.fun/hybrid/160424126/simobile/';

    constructor(private http: HttpClient) { }

    getAllProducts(): Observable<Product[]> {
        return this.http.get<Product[]>(this.baseUrl + 'products.php');
    }

    getProductById(id: number): Observable<Product> {
        return this.http.get<Product>(this.baseUrl + 'product_detail.php?id=' + id);
    }

    addProduct(product: Omit<Product, 'id'>): Observable<any> {
        const headers = new HttpHeaders({ 'Content-Type': 'application/x-www-form-urlencoded' });
        const body = new URLSearchParams();
        body.set('name', product.name);
        body.set('category', product.category);
        body.set('description', product.description || '');
        body.set('purchasePrice', product.purchasePrice.toString());
        body.set('sellingPrice', product.sellingPrice.toString());
        body.set('stock', product.stock.toString());
        body.set('imageUrl', product.imageUrl || '');

        return this.http.post(this.baseUrl + 'new_product.php', body.toString(), { headers });
    }

    updateProduct(id: number, updatedData: Partial<Product>): Observable<any> {
        const headers = new HttpHeaders({ 'Content-Type': 'application/x-www-form-urlencoded' });
        const body = new URLSearchParams();
        body.set('id', id.toString());
        body.set('name', updatedData.name || '');
        body.set('category', updatedData.category || 'Lainnya');
        body.set('description', updatedData.description || '');
        body.set('purchasePrice', (updatedData.purchasePrice ?? 0).toString());
        body.set('sellingPrice', (updatedData.sellingPrice ?? 0).toString());
        body.set('stock', (updatedData.stock ?? 0).toString());
        body.set('imageUrl', updatedData.imageUrl || '');

        return this.http.post(this.baseUrl + 'update_product.php', body.toString(), { headers });
    }

    deleteProduct(id: number): Observable<any> {
        const headers = new HttpHeaders({ 'Content-Type': 'application/x-www-form-urlencoded' });
        const body = new URLSearchParams();
        body.set('id', id.toString());

        return this.http.post(this.baseUrl + 'delete_product.php', body.toString(), { headers });
    }

    uploadImage(imageName: string, base64Data: string): Observable<any> {
        const headers = new HttpHeaders({
            'Content-Type': 'application/x-www-form-urlencoded'
        });
        const body = new URLSearchParams();
        body.set('name', imageName);
        body.set('base64', base64Data);

        return this.http.post<any>(
            this.baseUrl + 'upload_image.php',
            body.toString(),
            { headers }
        );
    }
}
