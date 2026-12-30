import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class MedicinesService {

  private apiUrl = 'http://127.0.0.1:8000/api/pharmacist';

  constructor(private http: HttpClient) {}

  getMedicines(): Observable<any> {
    return this.http.get(`${this.apiUrl}/medicines/`);
  }

  getCategories(): Observable<any> {
    return this.http.get(`${this.apiUrl}/medicine-categories/`);
  }

  addMedicine(data: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/medicines/`, data);
  }

  updateMedicine(id: number, data: any): Observable<any> {
    return this.http.put(`${this.apiUrl}/medicines/${id}/`, data);
  }

  deleteMedicine(id: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/medicines/${id}/`);
  }
}