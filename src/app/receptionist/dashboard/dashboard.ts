import { CommonModule } from '@angular/common';

import {
  Component,
  DestroyRef,
  OnInit,
  inject
} from '@angular/core';

import { RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';

import {
  DashboardService,
  DailyReportData,
  AppointmentStatus
} from '../services/dashboard';

import { Appointment } from '../services/appointment';

import {
  LabBillingService,
  LabBill
} from '../services/lab-billing';


interface LabDaySummary {
  total: number;
  paid: number;
  unpaid: number;
  cancelled: number;
}


// Calculate laboratory bills created on selected date

export function summarizeLabBills(
  bills: LabBill[],
  date: string
): LabDaySummary {

  const sameDay = bills.filter(b => {

    const parsed = new Date(b.created_at);

    return Number.isFinite(parsed.getTime()) &&
      parsed.toISOString().slice(0, 10) === date;

  });

  return {

    total: sameDay.length,

    paid: sameDay.filter(
      b => b.status === 'PAID'
    ).length,

    unpaid: sameDay.filter(
      b => b.status === 'UNPAID'
    ).length,

    cancelled: sameDay.filter(
      b => b.status === 'CANCELLED'
    ).length

  };

}


// Format CSV values safely

function csvCell(value: string | number): string {

  let text = String(value);

  if (
    typeof value === 'string' &&
    /^\s*[=+\-@\t\r\n]/.test(text)
  ) {

    text = "'" + text;

  }

  return '"' + text.replace(/"/g, '""') + '"';

}


@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss'
})

export class Dashboard implements OnInit {

  private service = inject(DashboardService);

  private appointments = inject(Appointment);

  private labBilling = inject(LabBillingService);

  private destroyRef = inject(DestroyRef);


  selectedDate = this.getTodayDate();

  report: DailyReportData | null = null;

  loading = false;
  errorMessage = '';

  lastUpdated: Date | null = null;


  // Laboratory summary

  lab: LabDaySummary | null = null;

  labLoading = false;
  labError = '';


  private doctorNames = new Map<number, string>();

  private request = 0;


  readonly statuses: {
    key: keyof AppointmentStatus;
    label: string;
    color: string;
  }[] = [

    {
      key: 'PAYMENT_PENDING',
      label: 'Payment pending',
      color: '#cf922d'
    },

    {
      key: 'BOOKED',
      label: 'Booked',
      color: '#397cb5'
    },

    {
      key: 'CHECKED_IN',
      label: 'Checked in',
      color: '#168a96'
    },

    {
      key: 'IN_CONSULTATION',
      label: 'In consultation',
      color: '#785ab7'
    },

    {
      key: 'COMPLETED',
      label: 'Completed',
      color: '#23834d'
    },

    {
      key: 'CANCELLED',
      label: 'Cancelled',
      color: '#bf5047'
    },

    {
      key: 'NO_SHOW',
      label: 'No show',
      color: '#788897'
    }

  ];


  ngOnInit(): void {

    this.loadReport();

  }


  // Get today's date

  getTodayDate(): string {

    const d = new Date();

    const pad = (n: number) =>
      String(n).padStart(2, '0');

    return d.getFullYear() + '-' +
      pad(d.getMonth() + 1) + '-' +
      pad(d.getDate());

  }


  // Change report date

  onDateChange(date: string): void {

    this.selectedDate = date || this.getTodayDate();

    this.loadReport();

  }


  goToday(): void {

    this.onDateChange(this.getTodayDate());

  }


  // Load dashboard and daily report

