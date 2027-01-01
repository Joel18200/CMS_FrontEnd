
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';

@Injectable({
  providedIn: 'root'
})
export class Payments {

  private apiUrl = 'http://127.0.0.1:8000/api/pharmacist/';

  constructor(private http: HttpClient) {}

  getPayments() {
    return this.http.get<any>(
      `${this.apiUrl}medicine-payments/`
    );
  }

  getPrescriptions() {
    return this.http.get<any>(
      `${this.apiUrl}patient-prescriptions/`
    );
  }

  getPaymentPreview(id: number) {
    return this.http.get<any>(
      `${this.apiUrl}payment-preview/${id}/`
    );
  }

  collectPayment(payload: {
    prescription: number;
    amount: number;
    payment_method: string;
    transaction_reference: string;
  }) {
    return this.http.post<any>(
      `${this.apiUrl}medicine-payments/`,
      payload
    );
  }
}
