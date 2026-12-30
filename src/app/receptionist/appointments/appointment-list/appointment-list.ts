import { CommonModule } from '@angular/common';
import {
  Component,
  DestroyRef,
  ElementRef,
  OnInit,
  ViewChild,
  inject
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { finalize, switchMap, throwError } from 'rxjs';
import { ToastrService } from 'ngx-toastr';

import {
  Appointment,
  AppointmentData,
  AppointmentPaymentData,
  PaymentMethod
} from '../../services/appointment';

type Mode =
  | 'view'
  | 'reschedule'
  | 'cancel'
  | 'payment'
  | 'paymentDetails'
  | 'token';

function localToday(): string {
  const d = new Date();

  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, '0'),
    String(d.getDate()).padStart(2, '0')
  ].join('-');
}

function localTime(): string {
  const d = new Date();

  return (
    String(d.getHours()).padStart(2, '0') +
    ':' +
    String(d.getMinutes()).padStart(2, '0')
  );
}

@Component({
  selector: 'app-appointment-list',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule],
  templateUrl: './appointment-list.html',
  styleUrl: './appointment-list.scss'
})
export class AppointmentList implements OnInit {

  private service = inject(Appointment);
  private toastr = inject(ToastrService);
  private destroyRef = inject(DestroyRef);

  @ViewChild('appointmentDialog')
  appointmentDialog!: ElementRef<HTMLDialogElement>;

  appointments: AppointmentData[] = [];

  loading = false;
  errorMessage = '';

  searchTerm = '';
  statusFilter = '';
  dateFilter = '';
  bookingTypeFilter = '';

  currentPage = 1;
  pageSize = 10;

  private listRequest = 0;

  selectedAppointment: AppointmentData | null = null;

  mode: Mode = 'view';

  detailLoading = false;
  saving = false;
  modalError = '';

  private dialogRequest = 0;

  rescheduleDate = '';
  rescheduleTime = '';

  availableSlots: string[] = [];

  slotLoading = false;
  slotsLoaded = false;
  slotError = '';

  private slotRequest = 0;

  cancellationReason = '';

  paymentMethod: PaymentMethod = 'CASH';
  transactionReference = '';

  paymentDetails: AppointmentPaymentData | null = null;
  paymentLoading = false;

  checkingInId: number | null = null;
  generatedToken = '';

  readonly statuses = [
    'PAYMENT_PENDING',
    'BOOKED',
    'CHECKED_IN',
    'IN_CONSULTATION',
    'COMPLETED',
    'CANCELLED',
    'NO_SHOW'
  ];

  get today(): string {
    return localToday();
  }

  get busy(): boolean {
    return this.saving || this.checkingInId !== null;
  }

  get dialogTitle(): string {
    const titles: Record<Mode, string> = {
      view: 'Appointment Details',
      reschedule: 'Reschedule Appointment',
      cancel: 'Cancel Appointment',
      payment: 'Collect Payment',
      paymentDetails: 'Payment Details',
      token: 'Patient Queue Token'
    };

    return titles[this.mode];
  }

  ngOnInit(): void {
    this.loadAppointments();
  }

  // Fetch appointments

  loadAppointments(): void {

  const request = ++this.listRequest;

  this.loading = true;
  this.errorMessage = '';

  this.service.getAppointments().pipe(

    takeUntilDestroyed(this.destroyRef),

    finalize(() => {
      if (request === this.listRequest) {
        this.loading = false;
      }
    })

  ).subscribe({

    next: rows => {

      if (request !== this.listRequest) return;

      // Display newest bookings first
      this.appointments = [...rows].sort((a, b) => {

        const createdA = Date.parse(a.created_at) || 0;
        const createdB = Date.parse(b.created_at) || 0;

        return createdB - createdA || b.id - a.id;

      });

      this.currentPage = Math.min(
        this.currentPage,
        this.totalPages
      );

    },

    error: error => {

      if (request !== this.listRequest) return;

      this.appointments = [];

      this.errorMessage = this.errorText(
        error,
        'Unable to load appointments.'
      );

    }

  });

}

  // Search and filters

