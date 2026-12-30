import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class SuppliersService {

  private apiUrl = 'http://127.0.0.1:8000/api/pharmacist/suppliers/';

  constructor(private http: HttpClient) {}

  getSuppliers(): Observable<any> {
    return this.http.get(this.apiUrl);
  }

  addSupplier(data: any): Observable<any> {
    return this.http.post(this.apiUrl, data);
  }

  updateSupplier(id: number, data: any): Observable<any> {
    return this.http.put(`${this.apiUrl}${id}/`, data);
  }

  deleteSupplier(id: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}${id}/`);
  }
}