
import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

// Appointment counts by status
export interface AppointmentStatus {
  PAYMENT_PENDING: number;
  BOOKED: number;
  CHECKED_IN: number;
  IN_CONSULTATION: number;
  COMPLETED: number;
  CANCELLED: number;
  NO_SHOW: number;
}

// Payment summary
export interface PaymentSummary {
  successful_count: number;
  successful_total: string;
  failed_count: number;
  appointments_awaiting_payment: number;
}

// Doctor-wise report
export interface DoctorReport {
  doctor_id: number;
  employee_id: string;
  appointments: number;
  tokens_issued: number;
}

// Complete daily report response
export interface DailyReportData {
  date: string;
  total_appointments: number;
  appointments_by_status: AppointmentStatus;
  patients_registered: number;
  check_ins: number;
  payments: PaymentSummary;
  doctors: DoctorReport[];
}

@Injectable({
  providedIn: 'root'
})
export class DashboardService {

  private http = inject(HttpClient);

  private apiUrl = 'http://127.0.0.1:8000/api/receptionist/';

  // Get daily receptionist report
  getDailyReport(date: string): Observable<DailyReportData> {

    const params = new HttpParams()
      .set('date', date);

    return this.http.get<DailyReportData>(
      `${this.apiUrl}reports/daily/`,
      { params }
    );
  }
}