  get filteredAppointments(): AppointmentData[] {

    const q = this.searchTerm.trim().toLowerCase();

    return this.appointments.filter(a => {

      const text = [
        a.id,
        a.patient_number,
        a.patient_name,
        a.doctor_name,
        a.doctor_employee_id,
        a.token
      ].join(' ').toLowerCase();

      return (
        (!q || text.includes(q)) &&
        (!this.statusFilter || a.status === this.statusFilter) &&
        (!this.dateFilter || a.appointment_date === this.dateFilter) &&
        (!this.bookingTypeFilter ||
          a.booking_type === this.bookingTypeFilter)
      );
    });
  }

  // Pagination

  get totalPages(): number {
    return Math.max(
      1,
      Math.ceil(
        this.filteredAppointments.length / this.pageSize
      )
    );
  }

  get pageAppointments(): AppointmentData[] {

    const start = (this.currentPage - 1) * this.pageSize;

    return this.filteredAppointments.slice(
      start,
      start + this.pageSize
    );
  }

  get firstRecord(): number {
    return this.filteredAppointments.length
      ? (this.currentPage - 1) * this.pageSize + 1
      : 0;
  }

  get lastRecord(): number {
    return Math.min(
      this.currentPage * this.pageSize,
      this.filteredAppointments.length
    );
  }

  resetPage(): void {
    this.currentPage = 1;
  }

  changePage(page: number): void {
    if (page >= 1 && page <= this.totalPages) {
      this.currentPage = page;
    }
  }

  clearFilters(): void {
    this.searchTerm = '';
    this.statusFilter = '';
    this.dateFilter = '';
    this.bookingTypeFilter = '';
    this.resetPage();
  }

  count(status: string): number {
    return this.appointments.filter(
      a => a.status === status
    ).length;
  }

  formatStatus(status: string): string {
    return String(status || '')
      .toLowerCase()
      .replace(/_/g, ' ')
      .replace(/\b\w/g, c => c.toUpperCase());
  }

  statusClass(status: string): string {
    return 'status-' +
      status.toLowerCase().replace(/_/g, '-');
  }

  formatTime(time: string): string {

    if (!time) return '—';

    const [h, m] = time.split(':');
    const hour = Number(h);

    return (
      (hour % 12 || 12) +
      ':' +
      m +
      (hour < 12 ? ' AM' : ' PM')
    );
  }

  // Action permissions

  canReschedule(a: AppointmentData): boolean {
    return ['PAYMENT_PENDING', 'BOOKED']
      .includes(a.status);
  }

  canCancel(a: AppointmentData): boolean {
    return ['PAYMENT_PENDING', 'BOOKED', 'CHECKED_IN']
      .includes(a.status);
  }

  canCollectPayment(a: AppointmentData): boolean {
    return a.status === 'PAYMENT_PENDING';
  }

  canCheckIn(a: AppointmentData): boolean {
    return a.status === 'BOOKED' &&
      a.appointment_date === this.today;
  }

  // View appointment

