import { CommonModule } from '@angular/common';
import {
  AfterViewInit, Component, DestroyRef, ElementRef, OnInit,
  ViewChild, inject
} from '@angular/core';

import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { finalize, switchMap, throwError } from 'rxjs';
import { ToastrService } from 'ngx-toastr';

import { Billing, ConsultationBill } from '../services/billing';
import { PaymentMethod } from '../services/appointment';
import { LabBilling } from './lab-billing/lab-billing';

type Tab = 'consultation' | 'laboratory' | 'history';

function localDate(value: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');

  return value.getFullYear() + '-' +
    pad(value.getMonth() + 1) + '-' +
    pad(value.getDate());
}
@Component({
  selector: 'app-payments',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    LabBilling
  ],
  templateUrl: './payments.html',
  styleUrl: './payments.scss'
})
export class Payments implements OnInit, AfterViewInit {

  private billing = inject(Billing);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private toastr = inject(ToastrService);
  private destroyRef = inject(DestroyRef);

  @ViewChild('billDialog')
  billDialog!: ElementRef<HTMLDialogElement>;

  bills: ConsultationBill[] = [];
  selected: ConsultationBill | null = null;

  tab: Tab = 'consultation';

  search = '';
  dateFilter = '';

  page = 1;
  pageSize = 10;

  loading = false;
  listError = '';

  modalLoading = false;
  modalError = '';

  saving = false;

  method: PaymentMethod = 'CASH';
  reference = '';
  confirmed = false;

  private listRequest = 0;
  private detailRequest = 0;
  private openedId: number | null = null;

  // Tracks payment opened from Appointment Management
  private appointmentOriginId: number | null = null;


  ngOnInit(): void {
    this.load();
  }


  ngAfterViewInit(): void {

    const id = Number(
      this.route.snapshot.queryParamMap.get('appointment')
    );

    if (Number.isInteger(id) && id > 0) {

      this.appointmentOriginId = id;

      queueMicrotask(() => {
        if (!this.destroyRef.destroyed) {
          this.openBill(id);
        }
      });

    }
  }


  // Load billing records

  load(): void {

    const request = ++this.listRequest;

    this.loading = true;
    this.listError = '';

    this.billing.list().pipe(

      takeUntilDestroyed(this.destroyRef),

      finalize(() => {
        if (request === this.listRequest) {
          this.loading = false;
        }
      })

    ).subscribe({

      next: rows => {

        if (request !== this.listRequest) return;

        this.bills = rows;
        this.page = Math.min(this.page, this.totalPages);

      },

      error: err => {

        if (request === this.listRequest) {

          this.listError = this.errorText(
            err,
            'Unable to load consultation bills.'
          );

        }

      }

    });

  }


  // Pending payments

  get pending(): ConsultationBill[] {
    return this.bills.filter(b => b.outstanding);
  }


  // Payment history

  get history(): ConsultationBill[] {
    return this.bills.filter(b => b.payment !== null);
  }


  get unknownCount(): number {

    return this.bills.filter(
      b => b.paymentStatus === 'UNKNOWN'
    ).length;

  }


  // Today's successful payments

  get paidToday(): ConsultationBill[] {

    const today = localDate(new Date());

    return this.history.filter(b => {

      const p = b.payment;

      return p?.payment_status === 'SUCCESSFUL' &&
        !!p.paid_at &&
        localDate(new Date(p.paid_at)) === today;

    });

  }


  // Total collected amount

  get collectedToday(): number {

    return this.paidToday.reduce(
      (sum, b) =>
        sum + Math.round(Number(b.payment!.amount) * 100),
      0
    ) / 100;

  }


  // Search and date filtering

  get filtered(): ConsultationBill[] {

    if (this.tab === 'laboratory') {
      return [];
    }

    const q = this.search.trim().toLowerCase();

    return (
      this.tab === 'consultation'
        ? this.pending
        : this.history
    ).filter(b => {

      const a = b.appointment;

      const terms = [
        a.id,
        a.patient_name,
        a.patient_number,
        a.doctor_name,
        b.payment?.transaction_reference
      ].join(' ').toLowerCase();

      return (!q || terms.includes(q)) &&
        (!this.dateFilter ||
          a.appointment_date === this.dateFilter);

    });

  }


  // Pagination

  get totalPages(): number {

    return Math.max(
      1,
      Math.ceil(this.filtered.length / this.pageSize)
    );

  }


  get pageRows(): ConsultationBill[] {

    const offset = (this.page - 1) * this.pageSize;

    return this.filtered.slice(
      offset,
      offset + this.pageSize
    );

  }


  // Change billing tab

  setTab(tab: Tab): void {

    this.tab = tab;
    this.clearFilters();

  }


  clearFilters(): void {

    this.search = '';
    this.dateFilter = '';
    this.page = 1;

  }


  // Open billing modal

  openBill(id: number): void {

    if (this.saving) return;

    if (id !== this.appointmentOriginId) {
      this.appointmentOriginId = null;
    }

    this.openedId = id;
    this.selected = null;
    this.modalError = '';

    this.method = 'CASH';
    this.reference = '';
    this.confirmed = false;

    const dialog = this.billDialog.nativeElement;

    if (!dialog.open) {
      dialog.showModal();
    }

    this.refreshBill();

  }


