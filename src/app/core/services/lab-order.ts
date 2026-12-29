
import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

export type LabOrderStatus =
  | 'ORDERED'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'CANCELLED';

export interface TodayLabOrder {
  order_id: number;
  test_name: string;
  price: string;
  status: LabOrderStatus;
  ordered_at: string;
}

export interface TodayLabOrdersResponse {
  date: string;
  total_orders: number;
  orders: TodayLabOrder[];
}

export interface LabOrderItem {
  id: number;
  consultation: number;
  lab_test: number;
  lab_test_name: string;
  patient_name: string;
  doctor_name: string;
  status: LabOrderStatus;
  ordered_at: string;
}

export interface StartLabOrderResponse {
  message: string;
}

@Injectable({
  providedIn: 'root',
})
export class LabOrder {

  private apiUrl = 'http://127.0.0.1:8000/api/lab';

  constructor(private http: HttpClient) {}

  // Dashboard: today's orders
  getTodayOrders(): Observable<TodayLabOrdersResponse> {
    return this.http.get<TodayLabOrdersResponse>(
      `${this.apiUrl}/today-orders/`
    );
  }

  // Test Orders: all orders
  getOrders(status?: LabOrderStatus): Observable<LabOrderItem[]> {
    let params = new HttpParams();

    if (status) {
      params = params.set('status', status);
    }

    return this.http.get<LabOrderItem[]>(
      `${this.apiUrl}/orders/`,
      { params }
    );
  }

  // Start processing a laboratory order
  startOrder(orderId: number): Observable<StartLabOrderResponse> {
    return this.http.post<StartLabOrderResponse>(
      `${this.apiUrl}/orders/${orderId}/start/`,
      {}
    );
  }
}