  openAppointment(
    a: AppointmentData,
    mode: Mode = 'view'
  ): void {

    if (this.busy) return;

    const request = ++this.dialogRequest;

    ++this.slotRequest;

    this.selectedAppointment = null;
    this.mode = mode;
    this.detailLoading = true;
    this.paymentLoading = false;
    this.modalError = '';

    this.openDialog();

    this.service.getAppointment(a.id).pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => {
        if (request === this.dialogRequest) {
          this.detailLoading = false;
        }
      })
    ).subscribe({
      next: row => {
        if (request !== this.dialogRequest) return;

        this.selectedAppointment = row;
        this.detailLoading = false;
        this.switchMode(mode);
      },
      error: error => {
        if (request !== this.dialogRequest) return;

        this.modalError = this.errorText(
          error,
          'Unable to load appointment details.'
        );
      }
    });
  }

  private openDialog(): void {
    const dialog = this.appointmentDialog.nativeElement;

    if (!dialog.open) dialog.showModal();
  }

  switchMode(mode: Mode): void {

    const a = this.selectedAppointment;

    if (!a || this.busy) return;

    ++this.dialogRequest;
    ++this.slotRequest;

    this.paymentLoading = false;
    this.modalError = '';
    this.slotLoading = false;

    if (
      (mode === 'reschedule' && !this.canReschedule(a)) ||
      (mode === 'cancel' && !this.canCancel(a)) ||
      (mode === 'payment' && !this.canCollectPayment(a))
    ) {
      this.mode = 'view';

      this.modalError =
        'This action is not available for the current appointment status.';

      return;
    }

    this.mode = mode;

    if (mode === 'reschedule') {

      this.rescheduleDate =
        a.booking_type === 'WALK_IN' ||
        a.appointment_date < this.today
          ? this.today
          : a.appointment_date;

      this.loadRescheduleSlots();

    } else if (mode === 'cancel') {

      this.cancellationReason = '';

    } else if (mode === 'payment') {

      this.paymentMethod = 'CASH';
      this.transactionReference = '';
      this.paymentDetails = null;

    } else if (mode === 'paymentDetails') {

      this.loadPayment(a.id);

    } else if (mode === 'token') {

      this.generatedToken = a.token || '';
    }
  }

  closeModal(): void {

    if (this.busy) return;

    ++this.dialogRequest;
    ++this.slotRequest;

    this.appointmentDialog.nativeElement.close();

    this.selectedAppointment = null;
    this.detailLoading = false;
    this.slotLoading = false;
    this.paymentLoading = false;
    this.modalError = '';
  }

  onDialogCancel(event: Event): void {
    event.preventDefault();
    this.closeModal();
  }

  // Fetch available slots for rescheduling

  loadRescheduleSlots(): void {

    const request = ++this.slotRequest;

    this.availableSlots = [];
    this.rescheduleTime = '';
    this.slotLoading = false;
    this.slotsLoaded = false;
    this.slotError = '';

    const a = this.selectedAppointment;
    const date = this.rescheduleDate;

    const parsed = new Date(date + 'T00:00:00Z');

    if (
      !a ||
      !this.canReschedule(a) ||
      !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
      Number.isNaN(parsed.getTime()) ||
      parsed.toISOString().slice(0, 10) !== date ||
      date < this.today ||
      (a.booking_type === 'WALK_IN' && date !== this.today)
    ) {
      this.slotError = 'Choose a valid appointment date.';
      return;
    }

    this.slotLoading = true;

    this.service.getAvailableSlots(a.doctor, date).pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => {
        if (request === this.slotRequest) {
          this.slotLoading = false;
        }
      })
    ).subscribe({
      next: response => {

        if (request !== this.slotRequest) return;

        this.availableSlots = response.available_slots.filter(
          slot => date !== this.today ||
            slot.slice(0, 5) > localTime()
        );

        this.slotsLoaded = true;
      },
      error: error => {

        if (request !== this.slotRequest) return;

        this.slotError = this.errorText(
          error,
          'Unable to load available slots.'
        );
      }
    });
  }

  selectRescheduleTime(slot: string): void {

    if (!this.busy && this.availableSlots.includes(slot)) {

      this.rescheduleTime = slot;
      this.modalError = '';
    }
  }

  // Confirm reschedule

  confirmReschedule(): void {

    const a = this.selectedAppointment;

    if (
      !a ||
      this.busy ||
      this.slotLoading ||
      !this.canReschedule(a)
    ) return;

    if (
      !this.rescheduleDate ||
      this.rescheduleDate < this.today ||
      (a.booking_type === 'WALK_IN' &&
        this.rescheduleDate !== this.today) ||
      !this.availableSlots.includes(this.rescheduleTime)
    ) {
      this.modalError =
        'Select a valid date and available time slot.';

      return;
    }

    if (
      this.rescheduleDate === this.today &&
      this.rescheduleTime.slice(0, 5) <= localTime()
    ) {
      this.modalError =
        'This slot has passed. Select another slot.';

      this.loadRescheduleSlots();
      return;
    }

    this.saving = true;
    this.modalError = '';

    let refreshSlots = false;

    this.service.rescheduleAppointment(a.id, {
      appointment_date: this.rescheduleDate,
      appointment_time: this.rescheduleTime
    }).pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => {
        this.saving = false;

        if (refreshSlots) {
          this.loadRescheduleSlots();
        }
      })
    ).subscribe({
      next: updated => {

        this.selectedAppointment = updated;
        this.mode = 'view';

        this.toastr.success(
          'Appointment rescheduled successfully.'
        );

        this.loadAppointments();
      },
      error: error => {

        this.modalError = this.errorText(
          error,
          'Unable to reschedule appointment.'
        );

        refreshSlots = true;
      }
    });
  }

  // Confirm cancellation

  confirmCancellation(): void {

    const a = this.selectedAppointment;

    if (!a || this.busy || !this.canCancel(a)) return;

    const reason = this.cancellationReason.trim();

    if (!reason || reason.length > 500) {
      this.modalError =
        'Enter a cancellation reason of 1 to 500 characters.';

      return;
    }

    this.saving = true;
    this.modalError = '';

    this.service.cancelAppointment(a.id, reason).pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => {
        this.saving = false;
      })
    ).subscribe({
      next: updated => {

        this.selectedAppointment = updated;
        this.mode = 'view';

        this.toastr.success(
          'Appointment cancelled successfully.'
        );

        this.loadAppointments();
      },
      error: error => {
        this.modalError = this.errorText(
          error,
          'Unable to cancel appointment.'
        );
      }
    });
  }

  // Existing payment functionality

  submitPayment(): void {

    const a = this.selectedAppointment;

    if (!a || this.busy || !this.canCollectPayment(a)) return;

    const reference = this.transactionReference.trim();

    if (this.paymentMethod === 'ONLINE' && !reference) {
      this.modalError =
        'Transaction reference is required for online payment.';

      return;
    }

    this.saving = true;
    this.modalError = '';

    this.service.addAppointmentPayment(a.id, {
      payment_method: this.paymentMethod,
      payment_status: 'SUCCESSFUL',
      ...(reference ? { transaction_reference: reference } : {})
    }).pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.saving = false)
    ).subscribe({
      next: payment => {

        this.paymentDetails = payment;

        this.selectedAppointment = {
          ...a,
          status: 'BOOKED'
        };

        this.mode = 'paymentDetails';

        this.toastr.success('Payment recorded successfully.');

        this.loadAppointments();
      },
      error: error => {

        this.modalError = this.errorText(
          error,
          'Unable to record payment.'
        );
      }
    });
  }

  private loadPayment(id: number): void {

    const request = ++this.dialogRequest;

    this.paymentDetails = null;
    this.paymentLoading = true;

    this.service.getAppointmentPayment(id).pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => {
        if (request === this.dialogRequest) {
          this.paymentLoading = false;
        }
      })
    ).subscribe({
      next: payment => {
        if (request === this.dialogRequest) {
          this.paymentDetails = payment;
        }
      },
      error: error => {

        if (request === this.dialogRequest) {

          this.modalError = this.errorText(
            error,
            'No payment record found.'
          );
        }
      }
    });
  }

  // Existing check-in functionality

  checkIn(a: AppointmentData): void {

    if (this.busy || !this.canCheckIn(a)) return;

    this.checkingInId = a.id;
    this.modalError = '';

    this.service.getAppointmentPayment(a.id).pipe(
      switchMap(payment =>
        payment.payment_status === 'SUCCESSFUL'
          ? this.service.checkInAppointment(a.id)
          : throwError(() => new Error(
              'Complete consultation payment before check-in.'
            ))
      ),
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.checkingInId = null)
    ).subscribe({
      next: response => {

        const token = this.extractToken(response);

        this.selectedAppointment = {
          ...a,
          status: 'CHECKED_IN',
          token: token || a.token
        };

        this.generatedToken = token;
        this.mode = 'token';

        this.openDialog();

        this.toastr.success('Patient checked in successfully.');

        this.loadAppointments();
      },
      error: error => {

        const message = this.errorText(
          error,
          'Unable to verify payment or check in.'
        );

        this.modalError = message;
        this.toastr.error(message);
      }
    });
  }

  private extractToken(value: unknown): string {

    if (typeof value === 'string') return value;
    if (typeof value === 'number') return String(value);

    if (value && typeof value === 'object') {

      const obj = value as Record<string, unknown>;

      return this.extractToken(
        obj['token'] ??
        obj['queue_token'] ??
        obj['token_number']
      );
    }

    return '';
  }

  private errorText(error: any, fallback: string): string {

    const body = error?.error;

    if (body && typeof body === 'object') {

      for (const value of Object.values(body)) {

        if (typeof value === 'string') return value;
        if (Array.isArray(value)) return value.join(' ');
      }
    }

    if (error instanceof Error && !body) {
      return error.message || fallback;
    }

    return fallback;
  }
}