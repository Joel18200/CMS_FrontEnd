import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { catchError, of, throwError } from 'rxjs';
import { PaymentMethod } from './appointment';

export interface PendingLabOrder {
  order_id: number;
  consultation_id: number;
  patient_number: string;
  patient_name: string;
  doctor_name: string;
  lab_test_id: number;
  test_name: string;
  price: string;
  status: string;
  ordered_at: string;
}

export interface LabBillItem {
  id: number;
  lab_order: number;
  lab_test_name: string;
  lab_order_status: string;
  unit_price: string;
}

export interface LabBill {
  id: number;
  consultation: number;
  total_amount: string;
  status: 'UNPAID' | 'PAID' | 'CANCELLED';
  created_by: number;
  created_at: string;
  items: LabBillItem[];
}

export interface LabPayment {
  id: number;
  lab_bill: number;
  amount: string;
  payment_method: PaymentMethod;
  payment_status: 'PENDING' | 'SUCCESSFUL' | 'FAILED' | 'REFUNDED';
  transaction_reference: string;
  paid_at: string | null;
  received_by: number | null;
}

@Injectable({
  providedIn: 'root'
})
export class LabBillingService {

  private http = inject(HttpClient);

  private api = 'http://127.0.0.1:8000/api/receptionist/';


  // Get unbilled laboratory orders

  pendingOrders() {

    return this.http.get<{
      total_orders: number;
      orders: PendingLabOrder[];
    }>(
      this.api + 'lab-orders/pending-payment/'
    );

  }


  // Get all laboratory bills

  bills() {

    return this.http.get<LabBill[]>(
      this.api + 'lab-bills/'
    );

  }


  // Generate laboratory bill

  createBill(ids: number[]) {

    return this.http.post<LabBill>(
      this.api + 'lab-bills/',
      {
        lab_order_ids: ids
      }
    );

  }


  // Get individual bill details

  bill(id: number) {

    return this.http.get<LabBill>(
      this.api + 'lab-bills/' + id + '/'
    );

  }


  // Get payment details

  payment(id: number) {

    return this.http.get<LabPayment>(
      this.api + 'lab-bills/' + id + '/payment/'
    ).pipe(

      catchError(err =>
        err.status === 404 &&
        err.error?.detail === 'No payment recorded for this lab bill.'
          ? of(null)
          : throwError(() => err)
      )

    );

  }


  // Record laboratory payment

  pay(
    id: number,
    method: PaymentMethod,
    reference: string
  ) {

    return this.http.post<LabPayment>(
      this.api + 'lab-bills/' + id + '/payment/',
      {
        payment_method: method,
        payment_status: 'SUCCESSFUL',
        transaction_reference:
          method === 'CASH' ? '' : reference.trim()
      }
    );

  }

}
