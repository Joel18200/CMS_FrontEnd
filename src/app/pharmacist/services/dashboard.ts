import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class Dashboard {
  private apiUrl = 'http://127.0.0.1:8000/api/pharmacist';
  constructor(private http: HttpClient) {}
  getMedicines(): Observable<any> {
    return this.http.get(`${this.apiUrl}/medicines/`);
  }

  getCategories(): Observable<any> {
    return this.http.get(`${this.apiUrl}/medicine-categories/`);
  }

  getSuppliers(): Observable<any> {
    return this.http.get(`${this.apiUrl}/suppliers/`);
  }

  getInventoryBatches(): Observable<any> {
    return this.http.get(`${this.apiUrl}/inventory-batches/`);
  }
  
  getStockMovements(): Observable<any> {
    return this.http.get(`${this.apiUrl}/stock-movements/`);
  }

  getPayments(): Observable<any> {
    return this.http.get(`${this.apiUrl}/medicine-payments/`);
  }
}