  // Load latest billing details

  refreshBill(clearError = true): void {

    if (this.openedId === null) return;

    if (clearError) {
      this.modalError = '';
    }

    const request = ++this.detailRequest;

    this.modalLoading = true;
    this.confirmed = false;

    this.billing.detail(this.openedId).pipe(

      takeUntilDestroyed(this.destroyRef),

      finalize(() => {

        if (request === this.detailRequest) {
          this.modalLoading = false;
        }

      })

    ).subscribe({

      next: bill => {

        if (request === this.detailRequest) {
          this.selected = bill;
        }

      },

      error: err => {

        if (request !== this.detailRequest) return;

        this.selected = null;

        this.modalError = this.errorText(
          err,
          'Unable to verify this bill.'
        );

      }

    });

  }


  // Close billing modal

  closeBill(): void {

    if (this.saving) return;

    ++this.detailRequest;

    this.billDialog.nativeElement.close();

    this.openedId = null;
    this.appointmentOriginId = null;
    this.selected = null;

    this.modalLoading = false;
    this.modalError = '';

  }


  onCancel(event: Event): void {

    event.preventDefault();
    this.closeBill();

  }


  // Validate payment submission

  get canSubmit(): boolean {

    return !!this.selected?.outstanding &&
      this.selected.fee !== null &&
      this.confirmed &&
      !this.saving &&
      !this.modalLoading &&
      (
        this.method !== 'ONLINE' ||
        !!this.reference.trim()
      ) &&
      this.reference.trim().length <= 100;

  }


  // Record consultation payment

  collect(): void {

    const bill = this.selected;

    if (!bill || bill.fee === null || !this.canSubmit) {
      return;
    }

    const fee = bill.fee;
    const id = bill.appointment.id;

    this.saving = true;
    this.modalError = '';


    // Verify latest fee and payment status

    this.billing.detail(id).pipe(

      switchMap(fresh => {

        this.selected = fresh;

        if (
          !fresh.outstanding ||
          fresh.fee === null ||
          fresh.fee !== fee
        ) {

          return throwError(() => new Error(
            'Bill or payment status changed. ' +
            'Review the refreshed bill before recording payment.'
          ));

        }

        return this.billing.pay(
          id,
          this.method,
          this.reference
        );

      }),

      takeUntilDestroyed(this.destroyRef),

      finalize(() => {
        this.saving = false;
      })

    ).subscribe({

      next: receipt => {

        const current = this.selected!;

        this.selected = {

          ...current,

          appointment: {

            ...current.appointment,

            status:
              receipt.payment_status === 'SUCCESSFUL' &&
              current.appointment.status === 'PAYMENT_PENDING'
                ? 'BOOKED'
                : current.appointment.status

          },

          payment: receipt,

          paymentStatus: receipt.payment_status,

          fee: null,
          outstanding: false,
          issue: ''

        };

        this.confirmed = false;


        // Successful payment

        if (receipt.payment_status === 'SUCCESSFUL') {

          if (Number(receipt.amount) !== fee) {

            this.modalError =
              'The recorded amount differs from the displayed fee. ' +
              'Reconcile the receipt with the administrator before proceeding.';

            this.toastr.warning(
              'Payment recorded, but the fee changed.'
            );

          } else {

            this.toastr.success(
              'Consultation payment recorded.'
            );


            // Automatically return to Appointments
            // when payment was opened from Appointment Management

            if (this.appointmentOriginId === id) {

              this.appointmentOriginId = null;

              void this.router.navigate(
                ['/receptionist/appointments'],
                { replaceUrl: true }
              ).then(navigated => {

                if (
                  !navigated &&
                  !this.destroyRef.destroyed
                ) {

                  this.toastr.warning(
                    'Payment recorded. Open Appointments to continue.'
                  );

                }

              }).catch(() => {

                if (!this.destroyRef.destroyed) {

                  this.toastr.warning(
                    'Payment recorded. Open Appointments to continue.'
                  );

                }

              });

            }

          }

        } else {

          this.toastr.warning(
            'Payment was not successful. Verify the bill.'
          );

          this.refreshBill();

        }

        this.load();

      },


      // Payment error

      error: err => {

        this.confirmed = false;

        this.modalError = this.errorText(
          err,
          'Unable to record payment. Check the receipt before retrying.'
        );

        this.refreshBill(false);
        this.load();

      }

    });

  }


  // Format status text

  format(value: string): string {

    return value.toLowerCase()
      .replace(/_/g, ' ')
      .replace(/\b\w/g, c => c.toUpperCase());

  }


  // Format API error messages

  private errorText(err: any, fallback: string): string {

    if (typeof err?.error?.detail === 'string') {
      return err.error.detail;
    }

    if (err?.error && typeof err.error === 'object') {

      for (const value of Object.values(err.error)) {

        if (typeof value === 'string') {
          return value;
        }

        if (Array.isArray(value)) {
          return value.join(' ');
        }

      }

    }

    if (err instanceof Error) {
      return err.message;
    }

    return fallback;

  }

}