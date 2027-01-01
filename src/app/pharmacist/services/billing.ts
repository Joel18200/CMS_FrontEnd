import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';

@Injectable({
  providedIn: 'root'
})
export class Billing {

  private apiUrl = 'http://127.0.0.1:8000/api/pharmacist/bills/';

  constructor(private http: HttpClient) {}

  getBill(billId: number) {
    return this.http.get<any>(`${this.apiUrl}${billId}/`);
  }
}