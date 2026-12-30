import { Injectable, inject } from '@angular/core';

import {
  Observable,
  catchError,
  forkJoin,
  from,
  map,
  mergeMap,
  of,
  switchMap,
  toArray
} from 'rxjs';

import {
  Appointment,
  AppointmentData,
  AppointmentPaymentData,
  DoctorData,
  PaymentMethod
} from './appointment';

export interface PaymentLookup {
  id: number;
  payment: AppointmentPaymentData | null;
  verified: boolean;
}

export interface ConsultationBill {
  appointment: AppointmentData;
  payment: AppointmentPaymentData | null;
  paymentStatus: string;
  fee: number | null;
  outstanding: boolean;
  issue: string;
}

const PAYABLE = [
  'PAYMENT_PENDING',
  'BOOKED',
  'CHECKED_IN',
  'IN_CONSULTATION'
];

export function buildConsultationBills(
  appointments: AppointmentData[],
  doctors: DoctorData[],
  lookups: PaymentLookup[]
): ConsultationBill[] {

  const payments = new Map(
    lookups.map(p => [p.id, p])
  );

  const doctorFees = new Map(
    doctors.map(d => [d.id, d.consultation_fee])
  );

  return appointments.map(a => {

    const result = payments.get(a.id);

    const payment = result?.payment ?? null;

    const paymentStatus = result?.verified
      ? (payment?.payment_status ?? 'UNPAID')
      : 'UNKNOWN';

    const outstanding =
      PAYABLE.includes(a.status) &&
      paymentStatus !== 'SUCCESSFUL' &&
      paymentStatus !== 'REFUNDED';

    let fee: number | null = null;
    let issue = '';

    if (outstanding) {

      const raw = doctorFees.get(a.doctor);
      const amount = Number(raw);

      if (!result?.verified) {

        issue =
          'Payment status could not be verified. Refresh the bill.';

      } else if (
        raw === undefined ||
        !/^\d+(\.\d{1,2})?$/.test(String(raw)) ||
        !Number.isFinite(amount) ||
        amount < 0 ||
        amount > 99999999.99
      ) {

        issue =
          'Doctor consultation fee is unavailable. Contact the administrator.';

      } else {

        fee = amount;
      }

    } else if (paymentStatus === 'UNKNOWN') {

      issue = 'Payment status could not be verified.';
    }

    return {
      appointment: a,
      payment,
      paymentStatus,
      fee,
      outstanding,
      issue
    };
  });
}

@Injectable({
  providedIn: 'root'
})
export class Billing {

  private appointments = inject(Appointment);

  // Retrieve payment status for an appointment

  private readPayment(
    id: number
  ): Observable<PaymentLookup> {

    return this.appointments.getAppointmentPayment(id).pipe(

      map(payment => ({
        id,
        payment,
        verified: true
      })),

      catchError(error => of({

        id,
        payment: null,

        verified:
          error.status === 404 &&
          error.error?.detail ===
          'No payment recorded for this appointment.'

      }))
    );
  }

  // Retrieve consultation billing records

  list(): Observable<ConsultationBill[]> {

    return forkJoin({

      rows: this.appointments.getAppointments(),

      doctors: this.appointments.getDoctors()

    }).pipe(

      switchMap(({ rows, doctors }) =>

        from(rows).pipe(

          mergeMap(
            a => this.readPayment(a.id),
            5
          ),

          toArray(),

          map(payments =>
            buildConsultationBills(
              rows,
              doctors,
              payments
            )
          )
        )
      )
    );
  }

  // Retrieve a single consultation bill

  detail(id: number): Observable<ConsultationBill> {

    return forkJoin({

      appointment: this.appointments.getAppointment(id),

      doctors: this.appointments.getDoctors(),

      lookup: this.readPayment(id)

    }).pipe(

      map(({ appointment, doctors, lookup }) =>

        buildConsultationBills(
          [appointment],
          doctors,
          [lookup]
        )[0]

      )
    );
  }

  // Record payment using the existing backend API

  pay(
    id: number,
    method: PaymentMethod,
    reference: string
  ): Observable<AppointmentPaymentData> {

    return this.appointments.addAppointmentPayment(id, {

      payment_method: method,

      payment_status: 'SUCCESSFUL',

      transaction_reference: reference.trim()

    });
  }
}