  loadReport(): void {

    const date = this.selectedDate;

    const request = ++this.request;

    this.loading = true;
    this.errorMessage = '';

    this.report = null;
    this.lastUpdated = null;

    this.labLoading = true;
    this.labError = '';

    this.lab = null;


    // Load existing daily report API

    this.service.getDailyReport(date).pipe(

      takeUntilDestroyed(this.destroyRef),

      finalize(() => {

        if (request === this.request) {

          this.loading = false;

        }

      })

    ).subscribe({

      next: data => {

        if (request !== this.request) return;

        this.report = data;

        this.lastUpdated = new Date();

      },

      error: () => {

        if (request !== this.request) return;

        this.errorMessage =
          'Unable to load the daily report. Please retry.';

      }

    });


    // Load laboratory billing statistics separately

    this.labBilling.bills().pipe(

      takeUntilDestroyed(this.destroyRef),

      finalize(() => {

        if (request === this.request) {

          this.labLoading = false;

        }

      })

    ).subscribe({

      next: bills => {

        if (request !== this.request) return;

        this.lab = summarizeLabBills(bills, date);

      },

      error: () => {

        if (request !== this.request) return;

        this.labError =
          'Laboratory bill statistics could not be loaded.';

      }

    });


    // Get doctor names from existing doctor dropdown API

    this.appointments.getDoctors().pipe(

      takeUntilDestroyed(this.destroyRef)

    ).subscribe({

      next: doctors => {

        if (request !== this.request) return;

        this.doctorNames = new Map(

          doctors.map(d => [d.id, d.doctor_name])

        );

      },

      error: () => {

        if (request !== this.request) return;

        this.doctorNames.clear();

      }

    });

  }


  // Display doctor name

  doctorName(id: number, employeeId: string): string {

    return this.doctorNames.get(id) ||
      employeeId ||
      'Doctor #' + id;

  }


  // Get appointment status count

  statusCount(key: keyof AppointmentStatus): number {

    return this.report?.appointments_by_status[key] ?? 0;

  }


  // Calculate appointment status percentage

  statusPercent(key: keyof AppointmentStatus): number {

    const total = this.report?.total_appointments ?? 0;

    return total > 0

      ? Math.min(
          100,
          Math.max(
            0,
            this.statusCount(key) / total * 100
          )
        )

      : 0;

  }


  // Export daily report as CSV

  downloadReport(): void {

    const r = this.report;

    if (
      !r ||
      this.loading ||
      r.date !== this.selectedDate
    ) return;


    const rows: (string | number)[][] = [

      ['Daily receptionist report', r.date],

      ['Metric', 'Value'],

      ['Total appointments', r.total_appointments],

      ['Patients registered', r.patients_registered],

      ['Tokens issued', r.check_ins],

      ...this.statuses.map(s => [
        s.label,
        this.statusCount(s.key)
      ]),

      [
        'Successful consultation payments for appointment date',
        r.payments.successful_count
      ],

      [
        'Successful consultation amount (INR) for appointment date',
        r.payments.successful_total
      ],

      [
        'Failed consultation payment records',
        r.payments.failed_count
      ],

      [
        'Appointments awaiting successful payment',
        r.payments.appointments_awaiting_payment
      ],

      [],

      [
        'Doctor',
        'Employee ID',
        'Appointments',
        'Tokens issued'
      ],

      ...r.doctors.map(d => [

        this.doctorName(d.doctor_id, d.employee_id),

        d.employee_id,

        d.appointments,

        d.tokens_issued

      ])

    ];


    // Add laboratory report if available

    if (this.lab && !this.labLoading && !this.labError) {

      rows.push(

        [],

        ['Laboratory bills created on selected UTC date (current status)'],

        ['Total', this.lab.total],

        ['Paid', this.lab.paid],

        ['Unpaid', this.lab.unpaid],

        ['Cancelled', this.lab.cancelled]

      );

    } else {

      rows.push(
        [],
        ['Laboratory bill summary', 'Not available in this export']
      );

    }


    const csv = '\uFEFF' + rows.map(row =>

      row.map(csvCell).join(',')

    ).join('\r\n');


    const file = new Blob(
      [csv],
      { type: 'text/csv;charset=utf-8;' }
    );

    const url = URL.createObjectURL(file);

    const link = document.createElement('a');

    link.href = url;

    link.download =
      'receptionist-report-' + r.date + '.csv';

    document.body.appendChild(link);

    link.click();

    link.remove();

    setTimeout(
      () => URL.revokeObjectURL(url),
      1000
    );

  }

}