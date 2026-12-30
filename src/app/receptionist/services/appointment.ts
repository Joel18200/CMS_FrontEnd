import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface AppointmentData {

  id: number;
  patient: number;
  patient_number: string;
  patient_name: string;

  doctor: number;
  doctor_employee_id: string;
  doctor_name: string;

  appointment_date: string;
  appointment_time: string;
  booking_type: string;
  status: string;

  cancellation_reason: string | null;
  token: string | null;
  created_at: string;

}

export interface DoctorData {

  id: number;
  employee_id: string;
  doctor_name: string;
  specialization: string;

  consultation_fee: string;
  consultation_duration_minutes: number;

}

export interface AvailableSlotsData {

  doctor: number;
  doctor_name: string;
  date: string;
  duration_minutes: number;
  available_slots: string[];

}

export interface AppointmentCreateData {

  patient: number;
  doctor: number;
  appointment_date: string;
  appointment_time: string;
  booking_type: string;

}

export type PaymentMethod =
  'CASH' | 'CARD' | 'UPI' | 'ONLINE';

export type PaymentStatus =
  'SUCCESSFUL' | 'FAILED';

export interface AppointmentPaymentRequest {

  payment_method: PaymentMethod;
  amount?: number;
  payment_status?: PaymentStatus;
  transaction_reference?: string;

}

export interface AppointmentPaymentData {

  id: number;
  appointment: number;
  amount: string;
  payment_method: PaymentMethod;
  payment_status: string;
  transaction_reference: string;
  paid_at: string | null;
  received_by: number | null;

}

@Injectable({
  providedIn: 'root'
})
export class Appointment {

  private http = inject(HttpClient);

  private apiUrl =
    'http://127.0.0.1:8000/api/receptionist/';

  // Get all appointments

  getAppointments(): Observable<AppointmentData[]> {

    return this.http.get<AppointmentData[]>(
      `${this.apiUrl}appointments/`
    );

  }

  // Get single appointment

  getAppointment(id: number): Observable<AppointmentData> {

    return this.http.get<AppointmentData>(
      `${this.apiUrl}appointments/${id}/`
    );

  }

  // Get doctors accepting bookings

  getDoctors(): Observable<DoctorData[]> {

    return this.http.get<DoctorData[]>(
      `${this.apiUrl}booking-doctors/`
    );

  }

  // Get available slots

  getAvailableSlots(
    doctor: number,
    date: string
  ): Observable<AvailableSlotsData> {

    const params = new HttpParams()
      .set('doctor', doctor)
      .set('date', date);

    return this.http.get<AvailableSlotsData>(

      `${this.apiUrl}available-slots/`,

      { params }

    );

  }

  // Create appointment

  addAppointment(
    data: AppointmentCreateData
  ): Observable<AppointmentData> {

    return this.http.post<AppointmentData>(

      `${this.apiUrl}appointments/`,

      data

    );

  }

  // Check-in

  checkInAppointment(id: number): Observable<any> {

    return this.http.post<any>(

      `${this.apiUrl}appointments/${id}/check-in/`,

      null

    );

  }

  // Cancel appointment

  cancelAppointment(
    id: number,
    cancellationReason: string
  ): Observable<any> {

    return this.http.post<any>(

      `${this.apiUrl}appointments/${id}/cancel/`,

      {
        cancellation_reason: cancellationReason
      }

    );

  }

  // Get consultation queue

  getQueue(): Observable<any[]> {

    return this.http.get<any[]>(
      `${this.apiUrl}queue/`
    );

  }

  // Get payment information

  getAppointmentPayment(
    id: number
  ): Observable<AppointmentPaymentData> {

    return this.http.get<AppointmentPaymentData>(
      `${this.apiUrl}appointments/${id}/payment/`
    );

  }

  // Record payment

  addAppointmentPayment(
    id: number,
    data: AppointmentPaymentRequest
  ): Observable<AppointmentPaymentData> {

    return this.http.post<AppointmentPaymentData>(

      `${this.apiUrl}appointments/${id}/payment/`,

      data

    );

  }
  rescheduleAppointment(
  id: number,
  data: {
    appointment_date: string;
    appointment_time: string;
  }
): Observable<AppointmentData> {
  return this.http.patch<AppointmentData>(
    `${this.apiUrl}appointments/${id}/`,
    data
  );
}

}